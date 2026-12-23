import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const MANIM_OUT_DIR = "D:\\antiXclaude\\out";
const PUBLIC_VIDEOS_DIR = path.join(process.cwd(), "public", "uploads", "videos");
const DB_PATH = path.join(process.cwd(), "data", "axiom-oa.db");

function parseChapters(dirPath) {
  const timingsFile = path.join(dirPath, "timings.json");
  if (!fs.existsSync(timingsFile)) return [];
  try {
    const data = JSON.parse(fs.readFileSync(timingsFile, "utf8"));
    if (!Array.isArray(data.beats)) return [];
    return data.beats.map((b) => {
      const rawKey = String(b.key || "Beat");
      const label = rawKey
        .replace(/^intro$/i, "Intro & Intuition")
        .replace(/^outro$/i, "Outro & Complexity")
        .replace(/^step(\d+)$/i, "Step $1")
        .replace(/[_-]+/g, " ");
      return {
        time: Math.floor(Number(b.start || 0)),
        label,
        description: String(b.text || "").slice(0, 160),
      };
    });
  } catch {
    return [];
  }
}

function titleFromSlug(slug) {
  return slug
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c) => c.toUpperCase());
}

function main() {
  if (!fs.existsSync(MANIM_OUT_DIR)) {
    console.error("Manim out dir not found:", MANIM_OUT_DIR);
    process.exit(1);
  }
  if (!fs.existsSync(PUBLIC_VIDEOS_DIR)) {
    fs.mkdirSync(PUBLIC_VIDEOS_DIR, { recursive: true });
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");

  const folders = fs
    .readdirSync(MANIM_OUT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith("_") && d.name !== "logs");

  const linked = [];
  const created = [];

  for (const dir of folders) {
    const dirPath = path.join(MANIM_OUT_DIR, dir.name);
    const files = fs.readdirSync(dirPath);
    const mp4 = files.find((f) => f.endsWith(".mp4"));
    if (!mp4) continue;

    // Copy MP4 into public/uploads/videos
    const srcMp4 = path.join(dirPath, mp4);
    const destMp4 = path.join(PUBLIC_VIDEOS_DIR, mp4);
    fs.copyFileSync(srcMp4, destMp4);
    const videoUrl = `/uploads/videos/${mp4}`;
    const chapters = parseChapters(dirPath);

    // Optional problem.txt & solution.py
    const probPath = path.join(dirPath, "problem.txt");
    const probText = fs.existsSync(probPath) ? fs.readFileSync(probPath, "utf8").trim() : "";
    const solPath = path.join(dirPath, "solution.py");
    const solPy = fs.existsSync(solPath) ? fs.readFileSync(solPath, "utf8").trim() : "";

    // Find matching question by exact slug or known alias
    const candidateSlug =
      dir.name === "kruskal-mst" ? "kruskal-minimum-spanning-tree" : dir.name;

    let row = db
      .prepare("SELECT id, slug, title, solution_code FROM questions WHERE slug = ?")
      .get(candidateSlug);

    if (!row) {
      // Try partial slug match
      row = db
        .prepare("SELECT id, slug, title, solution_code FROM questions WHERE slug LIKE ? LIMIT 1")
        .get(`%${dir.name}%`);
    }

    if (row) {
      let solCodeObj = {};
      try {
        solCodeObj = JSON.parse(String(row.solution_code || "{}"));
      } catch {
        solCodeObj = {};
      }
      if (solPy && !solCodeObj.python) {
        solCodeObj.python = solPy;
      }

      db.prepare(
        `UPDATE questions
         SET video_type = 'mp4',
             video_url = ?,
             video_chapters = ?,
             solution_code = ?
         WHERE id = ?`
      ).run(videoUrl, JSON.stringify(chapters), JSON.stringify(solCodeObj), Number(row.id));

      linked.push({ slug: row.slug, mp4, chapters: chapters.length });
    } else {
      // Create a new question entry so this Manim video is immediately watchable & solvable
      const now = new Date().toISOString();
      const title = titleFromSlug(dir.name);
      const starter = {
        javascript: `const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\n// ${title}\nconsole.log(input);`,
        python: `import sys\ndata = sys.stdin.read().strip()\n# ${title}\nprint(data)`,
        cpp: `#include <bits/stdc++.h>\nusing namespace std;\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    return 0;\n}`,
        java: `import java.util.*;\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n    }\n}`,
      };
      const solCode = { ...starter, ...(solPy ? { python: solPy } : {}) };

      db.prepare(
        `INSERT INTO questions (
          slug, title, company, company_color, difficulty, topics, acceptance,
          date_asked, description, constraints, examples, test_cases,
          starter_code, solution_notes, solution_code, video_type, video_url,
          video_chapters, is_solved, is_bookmarked, created_at
        ) VALUES (?, ?, 'Google', '#4285F4', 'Medium', '["Algorithms"]', 60, ?, ?, '[]', '[]', '[]', ?, ?, ?, 'mp4', ?, ?, 0, 0, ?)`
      ).run(
        dir.name,
        title,
        now.slice(0, 10),
        probText || `Solve **${title}** and watch the 3Blue1Brown Manim visual walkthrough.`,
        JSON.stringify(starter),
        "Watch the interactive 3Blue1Brown Manim visual walkthrough in the **Manim Video** tab for the complete step-by-step intuition and complexity proof.",
        JSON.stringify(solCode),
        videoUrl,
        JSON.stringify(chapters),
        now
      );
      created.push({ slug: dir.name, mp4, chapters: chapters.length });
    }
  }

  db.exec("PRAGMA wal_checkpoint(TRUNCATE);");
  const withVideos = db.prepare("SELECT COUNT(*) as c FROM questions WHERE video_url IS NOT NULL").get().c;
  const total = db.prepare("SELECT COUNT(*) as c FROM questions").get().c;

  console.log(`Linked ${linked.length} existing questions:`, linked.map((x) => `${x.slug} (${x.chapters} ch)`).join(", "));
  if (created.length) {
    console.log(`Created ${created.length} new video questions:`, created.map((x) => `${x.slug} (${x.chapters} ch)`).join(", "));
  }
  console.log(`Total questions in DB: ${total} | With Manim Videos: ${withVideos}`);
}

main();
