// Accounts, sign-in codes and security events.
// With TURSO_DATABASE_URL and TURSO_AUTH_TOKEN set they live in Turso, so they survive deploys and are
// shared by every server instance. With neither set they stay in the local SQLite file.
// Questions, MCQs and the calendar are not here: they ship with each deploy (see db.ts).
import crypto from "node:crypto";
import { createClient } from "@libsql/client/web";
import { getDb } from "./db";

type Value = string | number | null;
export type Row = Record<string, unknown>;

export interface AccountsDb {
  /** True when the data outlives this server instance. */
  shared: boolean;
  get(sql: string, args?: Value[]): Promise<Row | undefined>;
  run(sql: string, args?: Value[]): Promise<{ changes: number; lastInsertRowid: number }>;
}

const SHARED_SCHEMA = [
  `CREATE TABLE IF NOT EXISTS users (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     name TEXT NOT NULL,
     email TEXT UNIQUE NOT NULL,
     password_hash TEXT NOT NULL,
     role TEXT NOT NULL DEFAULT 'member',
     created_at TEXT NOT NULL,
     totp_secret TEXT,
     totp_enabled INTEGER NOT NULL DEFAULT 0
   )`,
  `CREATE TABLE IF NOT EXISTS sessions (
     token TEXT PRIMARY KEY,
     user_id INTEGER NOT NULL,
     expires_at TEXT NOT NULL,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS security_events (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     user_id INTEGER,
     email TEXT,
     event_type TEXT NOT NULL,
     path TEXT NOT NULL,
     user_agent TEXT,
     created_at TEXT NOT NULL
   )`,
  `CREATE TABLE IF NOT EXISTS otp_codes (
     id INTEGER PRIMARY KEY AUTOINCREMENT,
     email TEXT NOT NULL,
     code_hash TEXT NOT NULL,
     purpose TEXT NOT NULL DEFAULT 'login',
     expires_at TEXT NOT NULL,
     attempts INTEGER NOT NULL DEFAULT 0,
     used INTEGER NOT NULL DEFAULT 0,
     created_at TEXT NOT NULL
   )`,
  "CREATE INDEX IF NOT EXISTS otp_codes_email ON otp_codes (email, created_at)",
];

function localAccounts(): AccountsDb {
  const db = getDb();
  return {
    shared: false,
    async get(sql, args = []) {
      return db.prepare(sql).get(...args) as Row | undefined;
    },
    async run(sql, args = []) {
      const info = db.prepare(sql).run(...args);
      return { changes: Number(info.changes), lastInsertRowid: Number(info.lastInsertRowid) };
    },
  };
}

async function openShared(url: string, authToken: string): Promise<AccountsDb> {
  const client = createClient({ url, authToken, intMode: "number" });
  await client.batch(SHARED_SCHEMA, "write");
  // Only an admin named in the environment. The public default admin (db.ts) must never reach Turso.
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (email && password) {
    const salt = crypto.randomBytes(16).toString("hex");
    const hash = `${salt}:${crypto.scryptSync(password, salt, 64).toString("hex")}`;
    await client.execute({
      sql: "INSERT OR IGNORE INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'admin', ?)",
      args: ["Studio Admin", email, hash, new Date().toISOString()],
    });
  }
  return {
    shared: true,
    async get(sql, args = []) {
      const result = await client.execute({ sql, args });
      const row = result.rows[0];
      return row ? Object.fromEntries(result.columns.map((name, i) => [name, row[i]])) : undefined;
    },
    async run(sql, args = []) {
      const result = await client.execute({ sql, args });
      return { changes: result.rowsAffected, lastInsertRowid: Number(result.lastInsertRowid ?? 0) };
    },
  };
}

let shared: Promise<AccountsDb> | null = null;

export async function getAccountsDb(): Promise<AccountsDb> {
  const url = process.env.TURSO_DATABASE_URL?.trim();
  const authToken = process.env.TURSO_AUTH_TOKEN?.trim();
  if (!url && !authToken) return localAccounts();
  // Never fall back to the local file: accounts written there would silently disappear.
  if (!url || !authToken) {
    throw Object.assign(new Error("Set both TURSO_DATABASE_URL and TURSO_AUTH_TOKEN, or neither."), {
      code: "TURSO_KEYS_INCOMPLETE",
    });
  }
  shared ??= openShared(url, authToken).catch((err) => {
    shared = null;
    throw err;
  });
  return shared;
}
