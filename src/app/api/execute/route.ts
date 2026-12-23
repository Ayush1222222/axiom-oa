import { NextRequest, NextResponse } from "next/server";
import { getDb, mapQuestionRow } from "@/lib/db";
import { executeAgainstTests } from "@/lib/executor";
import type { Language, TestCase } from "@/lib/types";

const ALLOWED_LANGS = new Set<Language>(["cpp", "python", "java", "javascript"]);

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body) {
      return NextResponse.json({ error: "Invalid JSON payload" }, { status: 400 });
    }
    const { questionId, language, code, mode, customInput } = body as {
      questionId: number;
      language: Language;
      code: string;
      mode: "run" | "submit" | "custom";
      customInput?: string;
    };

    if (!code || typeof code !== "string" || code.length > 65536) {
      return NextResponse.json({ error: "Code is required (max 64KB)" }, { status: 400 });
    }
    if (!ALLOWED_LANGS.has(language)) {
      return NextResponse.json({ error: "Unsupported language" }, { status: 400 });
    }
    if (!Number.isInteger(questionId) || questionId <= 0) {
      return NextResponse.json({ error: "Invalid questionId" }, { status: 400 });
    }

    const db = getDb();
    const row = db
      .prepare("SELECT * FROM questions WHERE id = ?")
      .get(questionId) as Record<string, unknown> | undefined;

    if (!row) {
      return NextResponse.json({ error: "Question not found" }, { status: 404 });
    }

    const question = mapQuestionRow(row);
    let tests: TestCase[] = question.testCases;

    if (mode === "custom") {
      tests = [{ input: customInput || "", expected: "", isHidden: false }];
    } else if (mode === "run") {
      const publicTests = question.testCases.filter((t) => !t.isHidden);
      tests = publicTests.length > 0 ? publicTests : question.testCases.slice(0, 2);
    }

    const result = await executeAgainstTests(language, code, tests);

    if (mode === "submit") {
      db.prepare(`
        INSERT INTO submissions (
          question_id, language, code, status, passed_count, total_count, runtime_ms, created_at
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)
      `).run(
        question.id,
        language,
        code,
        result.status,
        result.passedCount,
        result.totalCount,
        result.runtimeMs,
        new Date().toISOString()
      );

      if (result.status === "Accepted") {
        db.prepare("UPDATE questions SET is_solved = 1 WHERE id = ?").run(question.id);
      }
    }

    return NextResponse.json(result);
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Execution error" },
      { status: 500 }
    );
  }
}
