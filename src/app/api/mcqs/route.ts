import { NextRequest, NextResponse } from "next/server";
import { getDb, mapMcqRow } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const topic = searchParams.get("topic") || "";
  const company = searchParams.get("company") || "";

  const rows = db
    .prepare("SELECT * FROM mcqs ORDER BY date_asked DESC, id DESC")
    .all() as Record<string, unknown>[];

  let mcqs = rows.map(mapMcqRow);
  if (topic && topic !== "All") {
    mcqs = mcqs.filter((m) => m.topic === topic);
  }
  if (company && company !== "All") {
    mcqs = mcqs.filter((m) => m.company.toLowerCase() === company.toLowerCase());
  }

  return NextResponse.json({ mcqs });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  try {
    const db = getDb();
    const body = await req.json();

    if (!body.question || !Array.isArray(body.options) || body.options.length < 2) {
      return jsonError("Question and at least 2 options are required", 400);
    }

    const now = new Date().toISOString();
    const info = db
      .prepare(`
        INSERT INTO mcqs (
          question, code_snippet, options, correct_index, explanation,
          company, topic, difficulty, date_asked, is_bookmarked, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
      `)
      .run(
        String(body.question).trim(),
        body.codeSnippet ? String(body.codeSnippet) : null,
        JSON.stringify(body.options),
        Number(body.correctIndex ?? 0),
        String(body.explanation || ""),
        String(body.company || "Custom OA").trim(),
        String(body.topic || "CS Core").trim(),
        body.difficulty || "Medium",
        body.dateAsked || now.slice(0, 10),
        now
      );

    const row = db
      .prepare("SELECT * FROM mcqs WHERE id = ?")
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;

    return NextResponse.json({ mcq: mapMcqRow(row) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create MCQ" },
      { status: 500 }
    );
  }
}
