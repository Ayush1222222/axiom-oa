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

/** Short name for a database error. The full text can quote the database address or key, so it is not logged. */
export function errorCode(err: unknown): string {
  return (err as { code?: string })?.code || (err instanceof Error ? err.name : "unknown");
}

/** Answers with a readable 503 when the accounts database can't be used. */
export function guardAccounts<A extends unknown[]>(handler: (...args: A) => Promise<Response>) {
  return async (...args: A): Promise<Response> => {
    try {
      return await handler(...args);
    } catch (err) {
      console.error("[AxiomOA] sign-in failed:", errorCode(err));
      return jsonError("Sign-in isn't available right now. Please try again in a few minutes.", 503);
    }
  };
}
