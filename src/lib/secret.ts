import crypto from "node:crypto";

export type KeyPurpose = "session" | "otp-code" | "otp-challenge";

const globalStore = globalThis as typeof globalThis & { __axiomDevSecret?: string };

function getRootSecret(): string | null {
  const secret = process.env.OTP_SECRET || process.env.SMTP_PASS;
  if (secret) return secret;
  if (process.env.NODE_ENV === "production") return null;
  // Development only: random per server process. Set OTP_SECRET to stay signed in across restarts.
  globalStore.__axiomDevSecret ??= crypto.randomBytes(32).toString("hex");
  return globalStore.__axiomDevSecret;
}

export function hasSigningSecret(): boolean {
  return getRootSecret() !== null;
}

/** One key per kind of token, so a token of one kind is never accepted as another. */
export function getSigningKey(purpose: KeyPurpose): Buffer {
  const secret = getRootSecret();
  if (!secret) {
    throw new Error("OTP_SECRET is not set: refusing to sign tokens in production.");
  }
  return crypto.createHmac("sha256", secret).update(`axiomoa:${purpose}`).digest();
}
