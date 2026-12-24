import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { jsonError, signInUnavailable } from "@/lib/api-helpers";
import {
  createOtpChallengeToken,
  generateOtpCode,
  hashOtpCode,
  OTP_CHALLENGE_COOKIE,
  sendOtpEmail,
} from "@/lib/mailer";

const OTP_TTL_MS = 5 * 60 * 1000;
const COOLDOWN_MS = 30 * 1000;

export async function POST(req: NextRequest) {
  const unavailable = signInUnavailable();
  if (unavailable) return unavailable;

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const purpose = body?.purpose === "register" ? "register" : "login";

  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return jsonError("Please enter a valid email address.", 400);
  }

  const db = getDb();
  const now = Date.now();

  // Enforce 30-second cooldown per email
  const recent = db
    .prepare(
      "SELECT created_at FROM otp_codes WHERE email = ? ORDER BY id DESC LIMIT 1"
    )
    .get(email) as { created_at: string } | undefined;

  if (recent) {
    const elapsed = now - new Date(recent.created_at).getTime();
    if (elapsed < COOLDOWN_MS) {
      const waitSec = Math.ceil((COOLDOWN_MS - elapsed) / 1000);
      return jsonError(`Please wait ${waitSec}s before requesting another code.`, 429);
    }
  }

  // Enforce max 5 OTPs per 15 minutes per email
  const fifteenMinsAgo = new Date(now - 15 * 60 * 1000).toISOString();
  const recentCount = db
    .prepare(
      "SELECT COUNT(*) as c FROM otp_codes WHERE email = ? AND created_at > ?"
    )
    .get(email, fifteenMinsAgo) as { c: number };

  if (recentCount.c >= 5) {
    return jsonError("Too many OTP requests. Please try again in 15 minutes.", 429);
  }

  // Invalidate any previous unused OTPs for this email
  db.prepare("UPDATE otp_codes SET used = 1 WHERE email = ? AND used = 0").run(email);

  const code = generateOtpCode();
  const codeHash = hashOtpCode(email, code);
  const expiresAt = new Date(now + OTP_TTL_MS).toISOString();

  db.prepare(
    `INSERT INTO otp_codes (email, code_hash, purpose, expires_at, attempts, used, created_at)
     VALUES (?, ?, ?, ?, 0, 0, ?)`
  ).run(email, codeHash, purpose, expiresAt, new Date(now).toISOString());

  try {
    const delivery = await sendOtpEmail(email, code);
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
    return jsonError(
      err instanceof Error ? err.message : "Failed to send verification code.",
      502
    );
  }
}
