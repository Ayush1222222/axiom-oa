import { getDb, mapMcqRow } from "@/lib/db";
import { McqArena } from "@/components/McqArena";
import { getCurrentUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function McqsPage() {
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM mcqs ORDER BY date_asked DESC, id DESC")
    .all() as Record<string, unknown>[];

  return <McqArena initialMcqs={rows.map(mapMcqRow)} canEdit={Boolean(await getCurrentUser())} />;
}
