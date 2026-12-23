import { getDb, mapEventRow, mapQuestionRow } from "@/lib/db";
import { ProblemBrowser } from "@/components/ProblemBrowser";

export const dynamic = "force-dynamic";

export default function HomePage() {
  const db = getDb();
  const qRows = db
    .prepare("SELECT * FROM questions ORDER BY date_asked DESC, id DESC")
    .all() as Record<string, unknown>[];
  const eRows = db
    .prepare("SELECT * FROM calendar_events WHERE status = 'Upcoming' ORDER BY event_date ASC LIMIT 1")
    .all() as Record<string, unknown>[];

  const questions = qRows.map(mapQuestionRow);
  const nextEvent = eRows.length > 0 ? mapEventRow(eRows[0]) : null;

  return <ProblemBrowser initialQuestions={questions} nextEvent={nextEvent} />;
}
