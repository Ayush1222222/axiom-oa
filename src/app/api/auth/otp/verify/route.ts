import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import {
  createSignedSessionToken,
  hashPassword,
  SESSION_COOKIE,
  type AuthUser,
} from "@/lib/auth";
import { jsonError, signInUnavailable } from "@/lib/api-helpers";
import {
  OTP_CHALLENGE_COOKIE,
  verifyOtpChallengeToken,
  verifyOtpHash,
} from "@/lib/mailer";

const MAX_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  const unavailable = signInUnavailable();
  if (unavailable) return unavailable;

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const code = String(body?.code || "").trim();
  const nameInput = String(body?.name || "").trim();

  if (!email || !/^\d{6}$/.test(code)) {
    return jsonError("Valid email and 6-digit verification code are required.", 400);
  }

  const db = getDb();
  let verified = false;

  // 1. Try SQLite OTP row first (local / persistent server)
  const otpRow = db
    .prepare(
      `SELECT id, code_hash, expires_at, attempts, used
       FROM otp_codes
       WHERE email = ? AND used = 0
       ORDER BY id DESC LIMIT 1`
    )
    .get(email) as
    | { id: number; code_hash: string; expires_at: string; attempts: number; used: number }
    | undefined;

  if (otpRow) {
    if (new Date(otpRow.expires_at).getTime() < Date.now()) {
      db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otpRow.id);
      return jsonError("Verification code expired. Please request a new one.", 400);
    }
    if (otpRow.attempts >= MAX_ATTEMPTS) {
      db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otpRow.id);
      return jsonError("Too many wrong attempts. Please request a new code.", 429);
    }
    if (!verifyOtpHash(email, code, otpRow.code_hash)) {
      db.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?").run(otpRow.id);
      const remaining = MAX_ATTEMPTS - (otpRow.attempts + 1);
      return jsonError(
        remaining > 0
          ? `Invalid code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
          : "Too many wrong attempts. Please request a new code.",
        401
      );
    }
    db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otpRow.id);
    verified = true;
  }

  // 2. Stateless signed challenge cookie fallback (works across all Vercel serverless lambdas!)
  if (!verified) {
    const store = await cookies();
    const challengeRaw = store.get(OTP_CHALLENGE_COOKIE)?.value;
    const challenge = verifyOtpChallengeToken(challengeRaw);

    if (!challenge || challenge.email !== email) {
      return jsonError("No active verification code found. Please request a new one.", 400);
    }
    if (Date.now() > challenge.exp) {
      return jsonError("Verification code expired. Please request a new one.", 400);
    }
    if (!verifyOtpHash(email, code, challenge.codeHash)) {
      return jsonError("Invalid verification code. Please double-check your email.", 401);
    }
    verified = true;
  }

  // Find or create user in SQLite
  let userRow = db
    .prepare("SELECT id, name, email, role, created_at FROM users WHERE email = ?")
    .get(email) as Record<string, unknown> | undefined;

  const now = new Date().toISOString();
  if (!userRow) {
    const derivedName = nameInput || email.split("@")[0].replace(/[._-]+/g, " ");
    const randomPass = crypto.randomBytes(24).toString("hex");
    const info = db
      .prepare(
        "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'member', ?)"
      )
      .run(derivedName, email, hashPassword(randomPass), now);

    userRow = {
      id: Number(info.lastInsertRowid),
      name: derivedName,
      email,
      role: "member",
      created_at: now,
    };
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
