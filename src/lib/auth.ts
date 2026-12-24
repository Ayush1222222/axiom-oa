import crypto from "node:crypto";
import { cookies } from "next/headers";
import { getAccountsDb } from "./accounts-db";
import { getSigningKey, hasSigningSecret } from "./secret";

export const SESSION_COOKIE = "axiomoa_session";
const SESSION_TTL_DAYS = 14;

export interface AuthUser {
  id: number;
  name: string;
  email: string;
  role: "admin" | "member";
  createdAt: string;
}

function signPayload(payloadB64: string): string {
  return crypto
    .createHmac("sha256", getSigningKey("session"))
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
  if (!token || !token.includes(".") || !hasSigningSecret()) return null;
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

export async function createSession(userId: number): Promise<{ token: string; expiresAt: string }> {
  const db = await getAccountsDb();
  const row = await db.get("SELECT id, name, email, role, created_at FROM users WHERE id = ?", [userId]);

  if (!row) throw new Error("Cannot create a session for an unknown user.");

  return createSignedSessionToken({
    id: Number(row.id),
    name: String(row.name),
    email: String(row.email),
    role: row.role === "admin" ? "admin" : "member",
    createdAt: String(row.created_at),
  });
}

export async function deleteSession(token: string): Promise<void> {
  try {
    const db = await getAccountsDb();
    await db.run("DELETE FROM sessions WHERE token = ?", [token]);
  } catch {
    // ignore
  }
}

// Only signed tokens are accepted: rows in the sessions table are never trusted on their own.
export function getUserByToken(token: string | undefined): AuthUser | null {
  return verifySignedSessionToken(token);
}

export async function getCurrentUser(): Promise<AuthUser | null> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  return getUserByToken(token);
}
