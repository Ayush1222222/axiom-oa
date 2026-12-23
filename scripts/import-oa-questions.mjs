import fs from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const SOURCE_DIR = "D:\\oahelper-ss\\questions_by_company";
const DB_PATH = path.join(process.cwd(), "data", "axiom-oa.db");

const COMPANY_NORMALIZE = {
  "amd": "AMD",
  "arm india": "ARM India",
  "bank of america": "Bank of America",
  "cockroach labs": "Cockroach Labs",
  "eternal zomato": "Zomato (Eternal)",
  "goldman sachs oa": "Goldman Sachs",
  "idfc-first-bank": "IDFC First Bank",
  "jpmorgan chase": "JPMorgan Chase",
  "mathworks_iitkgp": "MathWorks",
  "mathworks": "MathWorks",
  "tcs": "TCS",
  "uipath": "UiPath",
  "valuelabs - evalground": "ValueLabs",
  "wells fargo": "Wells Fargo",
  "aidash": "AiDash",
};

const COMPANY_COLORS = {
  "Accenture": "#A100FF",
  "Accenture Japan": "#B94DFF",
  "AiDash": "#22D3EE",
  "Amazon": "#FF9900",
  "AMD": "#ED1C24",
  "ARM India": "#0091BD",
  "Bank of America": "#E31837",
  "Blend": "#6366F1",
  "Cockroach Labs": "#6933FF",
  "D. E. Shaw & Co": "#0EA5E9",
  "ENTNT": "#14B8A6",
  "Zomato (Eternal)": "#E23744",
  "Fastenal": "#2563EB",
  "Flipkart": "#F7CA00",
  "Goldman Sachs": "#7399C6",
  "Google": "#4285F4",
  "IBM": "#0F62FE",
  "IBM Bekasi": "#4589FF",
  "IDFC First Bank": "#9B1C31",
  "Infosys": "#007CC3",
  "Innovacer": "#38BDF8",
  "JPMorgan Chase": "#117ACA",
  "MathWorks": "#E16737",
  "Microsoft": "#00A4EF",
  "Myntra": "#FF3F6C",
  "Nokia": "#124191",
  "Oracle": "#F80000",
  "Oyo": "#EE2E24",
  "Salesforce": "#00A1E0",
  "Sprinklr": "#0AA5FF",
  "Squarepoint": "#34D399",
  "Standard Chartered": "#38D200",
  "TCS": "#5F259F",
  "Tekion": "#00C4B4",
  "Thoughtspot": "#8B5CF6",
  "Tower Research": "#F5C451",
  "UiPath": "#FA4616",
  "ValueLabs": "#06B6D4",
  "Visa": "#3B82F6",
  "Walmart": "#0071CE",
  "Wells Fargo": "#D71E28",
  "Wipro": "#A855F7",
};

const FALLBACK_COLORS = ["#58C4DD", "#F5C451", "#52D681", "#A78BFA", "#FB7185", "#38BDF8"];

function hashColor(name) {
  if (COMPANY_COLORS[name]) return COMPANY_COLORS[name];
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return FALLBACK_COLORS[h % FALLBACK_COLORS.length];
}

function normalizeCompany(folderName) {
  const key = folderName.trim().toLowerCase();
  if (COMPANY_NORMALIZE[key]) return COMPANY_NORMALIZE[key];
  return folderName.trim();
}

const MONTH_MAP = {
  jan: "01", feb: "02", mar: "03", apr: "04", may: "05", jun: "06",
  jul: "07", aug: "08", sep: "09", oct: "10", nov: "11", dec: "12",
};

function extractDateFromCompanyLine(rawCompany) {
  const m = rawCompany.match(/(\d{1,2})\s*(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)/i);
  if (m) {
    const day = m[1].padStart(2, "0");
    const mon = MONTH_MAP[m[2].toLowerCase()];
    return `2026-${mon}-${day}`;
  }
  return "2026-11-15";
}

