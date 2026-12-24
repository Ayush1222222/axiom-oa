import { getDb, mapEventRow, mapQuestionRow } from "@/lib/db";
import { ProblemBrowser } from "@/components/ProblemBrowser";
import type { QuestionSummary } from "@/lib/types";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = getDb();
  const qRows = db
    .prepare("SELECT * FROM questions ORDER BY date_asked DESC, id DESC")
    .all() as Record<string, unknown>[];
  const eRows = db
    .prepare("SELECT * FROM calendar_events WHERE status = 'Upcoming' ORDER BY event_date ASC LIMIT 1")
    .all() as Record<string, unknown>[];

  // Named field by field: anything passed here is readable in the page source, which is outside
  // the content protection on the problem pages.
  const questions: QuestionSummary[] = qRows.map(mapQuestionRow).map((q) => ({
    id: q.id,
    slug: q.slug,
    title: q.title,
    company: q.company,
    companyColor: q.companyColor,
    difficulty: q.difficulty,
    topics: q.topics,
    dateAsked: q.dateAsked,
    isSolved: q.isSolved,
    isBookmarked: q.isBookmarked,
    hasVideo: Boolean(q.videoUrl),
  }));
  const nextEvent = eRows.length > 0 ? mapEventRow(eRows[0]) : null;

  return <ProblemBrowser initialQuestions={questions} nextEvent={nextEvent} />;
}
