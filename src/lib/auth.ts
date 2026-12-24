import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getDb } from "./db";

export const SESSION_COOKIE = "axiomoa_session";
const SESSION_TTL_DAYS = 14;

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: "admin" | "member";
  createdAt: string;
}

function getSigningSecret(): string {
  return (
    process.env.OTP_SECRET ||
    process.env.SMTP_PASS ||
    "axiomoa-session-signing-secret-v1"
  );
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSigningSecret())
    .update(payloadB64)
    .digest("base64url");
}

export function createSignedSessionToken(user: AuthUser): { token: string; expiresAt: string } {
  const expiresAtMs = Date.now() + SESSION_TTL_DAYS * 86400 * 1000;
  const payload = { ...user, exp: expiresAtMs };
  const b64 = Buffer.from(JSON.stringify(payload), "utf8").toString("base64url");
  const sig = signPayload(b64);
  return {
    token: `${b64}.${sig}`,
    expiresAt: new Date(expiresAtMs).toISOString(),
  };
}

export function verifySignedSessionToken(token: string | undefined): AuthUser | null {
  if (!token || !token.includes(".")) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;

  const expectedSig = signPayload(b64);
  const sigBuf = Buffer.from(sig);
  const expBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
    return null;
  }

  try {
    const parsed = JSON.parse(Buffer.from(b64, "base64url").toString("utf8"));
    if (!parsed.exp || Date.now() > Number(parsed.exp)) return null;
    return {
      id: Number(parsed.id),
      name: String(parsed.name),
      email: String(parsed.email),
      role: parsed.role === "admin" ? "admin" : "member",
      createdAt: String(parsed.createdAt || new Date().toISOString()),
    };
  } catch {
    return null;
  }
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString("hex");
  const derived = crypto.scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(":");
  if (!salt || !keyHex) return false;
  const derived = crypto.scryptSync(password, salt, 64);
  const keyBuf = Buffer.from(keyHex, "hex");
  if (derived.length !== keyBuf.length) return false;
  return crypto.timingSafeEqual(derived, keyBuf);
}

export function createSession(userId: number): { token: string; expiresAt: string } {
  const db = getDb();
  const row = db
    .prepare("SELECT id, name, email, role, created_at FROM users WHERE id = ?")
    .get(userId) as Record<string, unknown> | undefined;

  if (row) {
    const user: AuthUser = {
      id: Number(row.id),
      name: String(row.name),
      email: String(row.email),
      role: row.role === "admin" ? "admin" : "member",
      createdAt: String(row.created_at),
    };
    const signed = createSignedSessionToken(user);
    try {
      db.prepare(
        "INSERT OR REPLACE INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
      ).run(signed.token, userId, signed.expiresAt, new Date().toISOString());
    } catch {
      // ignore on ephemeral serverless FS
    }
    return signed;
  }

  const token = crypto.randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + SESSION_TTL_DAYS * 86400 * 1000).toISOString();
  db.prepare(
    "INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
  ).run(token, userId, expiresAt, new Date().toISOString());
  return { token, expiresAt };
}

export function deleteSession(token: string): void {
  try {
    const db = getDb();
    db.prepare("DELETE FROM sessions WHERE token = ?").run(token);
  } catch {
    // ignore
  }
}

export function getUserByToken(token: string | undefined): AuthUser | null {
  if (!token) return null;

  // 1. Verify stateless signed session token first (works seamlessly across all Vercel lambdas!)
  const signedUser = verifySignedSessionToken(token);
  if (signedUser) return signedUser;

  // 2. Fallback to legacy SQLite session lookup
  try {
    const db = getDb();
    const row = db
      .prepare(
        `SELECT u.id, u.name, u.email, u.role, u.created_at, s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?`
      )
      .get(token) as Record<string, unknown> | undefined;

    if (!row) return null;
    if (new Date(String(row.expires_at)).getTime() < Date.now()) {
      deleteSession(token);
      return null;
    }

    return {
      id: Number(row.id),
      name: String(row.name),
      email: String(row.email),
      role: row.role === "admin" ? "admin" : "member",
      createdAt: String(row.created_at),
    };
  } catch {
    return null;
  }
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return getUserByToken(token);
}
