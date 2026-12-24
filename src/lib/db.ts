import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { SEED_EVENTS, SEED_MCQS, SEED_QUESTIONS } from "./seed-data";
import type { CalendarEvent, Mcq, Question, Submission } from "./types";

// Tracked in git and shipped with deploys: question content only, no accounts or activity.
// Refresh it with: node scripts/export-seed.mjs
const SEED_DB = path.join(process.cwd(), "data", "seed.db");
const DATA_DIR =
  process.env.AXIOM_DATA_DIR ||
  (process.env.VERCEL ? "/tmp/axiom-oa-data" : path.join(process.cwd(), "data"));
const DB_PATH = path.join(DATA_DIR, "axiom-oa.db");

let dbInstance: DatabaseSync | null = null;

export function getDb(): DatabaseSync {
  if (dbInstance) return dbInstance;

  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_PATH) && fs.existsSync(SEED_DB)) {
    fs.copyFileSync(SEED_DB, DB_PATH);
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");
  db.exec("PRAGMA foreign_keys = ON;");

  initSchema(db);
  seedIfEmpty(db);

  dbInstance = db;
  return db;
}

function initSchema(db: DatabaseSync) {
  db.exec(`
    CREATE TABLE IF NOT EXISTS questions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      slug TEXT UNIQUE NOT NULL,
      title TEXT NOT NULL,
      company TEXT NOT NULL,
      company_color TEXT NOT NULL DEFAULT '#58C4DD',
      difficulty TEXT NOT NULL,
      topics TEXT NOT NULL DEFAULT '[]',
      acceptance INTEGER NOT NULL DEFAULT 60,
      date_asked TEXT NOT NULL,
      description TEXT NOT NULL,
      constraints TEXT NOT NULL DEFAULT '[]',
      examples TEXT NOT NULL DEFAULT '[]',
      test_cases TEXT NOT NULL DEFAULT '[]',
      starter_code TEXT NOT NULL DEFAULT '{}',
      solution_notes TEXT NOT NULL DEFAULT '',
      solution_code TEXT NOT NULL DEFAULT '{}',
      video_type TEXT,
      video_url TEXT,
      video_chapters TEXT NOT NULL DEFAULT '[]',
      is_solved INTEGER NOT NULL DEFAULT 0,
      is_bookmarked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS mcqs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question TEXT NOT NULL,
      code_snippet TEXT,
      options TEXT NOT NULL,
      correct_index INTEGER NOT NULL,
      explanation TEXT NOT NULL,
      company TEXT NOT NULL,
      topic TEXT NOT NULL,
      difficulty TEXT NOT NULL DEFAULT 'Medium',
      date_asked TEXT NOT NULL,
      is_bookmarked INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS calendar_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      company TEXT NOT NULL,
      company_color TEXT NOT NULL DEFAULT '#58C4DD',
      role TEXT NOT NULL,
      round_type TEXT NOT NULL DEFAULT 'OA',
      event_date TEXT NOT NULL,
      event_time TEXT NOT NULL DEFAULT '19:00 IST',
      platform TEXT NOT NULL DEFAULT 'HackerRank',
      duration_mins INTEGER NOT NULL DEFAULT 90,
      status TEXT NOT NULL DEFAULT 'Upcoming',
      notes TEXT NOT NULL DEFAULT '',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS submissions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      question_id INTEGER NOT NULL,
      language TEXT NOT NULL,
      code TEXT NOT NULL,
      status TEXT NOT NULL,
      passed_count INTEGER NOT NULL,
      total_count INTEGER NOT NULL,
      runtime_ms INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      FOREIGN KEY (question_id) REFERENCES questions(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      email TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'member',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
    );

    CREATE TABLE IF NOT EXISTS security_events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER,
      email TEXT,
      event_type TEXT NOT NULL,
      path TEXT NOT NULL,
      user_agent TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS otp_codes (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      email TEXT NOT NULL,
      code_hash TEXT NOT NULL,
      purpose TEXT NOT NULL DEFAULT 'login',
      expires_at TEXT NOT NULL,
      attempts INTEGER NOT NULL DEFAULT 0,
      used INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);

  // Safe migration for TOTP Authenticator columns on existing DBs
  const userCols = db.prepare("PRAGMA table_info(users)").all() as { name: string }[];
  const colNames = new Set(userCols.map((c) => c.name));
  if (!colNames.has("totp_secret")) {
    db.exec("ALTER TABLE users ADD COLUMN totp_secret TEXT");
  }
  if (!colNames.has("totp_enabled")) {
    db.exec("ALTER TABLE users ADD COLUMN totp_enabled INTEGER NOT NULL DEFAULT 0");
  }
}

function seedIfEmpty(db: DatabaseSync) {
  const qCount = db.prepare("SELECT COUNT(*) as c FROM questions").get() as { c: number };
  const now = new Date().toISOString();

  if (qCount.c === 0) {
    const insertQ = db.prepare(`
      INSERT INTO questions (
        slug, title, company, company_color, difficulty, topics, acceptance,
        date_asked, description, constraints, examples, test_cases,
        starter_code, solution_notes, solution_code, video_type, video_url,
        video_chapters, is_solved, is_bookmarked, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, 0, ?)
    `);

    for (const q of SEED_QUESTIONS) {
      insertQ.run(
        q.slug,
        q.title,
        q.company,
        q.companyColor,
        q.difficulty,
        JSON.stringify(q.topics),
        q.acceptance,
        q.dateAsked,
        q.description,
        JSON.stringify(q.constraints),
        JSON.stringify(q.examples),
        JSON.stringify(q.testCases),
        JSON.stringify(q.starterCode),
        q.solutionNotes,
        JSON.stringify(q.solutionCode),
        q.videoType,
        q.videoUrl,
        JSON.stringify(q.videoChapters),
        now
      );
    }
  }

  const mCount = db.prepare("SELECT COUNT(*) as c FROM mcqs").get() as { c: number };
  if (mCount.c === 0) {
    const insertM = db.prepare(`
      INSERT INTO mcqs (
        question, code_snippet, options, correct_index, explanation,
        company, topic, difficulty, date_asked, is_bookmarked, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?)
    `);
    for (const m of SEED_MCQS) {
      insertM.run(
        m.question,
        m.codeSnippet,
        JSON.stringify(m.options),
        m.correctIndex,
        m.explanation,
        m.company,
        m.topic,
        m.difficulty,
        m.dateAsked,
        now
      );
    }
  }

  const eCount = db.prepare("SELECT COUNT(*) as c FROM calendar_events").get() as { c: number };
  if (eCount.c === 0) {
    const insertE = db.prepare(`
      INSERT INTO calendar_events (
        company, company_color, role, round_type, event_date, event_time,
        platform, duration_mins, status, notes, created_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const e of SEED_EVENTS) {
      insertE.run(
        e.company,
        e.companyColor,
        e.role,
        e.roundType,
        e.eventDate,
        e.eventTime,
        e.platform,
        e.durationMins,
        e.status,
        e.notes,
        now
      );
    }
  }

  seedAdmin(db, now);
}

