import { NextRequest, NextResponse } from "next/server";
import { getAccountsDb } from "@/lib/accounts-db";
import { guardAccounts, jsonError, signInUnavailable } from "@/lib/api-helpers";
import {
  createOtpChallengeToken,
  generateOtpCode,
  hashOtpCode,
  OTP_CHALLENGE_COOKIE,
  sendOtpEmail,
} from "@/lib/mailer";

const OTP_TTL_MS = 5 * 60 * 1000;
const COOLDOWN_MS = 30 * 1000;

async function handle(req: NextRequest) {
  const unavailable = signInUnavailable();
  if (unavailable) return unavailable;

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const purpose = body?.purpose === "register" ? "register" : "login";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonError("Please enter a valid email address.", 400);
  }

  const db = await getAccountsDb();
  const now = Date.now();
  const code = generateOtpCode();
  const codeHash = hashOtpCode(email, code);
  const expiresAt = new Date(now + OTP_TTL_MS).toISOString();

  // The limits (30-second cooldown, 5 codes per 15 minutes) are part of the insert itself, so requests
  // sent at the same moment can't all slip through.
  const inserted = await db.run(
    `INSERT INTO otp_codes (email, code_hash, purpose, expires_at, attempts, used, created_at)
     SELECT ?, ?, ?, ?, 0, 0, ?
     WHERE NOT EXISTS (SELECT 1 FROM otp_codes WHERE email = ? AND created_at > ?)
       AND (SELECT COUNT(*) FROM otp_codes WHERE email = ? AND created_at > ?) < 5`,
    [
      email,
      codeHash,
      purpose,
      expiresAt,
      new Date(now).toISOString(),
      email,
      new Date(now - COOLDOWN_MS).toISOString(),
      email,
      new Date(now - 15 * 60 * 1000).toISOString(),
    ]
  );

  if (inserted.changes === 0) {
    const recent = (await db.get("SELECT created_at FROM otp_codes WHERE email = ? ORDER BY id DESC LIMIT 1", [
      email,
    ])) as { created_at: string } | undefined;
    const elapsed = recent ? now - new Date(recent.created_at).getTime() : COOLDOWN_MS;
    if (elapsed < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
      return jsonError(`Please wait ${waitSec}s before requesting another code.`, 429);
    }
    return jsonError("Too many codes requested. Try again in 15 minutes.", 429);
  }
  const rowId = inserted.lastInsertRowid;

  try {
    const delivery = await sendOtpEmail(email, code);
    // Only now that the new code is on its way do older ones stop working.
    await db.run("UPDATE otp_codes SET used = 1 WHERE email = ? AND used = 0 AND id <> ?", [email, rowId]);
    const challengeToken = createOtpChallengeToken(email, codeHash, now + OTP_TTL_MS);
    const isHttps =
      req.headers.get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";

    const res = NextResponse.json({
      ok: true,
      expiresInSeconds: 300,
      sentViaEmail: delivery.sentViaEmail,
      provider: delivery.provider,
      ...(delivery.demoCode ? { demoCode: delivery.demoCode } : {}),
    });

    res.cookies.set(OTP_CHALLENGE_COOKIE, challengeToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps && !req.headers.get("host")?.startsWith("localhost"),
      path: "/",
      maxAge: 300,
    });
    return res;
  } catch (err) {
    // A code that never arrived must not start the cooldown, and mail server errors stay in the logs.
    await db.run("DELETE FROM otp_codes WHERE id = ?", [rowId]);
    console.error("[AxiomOA OTP] send failed:", err instanceof Error ? err.message : err);
    return jsonError("We couldn't send the email. Please try again in a few minutes.", 502);
  }
}

export const POST = guardAccounts(handle);
