import { NextRequest, NextResponse } from "next/server";
import { getDb, mapEventRow } from "@/lib/db";
import { jsonError, parseIntId, requireAuth } from "@/lib/api-helpers";

const VALID_STATUSES = new Set(["Upcoming", "Completed", "Shortlisted", "Missed"]);

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id: rawId } = await context.params;
  const id = parseIntId(rawId);
  if (!id) return jsonError("Invalid event id", 400);

  const db = getDb();
  const body = await req.json().catch(() => null);
  if (!body) return jsonError("Invalid JSON body", 400);

  if (body.status) {
    if (!VALID_STATUSES.has(String(body.status))) {
      return jsonError("Invalid status value", 400);
    }
    db.prepare("UPDATE calendar_events SET status = ? WHERE id = ?").run(
      String(body.status),
      id
    );
  }
  if (typeof body.notes === "string") {
    db.prepare("UPDATE calendar_events SET notes = ? WHERE id = ?").run(body.notes, id);
  }

  const row = db
    .prepare("SELECT * FROM calendar_events WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;

  if (!row) return jsonError("Event not found", 404);
  return NextResponse.json({ event: mapEventRow(row) });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id: rawId } = await context.params;
  const id = parseIntId(rawId);
  if (!id) return jsonError("Invalid event id", 400);

  const db = getDb();
  const info = db.prepare("DELETE FROM calendar_events WHERE id = ?").run(id);
  if (info.changes === 0) return jsonError("Event not found", 404);
  return NextResponse.json({ deleted: true });
}