function inferTopics(title, body) {
  const text = `${title}\n${body}`.toLowerCase();
  const topics = [];
  const rules = [
    ["Dynamic Programming", /\b(dp|dynamic programming|subsequence|knapsack|ways to|minimum number of|coin|partition)\b/],
    ["Graph", /\b(graph|vertex|vertices|edge|edges|directed|undirected|euler|path|cycle|connected|shortest path|bfs|dfs|network)\b/],
    ["Tree", /\b(tree|root|leaf|subtree|ancestor|binary tree|parent node)\b/],
    ["String", /\b(string|substring|palindrome|character|word|lexicograph|prefix|suffix|anagram)\b/],
    ["Sliding Window", /\b(consecutive|contiguous|subarray|window|k consecutive)\b/],
    ["Binary Search", /\b(binary search|minimize the maximum|maximize the minimum|threshold|sorted)\b/],
    ["Greedy", /\b(greedy|earliest|schedule|interval|minimum cost|maximum profit|operations needed)\b/],
    ["Matrix / Grid", /\b(grid|matrix|row|column|2d|cells|board|square)\b/],
    ["Math", /\b(divide|divisor|prime|modulo|gcd|lcm|sum of|digit|number|bit|xor)\b/],
    ["Sorting", /\b(sort|permutation|arrangement|order|rank|median|inequality)\b/],
    ["Hash Map", /\b(frequency|distinct|unique|repeated|duplicate|count|pairs)\b/],
  ];

  for (const [label, regex] of rules) {
    if (regex.test(text)) topics.push(label);
    if (topics.length >= 3) break;
  }
  if (topics.length === 0) topics.push("Array");
  return topics;
}

function cleanLatexAndMarkdown(text) {
  return text
    // Convert \( x \) to `x`
    .replace(/\\\(\s*(.*?)\s*\\\)/g, "`$1`")
    // Convert \[ ... \] to code block or clean text
    .replace(/\\\[\s*([\s\S]*?)\s*\\\]/g, "\n```\n$1\n```\n")
    // Clean common LaTeX macros inside backticks
    .replace(/\\le\b/g, "<=")
    .replace(/\\ge\b/g, ">=")
    .replace(/\\neq\b/g, "!=")
    .replace(/\\times\b/g, "*")
    .replace(/\\cdot\b/g, "*")
    .replace(/\\ldots\b/g, "...")
    .replace(/\\dots\b/g, "...")
    .replace(/\\text\{([^}]*)\}/g, "$1")
    .trim();
}

function parseMarkdownFile(filePath, folderName) {
  const raw = fs.readFileSync(filePath, "utf8").replace(/\r\n/g, "\n");
  const lines = raw.split("\n");

  let title = path.basename(filePath, ".md").replace(/^\d+__/, "").replace(/-/g, " ");
  let rawCompany = folderName;
  let difficulty = "Medium";

  const bodyLines = [];
  let seenFirstTitle = false;

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (i < 10 && trimmed.startsWith("# ")) {
      if (!seenFirstTitle) {
        title = trimmed.slice(2).trim();
        seenFirstTitle = true;
      }
      // skip duplicate H1 title right after metadata
      continue;
    }
    if (i < 10 && /^\*\*Company:\*\*/i.test(trimmed)) {
      rawCompany = trimmed.replace(/^\*\*Company:\*\*/i, "").trim();
      continue;
    }
    if (i < 10 && /^\*\*Difficulty:\*\*/i.test(trimmed)) {
      const d = trimmed.replace(/^\*\*Difficulty:\*\*/i, "").trim();
      if (/easy/i.test(d)) difficulty = "Easy";
      else if (/hard/i.test(d)) difficulty = "Hard";
      else difficulty = "Medium";
      continue;
    }
    if (/^Source:\s+/i.test(trimmed)) {
      continue;
    }
    if (/^_Designed by Qwen/i.test(trimmed)) {
      continue;
    }
    bodyLines.push(line);
  }

  const description = cleanLatexAndMarkdown(bodyLines.join("\n").replace(/\n{3,}/g, "\n\n"));
  const company = normalizeCompany(folderName);
  const companyColor = hashColor(company);
  const dateAsked = extractDateFromCompanyLine(rawCompany);
  const topics = inferTopics(title, description);

  const fileBase = path.basename(filePath, ".md").toLowerCase();
  const slug = fileBase.replace(/^\d+__/, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const acceptance =
    difficulty === "Easy" ? 72 : difficulty === "Medium" ? 56 : 38;

  const starterCode = {
    javascript: `const fs = require("fs");\nconst input = fs.readFileSync(0, "utf8").trim();\n\n// ${title}\n// Read from stdin and print your answer to stdout\nconsole.log(input);`,
    python: `import sys\n\ndef solve():\n    data = sys.stdin.read().strip()\n    # ${title}\n    print(data)\n\nif __name__ == "__main__":\n    solve()`,
    cpp: `#include <bits/stdc++.h>\nusing namespace std;\n\nint main() {\n    ios::sync_with_stdio(false);\n    cin.tie(nullptr);\n    // ${title}\n    return 0;\n}`,
    java: `import java.util.*;\n\npublic class Main {\n    public static void main(String[] args) {\n        Scanner sc = new Scanner(System.in);\n        // ${title}\n    }\n}`,
  };

  return {
    slug,
    title,
    company,
    companyColor,
    difficulty,
    topics,
    acceptance,
    dateAsked,
    description,
    constraints: [],
    examples: [],
    testCases: [],
    starterCode,
    solutionNotes: `Upload or attach a 3Blue1Brown Manim video walkthrough for **${title}** from Admin Studio, or add your own approach notes and test cases here.`,
    solutionCode: starterCode,
  };
}

