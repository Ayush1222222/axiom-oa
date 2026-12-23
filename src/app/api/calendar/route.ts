import { NextRequest, NextResponse } from "next/server";
import { getDb, mapEventRow } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";

export async function GET() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM calendar_events ORDER BY event_date ASC, id DESC")
    .all() as Record<string, unknown>[];

  return NextResponse.json({ events: rows.map(mapEventRow) });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  try {
    const db = getDb();
    const body = await req.json();

    if (!body.company || !body.eventDate) {
      return jsonError("Company and date are required", 400);
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(`
        INSERT INTO calendar_events (
          company, company_color, role, round_type, event_date, event_time,
          platform, duration_mins, status, notes, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `)
      .run(
        String(body.company).trim(),
        body.companyColor || "#58C4DD",
        String(body.role || "SDE / Intern").trim(),
        body.roundType || "OA",
        String(body.eventDate),
        String(body.eventTime || "19:00 IST"),
        String(body.platform || "HackerRank"),
        Number(body.durationMins ?? 90),
        body.status || "Upcoming",
        String(body.notes || ""),
        now
      );

    const row = db
      .prepare("SELECT * FROM calendar_events WHERE id = ?")
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;

    return NextResponse.json({ event: mapEventRow(row) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create event" },
      { status: 500 }
    );
  }
}
