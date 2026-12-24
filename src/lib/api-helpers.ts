import { NextResponse } from "next/server";
import { getCurrentUser, type AuthUser } from "./auth";
import { hasSigningSecret } from "./secret";

export function jsonError(message: string, status = 400) {
  return NextResponse.json({ error: message }, { status });
}

/** A 503 response when production has no signing secret, so sign-in stops before writing anything. */
export function signInUnavailable(): NextResponse | null {
  return hasSigningSecret() ? null : jsonError("Sign-in is not configured on this server.", 503);
}

export async function requireAuth(): Promise<
  { user: AuthUser; error: null } | { user: null; error: NextResponse }
> {
  const user = await getCurrentUser();
  if (!user) {
    return { user: null, error: jsonError("Authentication required. Please sign in.", 401) };
  }
  return { user, error: null };
}

export function parseIntId(raw: string): number | null {
  const id = Number(raw);
  return Number.isInteger(id) && id > 0 ? id : null;
}
