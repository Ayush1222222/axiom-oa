import { redirect } from "next/navigation";
import { getDb, mapQuestionRow } from "@/lib/db";
import { getCurrentUser } from "@/lib/auth";
import { AdminStudio } from "@/components/AdminStudio";

export const dynamic = "force-dynamic";

export default async function AdminPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string }>;
}) {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }

  const { tab } = await searchParams;
  const db = getDb();
  const rows = db
    .prepare("SELECT * FROM questions ORDER BY id DESC")
    .all() as Record<string, unknown>[];

  const initialTab =
    tab === "mcq" || tab === "calendar" || tab === "video" ? tab : "dsa";

  return (
    <AdminStudio
      initialQuestions={rows.map(mapQuestionRow)}
      initialTab={initialTab}
    />
  );
}
