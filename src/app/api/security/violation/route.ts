import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAccountsDb } from "@/lib/accounts-db";
import { deleteSession, getCurrentUser, SESSION_COOKIE } from "@/lib/auth";
import { errorCode } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const eventType = String(body.eventType || "unknown").slice(0, 80);
  const pagePath = String(body.path || "/").slice(0, 200);
  const forceLogout = Boolean(body.forceLogout);

  const user = await getCurrentUser();
  // A failed log write must not stop the sign-out below.
  try {
    const db = await getAccountsDb();
    // Anyone can call this route, so guests are not written to the shared database.
    if (user || !db.shared) {
      await db.run(
        `INSERT INTO security_events (user_id, email, event_type, path, user_agent, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
        [
          user?.id ?? null,
          user?.email ?? "guest",
          eventType,
          pagePath,
          (req.headers.get("user-agent") || "").slice(0, 200),
          new Date().toISOString(),
        ]
      );
    }
  } catch (err) {
    console.error("[AxiomOA] security event not saved:", errorCode(err));
  }

  const res = NextResponse.json({ logged: true, loggedOut: forceLogout && user?.role !== "admin" });

  if (forceLogout && user && user.role !== "admin") {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token) await deleteSession(token);
    res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  }

  return res;
}
