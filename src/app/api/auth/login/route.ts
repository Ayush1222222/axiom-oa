import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSession, SESSION_COOKIE, verifyPassword } from "@/lib/auth";
import { jsonError, signInUnavailable } from "@/lib/api-helpers";

const loginAttempts = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const rec = loginAttempts.get(ip);
  if (!rec || now > rec.resetAt) {
    loginAttempts.set(ip, { count: 1, resetAt: now + 5 * 60 * 1000 });
    return true;
  }
  if (rec.count >= 12) return false;
  rec.count++;
  return true;
}

export async function POST(req: NextRequest) {
  const unavailable = signInUnavailable();
  if (unavailable) return unavailable;

  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "local";
  if (!checkRateLimit(ip)) {
    return jsonError("Too many login attempts. Please wait a few minutes.", 429);
  }

  const body = await req.json().catch(() => null);
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");

  if (!email || !password) {
    return jsonError("Email and password are required.", 400);
  }

  const db = getDb();
  const row = db
    .prepare("SELECT id, name, email, password_hash, role, created_at FROM users WHERE email = ?")
    .get(email) as Record<string, unknown> | undefined;

  if (!row || !verifyPassword(password, String(row.password_hash))) {
    return jsonError("Invalid email or password.", 401);
  }

  const { token, expiresAt } = createSession(Number(row.id));
  const isHttps = req.headers.get("x-forwarded-proto") === "https";

  const res = NextResponse.json({
    user: {
      id: Number(row.id),
      name: String(row.name),
      email: String(row.email),
      role: row.role === "admin" ? "admin" : "member",
      createdAt: String(row.created_at),
    },
  });

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    expires: new Date(expiresAt),
  });
  return res;
}
