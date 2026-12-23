import { getDb, mapEventRow } from "@/lib/db";
import { OaCalendar } from "@/components/OaCalendar";

export const dynamic = "force-dynamic";

export default function CalendarPage() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM calendar_events ORDER BY event_date ASC, id DESC")
    .all() as Record<string, unknown>[];

  return <OaCalendar initialEvents={rows.map(mapEventRow)} />;
}
