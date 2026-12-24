import { NextResponse } from "next/server";
import { getAccountsDb } from "@/lib/accounts-db";
import { guardAccounts, jsonError, requireAuth } from "@/lib/api-helpers";
import { buildOtpAuthUri, generateTotpSecret } from "@/lib/totp";

async function handle() {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const db = await getAccountsDb();
  const secret = generateTotpSecret();
  // By email, not id: a cookie issued before the accounts moved carries an id that may now be someone else's.
  const { changes } = await db.run("UPDATE users SET totp_secret = ?, totp_enabled = 0 WHERE email = ?", [
    secret,
    auth.user.email,
  ]);
  if (changes === 0) return jsonError("Please sign out and sign in again.", 401);

  const otpauthUri = buildOtpAuthUri(auth.user.email, secret, "AxiomOA");
  const qrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=220x220&data=${encodeURIComponent(otpauthUri)}`;

  return NextResponse.json({
    secret,
    otpauthUri,
    qrUrl,
  });
}

export const POST = guardAccounts(handle);
