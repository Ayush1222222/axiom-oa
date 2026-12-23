import { NextRequest, NextResponse } from "next/server";
import { getDb, mapQuestionRow, mapSubmissionRow } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";

export async function GET(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();
  const row = db
    .prepare("SELECT * FROM questions WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  const question = mapQuestionRow(row);
  const subRows = db
    .prepare("SELECT * FROM submissions WHERE question_id = ? ORDER BY id DESC LIMIT 15")
    .all(question.id) as Record<string, unknown>[];

  return NextResponse.json({
    question,
    submissions: subRows.map(mapSubmissionRow),
  });
}

export async function PATCH(
  req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const { slug } = await context.params;
  const db = getDb();
  const existing = db
    .prepare("SELECT * FROM questions WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;

  if (!existing) {
    return NextResponse.json({ error: "Question not found" }, { status: 404 });
  }

  const body = await req.json().catch(() => null);
  if (!body) return jsonError("Invalid JSON body", 400);

  const isAdminFieldUpdate =
    body.videoType !== undefined ||
    body.videoUrl !== undefined ||
    body.videoChapters !== undefined ||
    body.solutionNotes !== undefined;

  if (isAdminFieldUpdate) {
    const auth = await requireAuth();
    if (auth.error) return auth.error;
  }

  const updates: string[] = [];
  const values: (string | number | null)[] = [];

  if (typeof body.isBookmarked === "boolean") {
    updates.push("is_bookmarked = ?");
    values.push(body.isBookmarked ? 1 : 0);
  }
  if (typeof body.isSolved === "boolean") {
    updates.push("is_solved = ?");
    values.push(body.isSolved ? 1 : 0);
  }
  if (body.videoType !== undefined) {
    updates.push("video_type = ?");
    values.push(body.videoType);
  }
  if (body.videoUrl !== undefined) {
    updates.push("video_url = ?");
    values.push(body.videoUrl);
  }
  if (body.videoChapters !== undefined) {
    updates.push("video_chapters = ?");
    values.push(JSON.stringify(body.videoChapters));
  }
  if (body.solutionNotes !== undefined) {
    updates.push("solution_notes = ?");
    values.push(body.solutionNotes);
  }

  if (updates.length > 0) {
    values.push(slug);
    db.prepare(`UPDATE questions SET ${updates.join(", ")} WHERE slug = ?`).run(...values);
  }

  const updated = db
    .prepare("SELECT * FROM questions WHERE slug = ?")
    .get(slug) as Record<string, unknown>;

  return NextResponse.json({ question: mapQuestionRow(updated) });
}

export async function DELETE(
  _req: NextRequest,
  context: { params: Promise<{ slug: string }> }
) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  const { slug } = await context.params;
  const db = getDb();
  const info = db.prepare("DELETE FROM questions WHERE slug = ?").run(slug);
  if (info.changes === 0) return jsonError("Question not found", 404);
  return NextResponse.json({ deleted: true });
}