function seedAdmin(db: DatabaseSync, now: string) {
  let email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  let password = process.env.ADMIN_PASSWORD;

  if (email && password) {
    if (db.prepare("SELECT 1 FROM users WHERE email = ?").get(email)) return;
  } else {
    // The default password is public, so the default admin only ever exists in development.
    if (process.env.NODE_ENV === "production") return;
    const uCount = db.prepare("SELECT COUNT(*) as c FROM users").get() as { c: number };
    if (uCount.c > 0) return;
    email = "admin@axiomoa.dev";
    password = "admin123";
  }

  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(password, salt, 64).toString("hex");
  db.prepare(
    "INSERT INTO users (name, email, password_hash, role, created_at) VALUES (?, ?, ?, 'admin', ?)"
  ).run("Studio Admin", email, `${salt}:${hash}`, now);
}

export function mapQuestionRow(row: Record<string, unknown>): Question {
  return {
    id: Number(row.id),
    slug: String(row.slug),
    title: String(row.title),
    company: String(row.company),
    companyColor: String(row.company_color || "#58C4DD"),
    difficulty: row.difficulty as Question["difficulty"],
    topics: JSON.parse(String(row.topics || "[]")),
    acceptance: Number(row.acceptance ?? 60),
    dateAsked: String(row.date_asked),
    description: String(row.description),
    constraints: JSON.parse(String(row.constraints || "[]")),
    examples: JSON.parse(String(row.examples || "[]")),
    testCases: JSON.parse(String(row.test_cases || "[]")),
    starterCode: JSON.parse(String(row.starter_code || "{}")),
    solutionNotes: String(row.solution_notes || ""),
    solutionCode: JSON.parse(String(row.solution_code || "{}")),
    videoType: (row.video_type as Question["videoType"]) ?? null,
    videoUrl: row.video_url ? String(row.video_url) : null,
    videoChapters: JSON.parse(String(row.video_chapters || "[]")),
    isSolved: Boolean(row.is_solved),
    isBookmarked: Boolean(row.is_bookmarked),
    createdAt: String(row.created_at),
  };
}

export function mapMcqRow(row: Record<string, unknown>): Mcq {
  return {
    id: Number(row.id),
    question: String(row.question),
    codeSnippet: row.code_snippet ? String(row.code_snippet) : null,
    options: JSON.parse(String(row.options || "[]")),
    correctIndex: Number(row.correct_index),
    explanation: String(row.explanation),
    company: String(row.company),
    topic: String(row.topic),
    difficulty: row.difficulty as Mcq["difficulty"],
    dateAsked: String(row.date_asked),
    isBookmarked: Boolean(row.is_bookmarked),
    createdAt: String(row.created_at),
  };
}

export function mapEventRow(row: Record<string, unknown>): CalendarEvent {
  return {
    id: Number(row.id),
    company: String(row.company),
    companyColor: String(row.company_color || "#58C4DD"),
    role: String(row.role),
    roundType: row.round_type as CalendarEvent["roundType"],
    eventDate: String(row.event_date),
    eventTime: String(row.event_time),
    platform: String(row.platform),
    durationMins: Number(row.duration_mins),
    status: row.status as CalendarEvent["status"],
    notes: String(row.notes || ""),
    createdAt: String(row.created_at),
  };
}

export function mapSubmissionRow(row: Record<string, unknown>): Submission {
  return {
    id: Number(row.id),
    questionId: Number(row.question_id),
    language: row.language as Submission["language"],
    code: String(row.code),
    status: String(row.status),
    passedCount: Number(row.passed_count),
    totalCount: Number(row.total_count),
    runtimeMs: Number(row.runtime_ms),
    createdAt: String(row.created_at),
  };
}