function main() {
  if (!fs.existsSync(SOURCE_DIR)) {
    console.error("Source directory not found:", SOURCE_DIR);
    process.exit(1);
  }

  const db = new DatabaseSync(DB_PATH);
  db.exec("PRAGMA journal_mode = WAL;");

  // Keep Kruskal's MST (with its real Manim video!), replace the 4 generic dummy questions
  const keepSlugs = ["kruskal-minimum-spanning-tree"];
  db.prepare(
    `DELETE FROM questions WHERE slug NOT IN (${keepSlugs.map(() => "?").join(",")})`
  ).run(...keepSlugs);

  const upsert = db.prepare(`
    INSERT INTO questions (
      slug, title, company, company_color, difficulty, topics, acceptance,
      date_asked, description, constraints, examples, test_cases,
      starter_code, solution_notes, solution_code, video_type, video_url,
      video_chapters, is_solved, is_bookmarked, created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NULL, NULL, '[]', 0, 0, ?)
    ON CONFLICT(slug) DO UPDATE SET
      title = excluded.title,
      company = excluded.company,
      company_color = excluded.company_color,
      difficulty = excluded.difficulty,
      topics = excluded.topics,
      date_asked = excluded.date_asked,
      description = excluded.description
  `);

  const companies = fs.readdirSync(SOURCE_DIR, { withFileTypes: true }).filter((d) => d.isDirectory());
  let imported = 0;
  const seenSlugs = new Set(keepSlugs);
  const now = new Date().toISOString();

  for (const compDir of companies) {
    const dirPath = path.join(SOURCE_DIR, compDir.name);
    const mdFiles = fs.readdirSync(dirPath).filter((f) => f.endsWith(".md")).sort();

    for (const file of mdFiles) {
      const q = parseMarkdownFile(path.join(dirPath, file), compDir.name);
      let finalSlug = q.slug;
      let suffix = 2;
      while (seenSlugs.has(finalSlug)) {
        finalSlug = `${q.slug}-${suffix++}`;
      }
      seenSlugs.add(finalSlug);

      upsert.run(
        finalSlug,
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
        now
      );
      imported++;
    }
  }

  const total = db.prepare("SELECT COUNT(*) as c FROM questions").get().c;
  const companyCount = db.prepare("SELECT COUNT(DISTINCT company) as c FROM questions").get().c;
  console.log(`Imported ${imported} OA questions. Total in DB: ${total} across ${companyCount} companies.`);
}

main();
