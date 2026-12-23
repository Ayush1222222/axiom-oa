import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getDb } from "@/lib/db";
import { deleteSession, getCurrentUser, SESSION_COOKIE } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const body = await req.json().catch(() => ({}));
  const eventType = String(body.eventType || "unknown").slice(0, 80);
  const pagePath = String(body.path || "/").slice(0, 200);
  const forceLogout = Boolean(body.forceLogout);

  const user = await getCurrentUser();
  const db = getDb();

  db.prepare(
    `INSERT INTO security_events (user_id, email, event_type, path, user_agent, created_at)
     VALUES (?, ?, ?, ?, ?, ?)`
  ).run(
    user?.id ?? null,
    user?.email ?? "guest",
    eventType,
    pagePath,
    (req.headers.get("user-agent") || "").slice(0, 200),
    new Date().toISOString()
  );

  const res = NextResponse.json({ logged: true, loggedOut: forceLogout && user?.role !== "admin" });

  if (forceLogout && user && user.role !== "admin") {
    const store = await cookies();
    const token = store.get(SESSION_COOKIE)?.value;
    if (token) deleteSession(token);
    res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
  }

  return res;
}
