# AxiomOA — Placement DSA & 3Blue1Brown Manim Studio

Your personal placement OA platform built with **Next.js 15**, **SQLite (`node:sqlite`)**, **Monaco Editor**, and a **3Blue1Brown Manim Studio** frontend.

## Features
- **DSA Archive (`/`)**: Company-wise placement OA problems with live mastery progress, difficulty & topic filters, bookmarks, and Manim video badges.
- **Split-Pane DSA IDE (`/problems/[slug]`)**:
  - VS Code Monaco editor supporting **JavaScript, Python, C++, and Java**.
  - Multi-engine judge: Judge0 (if configured) → Piston API → local Node/Python fallback.
  - **3Blue1Brown Manim Player**: Plays local/hosted `.mp4` or YouTube videos with clickable timestamped chapters synced to playback.
- **MCQ Arena (`/mcqs`)**: Practice CS Core & OA MCQs with instant feedback, score tracking, and explanations.
- **OA Calendar (`/calendar`)**: Track upcoming OAs, technical rounds, platforms, and status (`Upcoming`, `Shortlisted`, `Completed`, `Missed`).
- **Admin Studio (`/admin`)**:
  - Protected behind session authentication (`/login`).
  - Add new DSA problems, test cases, MCQs, and OA dates without touching code.
  - **1-Click Manim Auto-Import**: Scans `D:\antiXclaude\out\` to automatically pull newly rendered `.mp4` videos and `timings.json` timestamped chapters.
- **Content Protection Shield (`ContentGuard`)**:
  - Anti-copy (`user-select: none`, clipboard/context-menu/drag blocking on protected questions & MCQs while keeping Monaco IDE editable), anti-print (`@media print`), privacy blur veil on focus loss / snipping shortcuts, dynamic per-user forensic watermark, DevTools detection, and automatic session logout with SQLite audit logging (`/api/security/violation`).

## Run Locally
```bash
npm run dev
```
Then open [http://localhost:3000](http://localhost:3000).
