import { NextRequest, NextResponse } from "next/server";
import { getDb, mapEventRow } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  const body = await req.json();

  if (body.status) {
    db.prepare("UPDATE calendar_events SET status = ? WHERE id = ?").run(
      String(body.status),
      Number(id)
    );
  }
  if (typeof body.notes === "string") {
    db.prepare("UPDATE calendar_events SET notes = ? WHERE id = ?").run(
      body.notes,
      Number(id)
    );
  }

  const row = db
    .prepare("SELECT * FROM calendar_events WHERE id = ?")
    .get(Number(id)) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Event not found" }, { status: 404 });
  }
  return NextResponse.json({ event: mapEventRow(row) });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  db.prepare("DELETE FROM calendar_events WHERE id = ?").run(Number(id));
  return NextResponse.json({ deleted: true });
}
