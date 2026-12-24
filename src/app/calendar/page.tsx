import { getDb, mapEventRow } from "@/lib/db";
import { OaCalendar } from "@/components/OaCalendar";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function CalendarPage() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM calendar_events ORDER BY event_date ASC, id DESC")
    .all() as Record<string, unknown>[];

  // Changing the schedule needs a signed-in user, so the controls only show for one.
  return <OaCalendar initialEvents={rows.map(mapEventRow)} canEdit={Boolean(await getCurrentUser())} />;
}
