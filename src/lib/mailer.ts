import crypto from "node:crypto";

export interface SendOtpResult {
  sentViaEmail: boolean;
  provider: "resend" | "demo";
  demoCode?: string;
}

export function generateOtpCode(): string {
  return String(crypto.randomInt(100000, 1000000));
}

export function hashOtpCode(email: string, code: string): string {
  const secret = process.env.OTP_SECRET || "axiomoa-otp-hmac-v1";
  return crypto
    .createHmac("sha256", secret)
    .update(`${email.toLowerCase()}:${code}`)
    .digest("hex");
}

export function verifyOtpHash(email: string, code: string, expectedHash: string): boolean {
  const computed = Buffer.from(hashOtpCode(email, code), "hex");
  const expected = Buffer.from(expectedHash, "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
}

export async function sendOtpEmail(email: string, code: string): Promise<SendOtpResult> {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.OTP_FROM_EMAIL || "AxiomOA Security <onboarding@resend.dev>";

  if (!apiKey) {
    console.info(`[AxiomOA OTP] Email provider not configured. OTP for ${email}: ${code}`);
    return { sentViaEmail: false, provider: "demo", demoCode: code };
  }

  const res = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      from,
      to: [email],
      subject: `${code} is your AxiomOA verification code`,
      html: `
        <div style="font-family: system-ui, sans-serif; background:#05070E; color:#EEF2FF; padding:32px; border-radius:16px; max-width:460px;">
          <h2 style="margin:0 0 8px; color:#67D4F1;">AxiomOA Verification</h2>
          <p style="color:#94A3B8; font-size:14px; line-height:1.5;">
            Enter this 6-digit code to verify your sign-in. It expires in <strong>5 minutes</strong>.
          </p>
          <div style="margin:24px 0; padding:16px; background:#0F172A; border:1px solid rgba(103,212,241,0.3); border-radius:12px; text-align:center; font-family:monospace; font-size:32px; letter-spacing:8px; color:#F4C95D; font-weight:700;">
            ${code}
          </div>
          <p style="color:#64748B; font-size:12px;">
            If you did not request this code, you can safely ignore this email.
          </p>
        </div>
      `,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => "");
    throw new Error(`Email delivery failed (${res.status}): ${errText.slice(0, 120)}`);
  }

  return { sentViaEmail: true, provider: "resend" };
}
