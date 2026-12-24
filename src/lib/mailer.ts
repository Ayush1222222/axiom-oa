import crypto from "node:crypto";
import nodemailer from "nodemailer";
import { getSigningKey, hasSigningSecret } from "./secret";

export interface SendOtpResult {
  sentViaEmail: boolean;
  provider: "smtp" | "resend" | "demo";
  demoCode?: string;
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export const OTP_CHALLENGE_COOKIE = "axiomoa_otp_challenge";

export function hashOtpCode(email: string, code: string): string {
  return crypto
    .createHmac("sha256", getSigningKey("otp-code"))
    .update(`${email.toLowerCase()}:${code}`)
    .digest("hex");
}

export function createOtpChallengeToken(email: string, codeHash: string, expMs: number): string {
  const b64 = Buffer.from(
    JSON.stringify({ email: email.toLowerCase(), codeHash, exp: expMs }),
    "utf8"
  ).toString("base64url");
  const sig = crypto
    .createHmac("sha256", getSigningKey("otp-challenge"))
    .update(b64)
    .digest("base64url");
  return `${b64}.${sig}`;
}

export function verifyOtpChallengeToken(
  token: string | undefined
): { email: string; codeHash: string; exp: number } | null {
  if (!token || !token.includes(".") || !hasSigningSecret()) return null;
  const [b64, sig] = token.split(".");
  if (!b64 || !sig) return null;
  const expected = crypto
    .createHmac("sha256", getSigningKey("otp-challenge"))
    .update(b64)
    .digest("base64url");
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(b64, "base64url").toString("utf8"));
    return {
      email: String(parsed.email),
      codeHash: String(parsed.codeHash),
      exp: Number(parsed.exp),
    };
  } catch {
    return null;
  }
}

export function verifyOtpHash(email: string, code: string, expectedHash: string): boolean {
  const computed = Buffer.from(hashOtpCode(email, code), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

function buildOtpHtml(code: string): string {
  return `
    <div style="font-family: system-ui, -apple-system, sans-serif; background:#05070E; color:#EEF2FF; padding:32px; border-radius:16px; max-width:460px; margin:0 auto;">
      <h2 style="margin:0 0 8px; color:#67D4F1;">AxiomOA Verification</h2>
      <p style="color:#94A3B8; font-size:14px; line-height:1.6;">
        Enter this 6-digit code to verify your sign-in. It expires in <strong>5 minutes</strong>.
      </p>
      <div style="margin:24px 0; padding:18px; background:#0F172A; border:1px solid rgba(103,212,241,0.35); border-radius:12px; text-align:center; font-family:ui-monospace,monospace; font-size:32px; letter-spacing:10px; color:#F4C95D; font-weight:700;">
        ${code}
      </div>
      <p style="color:#64748B; font-size:12px; margin:0;">
        Never share this code with anyone. If you did not request it, you can safely ignore this email.
      </p>
    </div>
  `;
}

export async function sendOtpEmail(email: string, code: string): Promise<SendOtpResult> {
  const smtpUser = process.env.SMTP_USER;
  const smtpPass = process.env.SMTP_PASS;
  const from =
    process.env.OTP_FROM_EMAIL ||
    (smtpUser ? `AxiomOA Security <${smtpUser}>` : "AxiomOA Security <onboarding@resend.dev>");

  // 1. Open-Source Nodemailer SMTP (Gmail App Password, Outlook, Zoho, Postal, Stalwart, Mailcow, etc.)
  if (smtpUser && smtpPass) {
    const host = process.env.SMTP_HOST || "smtp.gmail.com";
    const port = Number(process.env.SMTP_PORT || 465);
    const secure =
      process.env.SMTP_SECURE !== undefined
        ? process.env.SMTP_SECURE === "true"
        : port === 465;

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user: smtpUser, pass: smtpPass },
    });

    await transporter.sendMail({
      from,
      to: email,
      subject: `${code} is your AxiomOA verification code`,
      text: `Your AxiomOA verification code is ${code}. It expires in 5 minutes.`,
      html: buildOtpHtml(code),
    });

    return { sentViaEmail: true, provider: "smtp" };
  }

  // 2. Optional Resend HTTP API fallback
  const resendKey = process.env.RESEND_API_KEY;
  if (resendKey) {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${resendKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [email],
        subject: `${code} is your AxiomOA verification code`,
        html: buildOtpHtml(code),
      }),
      signal: AbortSignal.timeout(10000),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => "");
      throw new Error(`Email delivery failed (${res.status}): ${errText.slice(0, 120)}`);
    }
    return { sentViaEmail: true, provider: "resend" };
  }

  // 3. Preview fallback when no SMTP / Resend env vars are set. Development only: in production
  // returning the code to the caller would let anyone sign in as any email address.
  if (process.env.NODE_ENV === "production") {
    throw new Error("Email sign-in is not configured on this server.");
  }
  console.info(`[AxiomOA OTP] SMTP not configured. Preview OTP for ${email}: ${code}`);
  return { sentViaEmail: false, provider: "demo", demoCode: code };
}
