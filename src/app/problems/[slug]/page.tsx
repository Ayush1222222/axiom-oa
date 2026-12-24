import { notFound } from "next/navigation";
import { getDb, mapQuestionRow, mapSubmissionRow } from "@/lib/db";
import { ProblemWorkspace } from "@/components/ProblemWorkspace";
import { isRunnerEnabled } from "@/lib/executor";

export const dynamic = "force-dynamic";

export default async function ProblemPage({
  params,
  searchParams,
}: {
  params: Promise<{ slug: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const { slug } = await params;
  const { tab } = await searchParams;
  const db = getDb();

  const row = db
    .prepare("SELECT * FROM questions WHERE slug = ?")
    .get(slug) as Record<string, unknown> | undefined;

  if (!row) {
    notFound();
  }

  const question = mapQuestionRow(row);
  const subRows = db
    .prepare("SELECT * FROM submissions WHERE question_id = ? ORDER BY id DESC LIMIT 15")
    .all(question.id) as Record<string, unknown>[];

  return (
    <ProblemWorkspace
      initialQuestion={question}
      initialSubmissions={subRows.map(mapSubmissionRow)}
      initialTab={tab === "video" ? "video" : "problem"}
      runnerEnabled={isRunnerEnabled()}
    />
  );
}
