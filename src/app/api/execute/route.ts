import { NextRequest, NextResponse } from "next/server";
import { getDb, mapQuestionRow } from "@/lib/db";
import { executeAgainstTests } from "@/lib/executor";
import type { Language, TestCase } from "@/lib/types";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { questionId, language, code, mode, customInput } = body as {
      questionId: number;
      language: Language;
      code: string;
      mode: "run" | "submit" | "custom";
      customInput?: string;
    };

    if (!code || !language) {
      return NextResponse.json({ error: "Language and code are required" }, { status: 400 });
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
