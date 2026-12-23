import { NextRequest, NextResponse } from "next/server";
import { getDb, mapMcqRow } from "@/lib/db";
import { jsonError, parseIntId, requireAuth } from "@/lib/api-helpers";

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id: rawId } = await context.params;
  const id = parseIntId(rawId);
  if (!id) return jsonError("Invalid MCQ id", 400);

  const db = getDb();
  const body = await req.json().catch(() => null);
  if (!body) return jsonError("Invalid JSON body", 400);

  if (typeof body.isBookmarked === "boolean") {
    db.prepare("UPDATE mcqs SET is_bookmarked = ? WHERE id = ?").run(
      body.isBookmarked ? 1 : 0,
      id
    );
  }

  const row = db
    .prepare("SELECT * FROM mcqs WHERE id = ?")
    .get(id) as Record<string, unknown> | undefined;

  if (!row) return jsonError("MCQ not found", 404);
  return NextResponse.json({ mcq: mapMcqRow(row) });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;

  const { id: rawId } = await context.params;
  const id = parseIntId(rawId);
  if (!id) return jsonError("Invalid MCQ id", 400);

  const db = getDb();
  const info = db.prepare("DELETE FROM mcqs WHERE id = ?").run(id);
  if (info.changes === 0) return jsonError("MCQ not found", 404);
  return NextResponse.json({ deleted: true });
}
