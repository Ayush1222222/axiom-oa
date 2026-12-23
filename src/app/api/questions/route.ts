import { NextRequest, NextResponse } from "next/server";
import { getDb, mapQuestionRow } from "@/lib/db";
import { jsonError, requireAuth } from "@/lib/api-helpers";

export async function GET(req: NextRequest) {
  const db = getDb();
  const { searchParams } = new URL(req.url);
  const search = searchParams.get("search")?.trim().toLowerCase() || "";
  const difficulty = searchParams.get("difficulty") || "";
  const topic = searchParams.get("topic") || "";
  const company = searchParams.get("company") || "";
  const bookmarked = searchParams.get("bookmarked");
  const solved = searchParams.get("solved");
  const hasVideo = searchParams.get("hasVideo");

  const rows = db
    .prepare("SELECT * FROM questions ORDER BY date_asked DESC, id DESC")
    .all() as Record<string, unknown>[];

  let questions = rows.map(mapQuestionRow);

  if (search) {
    questions = questions.filter(
      (q) =>
        q.title.toLowerCase().includes(search) ||
        q.company.toLowerCase().includes(search) ||
        q.topics.some((t) => t.toLowerCase().includes(search))
    );
  }
  if (difficulty && difficulty !== "All") {
    questions = questions.filter((q) => q.difficulty === difficulty);
  }
  if (topic && topic !== "All") {
    questions = questions.filter((q) => q.topics.includes(topic));
  }
  if (company && company !== "All") {
    questions = questions.filter((q) => q.company.toLowerCase() === company.toLowerCase());
  }
  if (bookmarked === "true") {
    questions = questions.filter((q) => q.isBookmarked);
  }
  if (solved === "true") {
    questions = questions.filter((q) => q.isSolved);
  }
  if (hasVideo === "true") {
    questions = questions.filter((q) => Boolean(q.videoUrl));
  }

  return NextResponse.json({ questions });
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  try {
    const db = getDb();
    const body = await req.json();

    const title = String(body.title || "").trim();
    const company = String(body.company || "Custom OA").trim();
    if (!title) {
      return jsonError("Title is required", 400);
    }

    const baseSlug = title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 60);
    const slug = body.slug || `${baseSlug}-${Date.now().toString(36).slice(-4)}`;

    const now = new Date().toISOString();
    const dateAsked = body.dateAsked || now.slice(0, 10);

    const defaultStarter = {
      javascript: `const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\n// Write your solution here\nconsole.log(input);`,
      python: `import sys\ndata = sys.stdin.read().strip()\n# Write your solution here\nprint(data)`,
      cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // Write your solution here\n    return 0;\n}`,
      java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // Write your solution here\n    }\n}`,
    };

    const stmt = db.prepare(`
      INSERT INTO questions (
        slug, title, company, company_color, difficulty, topics, acceptance,
        date_asked, description, constraints, examples, test_cases,
        starter_code, solution_notes, solution_code, video_type, video_url,
        video_chapters, is_solved, is_bookmarked, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
    `);

    const info = stmt.run(
      slug,
      title,
      company,
      body.companyColor || "#58C4DD",
      body.difficulty || "Medium",
      JSON.stringify(body.topics || ["Array"]),
      Number(body.acceptance ?? 60),
      dateAsked,
      body.description || "",
      JSON.stringify(body.constraints || []),
      JSON.stringify(body.examples || []),
      JSON.stringify(body.testCases || []),
      JSON.stringify(body.starterCode || defaultStarter),
      body.solutionNotes || "",
      JSON.stringify(body.solutionCode || defaultStarter),
      body.videoType || null,
      body.videoUrl || null,
      JSON.stringify(body.videoChapters || []),
      now
    );

    const row = db
      .prepare("SELECT * FROM questions WHERE id = ?")
      .get(Number(info.lastInsertRowid)) as Record<string, unknown>;

    return NextResponse.json({ question: mapQuestionRow(row) }, { status: 201 });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to create question" },
      { status: 500 }
    );
  }
}
