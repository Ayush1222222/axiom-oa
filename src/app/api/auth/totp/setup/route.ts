import { NextResponse } from "next/server";
import { getDb } from "@/lib/db";
import { requireAuth } from "@/lib/api-helpers";
import { buildOtpAuthUri, generateTotpSecret } from "@/lib/totp";

export async function POST() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = getDb();
  const secret = generateTotpSecret();
  db.prepare("UPDATE users SET totp_secret = ?, totp_enabled = 0 WHERE id = ?").run(
    secret,
    auth.user.id
  );

  const otpauthUri = buildOtpAuthUri(auth.user.email, secret, "AxiomOA");
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(otpauthUri)}`;

  return NextResponse.json({
    secret,
    otpauthUri,
    qrUrl,
  });
}
