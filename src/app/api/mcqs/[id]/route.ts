import { NextRequest, NextResponse } from "next/server";
import { getDb, mapMcqRow } from "@/lib/db";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  const body = await req.json();

  if (typeof body.isBookmarked === "boolean") {
    db.prepare("UPDATE mcqs SET is_bookmarked = ? WHERE id = ?").run(
      body.isBookmarked ? 1 : 0,
      Number(id)
    );
  }

  const row = db
    .prepare("SELECT * FROM mcqs WHERE id = ?")
    .get(Number(id)) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "MCQ not found" }, { status: 404 });
  }
  return NextResponse.json({ mcq: mapMcqRow(row) });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const db = getDb();
  db.prepare("DELETE FROM mcqs WHERE id = ?").run(Number(id));
  return NextResponse.json({ deleted: true });
}
