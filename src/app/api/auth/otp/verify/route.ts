import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAccountsDb } from "@/lib/accounts-db";
import {
  createSignedSessionToken,
  hashPassword,
  SESSION_COOKIE,
  type AuthUser,
} from "@/lib/auth";
import { guardAccounts, jsonError, signInUnavailable } from "@/lib/api-helpers";
import {
  OTP_CHALLENGE_COOKIE,
  verifyOtpChallengeToken,
  verifyOtpHash,
} from "@/lib/mailer";

const MAX_ATTEMPTS = 5;
const OTP_TTL_MS = 5 * 60 * 1000;

async function handle(req: NextRequest) {
  const unavailable = signInUnavailable();
  if (unavailable) return unavailable;

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const code = String(body?.code || "").trim();
  const nameInput = String(body?.name || "").trim().slice(0, 60);

  if (!email || !/^\d{6}$/.test(code)) {
    return jsonError("Valid email and 6-digit verification code are required.", 400);
  }

  // The signed cookie says which code is current. It reaches every server instance, unlike the
  // database, which on Vercel differs from one instance to the next.
  const store = await cookies();
  const challenge = verifyOtpChallengeToken(store.get(OTP_CHALLENGE_COOKIE)?.value);
  if (!challenge || challenge.email !== email || Date.now() > challenge.exp) {
    return jsonError("That code has expired. Send a new one.", 400);
  }

  // Wrong tries and use are counted against this exact code.
  const db = await getAccountsDb();
  const findRow = () =>
    db.get("SELECT id, attempts, used FROM otp_codes WHERE email = ? AND code_hash = ? ORDER BY id DESC LIMIT 1", [
      email,
      challenge.codeHash,
    ]) as Promise<{ id: number; attempts: number; used: number } | undefined>;
  let otpRow = await findRow();
  if (!otpRow && !db.shared) {
    // The local file differs from one server instance to the next, so this one may not have the code yet.
    const issuedAt = new Date(challenge.exp - OTP_TTL_MS).toISOString();
    await db.run(
      `INSERT INTO otp_codes (email, code_hash, purpose, expires_at, attempts, used, created_at)
       VALUES (?, ?, 'login', ?, 0, 0, ?)`,
      [email, challenge.codeHash, new Date(challenge.exp).toISOString(), issuedAt]
    );
    otpRow = await findRow();
  }
  if (!otpRow) {
    return jsonError("That code has expired. Send a new one.", 400);
  }

  if (otpRow.attempts >= MAX_ATTEMPTS) {
    return jsonError("Too many wrong tries. Send a new code.", 429);
  }
  if (otpRow.used) {
    return jsonError("That code can't be used any more. Send a new one.", 400);
  }
  // Take one of the tries before checking the code, so parallel guesses can't exceed the limit.
  const claimed = await db.run("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ? AND used = 0 AND attempts < ?", [
    otpRow.id,
    MAX_ATTEMPTS,
  ]);
  if (claimed.changes === 0) {
    return jsonError("That code can't be used any more. Send a new one.", 400);
  }
  if (!verifyOtpHash(email, code, challenge.codeHash)) {
    const remaining = MAX_ATTEMPTS - (otpRow.attempts + 1);
    return jsonError(
      remaining > 0
        ? `That code isn't right. ${remaining} ${remaining === 1 ? "try" : "tries"} left.`
        : "Too many wrong tries. Send a new code.",
      401
    );
  }
  const used = await db.run("UPDATE otp_codes SET used = 1 WHERE id = ? AND used = 0", [otpRow.id]);
  if (used.changes === 0) {
    return jsonError("That code can't be used any more. Send a new one.", 400);
  }

  // Find or create the user
  const findUser = () => db.get("SELECT id, name, email, role, created_at FROM users WHERE email = ?", [email]);
  let userRow = await findUser();
  if (!userRow) {
    const derivedName = nameInput || email.split("@")[0].replace(/[._-]+/g, " ");
    const randomPass = crypto.randomBytes(24).toString("hex");
    await db.run(
      "INSERT OR IGNORE INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'member', ?)",
      [derivedName, email, hashPassword(randomPass), new Date().toISOString()]
    );
    userRow = (await findUser())!;
  }

  const user: AuthUser = {
    id: Number(userRow.id),
    name: String(userRow.name),
    email: String(userRow.email),
    role: userRow.role === "admin" ? "admin" : "member",
    createdAt: String(userRow.created_at),
  };

  const { token, expiresAt } = createSignedSessionToken(user);
  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";

  const res = NextResponse.json({ user });

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps && !req.headers.get("host")?.startsWith("localhost"),
    path: "/",
    expires: new Date(expiresAt),
  });
  // Consume challenge cookie
  res.cookies.set(OTP_CHALLENGE_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });

  return res;
}

export const POST = guardAccounts(handle);
