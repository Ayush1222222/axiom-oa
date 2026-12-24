import { NextRequest, NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { createSession, hashPassword, SESSION_COOKIE } from "@/lib/auth";
import { jsonError, signInUnavailable } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const unavailable = signInUnavailable();
  if (unavailable) return unavailable;

  const body = await req.json().catch(() => null);
  const name = String(body?.name || "").trim();
  const email = String(body?.email || "").trim().toLowerCase();
  const password = String(body?.password || "");

  if (!name || !email || password.length < 6) {
    return jsonError("Name, valid email, and password (6+ chars) are required.", 400);
  }

  const db = getDb();
  const exists = db.prepare("SELECT id FROM users WHERE email = ?").get(email);
  if (exists) {
    return jsonError("An account with this email already exists.", 409);
  }

  const now = new Date().toISOString();
  const passwordHash = hashPassword(password);
  const info = db
    .prepare(
      "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'member', ?)"
    )
    .run(name, email, passwordHash, now);

  const userId = Number(info.lastInsertRowid);
  const { token, expiresAt } = createSession(userId);

  const res = NextResponse.json(
    { user: { id: userId, name, email, role: "member", createdAt: now } },
    { status: 201 }
  );

  res.cookies.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    expires: new Date(expiresAt),
  });
  return res;
}
