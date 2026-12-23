import crypto from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSession, hashPassword, SESSION_COOKIE } from "@/lib/auth";
import { jsonError } from "@/lib/api-helpers";
import { verifyOtpHash } from "@/lib/mailer";

const MAX_ATTEMPTS = 5;

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const code = String(body?.code || "").trim();
  const nameInput = String(body?.name || "").trim();

  if (!email || !/^\d{6}$/.test(code)) {
    return jsonError("Valid email and 6-digit verification code are required.", 400);
  }

  const db = getDb();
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

  if (!otpRow) {
    return jsonError("No active verification code found. Please request a new one.", 400);
  }

  if (new Date(otpRow.expires_at).getTime() < Date.now()) {
    db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otpRow.id);
    return jsonError("Verification code expired. Please request a new one.", 400);
  }

  if (otpRow.attempts >= MAX_ATTEMPTS) {
    db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otpRow.id);
    return jsonError("Too many wrong attempts. Please request a new code.", 429);
  }

  const isValid = verifyOtpHash(email, code, otpRow.code_hash);
  if (!isValid) {
    db.prepare("UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?").run(otpRow.id);
    const remaining = MAX_ATTEMPTS - (otpRow.attempts + 1);
    return jsonError(
      remaining > 0
        ? `Invalid code. ${remaining} attempt${remaining === 1 ? "" : "s"} remaining.`
        : "Too many wrong attempts. Please request a new code.",
      401
    );
  }

  // Mark OTP consumed
  db.prepare("UPDATE otp_codes SET used = 1 WHERE id = ?").run(otpRow.id);

  // Find or create user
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

  const { token, expiresAt } = createSession(Number(userRow.id));
  const isHttps =
    req.headers.get("x-forwarded-proto") === "https" || process.env.NODE_ENV === "production";

  const res = NextResponse.json({
    user: {
      id: Number(userRow.id),
      name: String(userRow.name),
      email: String(userRow.email),
      role: userRow.role === "admin" ? "admin" : "member",
      createdAt: String(userRow.created_at),
    },
  });

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps && !req.headers.get("host")?.startsWith("localhost"),
    path: "/",
    expires: new Date(expiresAt),
  });

  return res;
}
