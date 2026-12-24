import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSession, getCurrentUser, SESSION_COOKIE } from "@/lib/auth";
import { jsonError, signInUnavailable } from "@/lib/api-helpers";
import { verifyTotpCode } from "@/lib/totp";

export async function POST(req: NextRequest) {
  const unavailable = signInUnavailable();
  if (unavailable) return unavailable;

  const body = await req.json().catch(() => null);
  const code = String(body?.code || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const activate = Boolean(body?.activate);

  if (!/^\d{6}$/.test(code)) {
    return jsonError("Enter a valid 6-digit authenticator code.", 400);
  }

  const db = getDb();

  // Mode A: Activate TOTP for currently signed-in user
  if (activate) {
    const current = await getCurrentUser();
    if (!current) return jsonError("Sign in first to enable Authenticator 2FA.", 401);

    const row = db
      .prepare("SELECT totp_secret FROM users WHERE id = ?")
      .get(current.id) as { totp_secret: string | null } | undefined;

    if (!row?.totp_secret) {
      return jsonError("Run TOTP setup first.", 400);
    }
    if (!verifyTotpCode(row.totp_secret, code)) {
      return jsonError("Invalid authenticator code. Check your phone clock and retry.", 401);
    }

    db.prepare("UPDATE users SET totp_enabled = 1 WHERE id = ?").run(current.id);
    return NextResponse.json({ enabled: true });
  }

  // Mode B: Sign in using Email + 6-digit Authenticator TOTP code
  if (!email) {
    return jsonError("Email and 6-digit authenticator code are required.", 400);
  }

  const userRow = db
    .prepare(
      "SELECT id, name, email, role, created_at, totp_secret, totp_enabled FROM users WHERE email = ?"
    )
    .get(email) as Record<string, unknown> | undefined;

  if (!userRow || !userRow.totp_enabled || !userRow.totp_secret) {
    return jsonError("Authenticator 2FA is not enabled for this account.", 400);
  }

  if (!verifyTotpCode(String(userRow.totp_secret), code)) {
    return jsonError("Invalid authenticator code.", 401);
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
