// Writes data/seed.db, the database that is committed and deployed, from your local data/axiom-oa.db.
// Only the content tables listed below are copied: never accounts, sessions, codes, logs or submissions.
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const SOURCE = path.join(process.cwd(), "data", "axiom-oa.db");
const TARGET = path.join(process.cwd(), "data", "seed.db");
const TEMP = `${TARGET}.tmp`;
const CONTENT_TABLES = ["questions", "mcqs", "calendar_events"];

if (!fs.existsSync(SOURCE)) {
  console.error(`No local database at ${SOURCE}`);
  process.exit(1);
}
fs.rmSync(TEMP, { force: true });

// A new file built from an allow-list, so deleted rows cannot linger in it.
const db = new DatabaseSync(TEMP);
db.prepare("ATTACH DATABASE ? AS source").run(SOURCE);
for (const table of CONTENT_TABLES) {
  const schema = db
    .prepare("SELECT sql FROM source.sqlite_master WHERE type = 'table' AND name = ?")
    .get(table);
  if (!schema) throw new Error(`Table ${table} is missing from ${SOURCE}`);
  db.exec(schema.sql);
  db.exec(`INSERT INTO main.${table} SELECT * FROM source.${table}`);
  const { c } = db.prepare(`SELECT COUNT(*) AS c FROM main.${table}`).get();
  console.log(`${table}: ${c}`);
}
// Solved and bookmarked marks are your own activity, not content.
db.exec("UPDATE main.questions SET is_solved = 0, is_bookmarked = 0");
db.exec("UPDATE main.mcqs SET is_bookmarked = 0");
db.close();

fs.renameSync(TEMP, TARGET);
console.log(`Wrote ${TARGET}`);
