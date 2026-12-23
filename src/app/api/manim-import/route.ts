import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-helpers";

const MANIM_OUT_DIR = path.resolve(process.cwd(), "..", "out");

export async function GET() {
  try {
    if (!fs.existsSync(MANIM_OUT_DIR)) {
      return NextResponse.json({ bundles: [], outDir: MANIM_OUT_DIR });
    }

    const entries = fs.readdirSync(MANIM_OUT_DIR, { withFileTypes: true });
    const bundles = [];

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const dirPath = path.join(MANIM_OUT_DIR, entry.name);
      const files = fs.readdirSync(dirPath);
      const mp4 = files.find((f) => f.endsWith(".mp4"));
      if (!mp4) continue;

      let problemText = "";
      const probFile = path.join(dirPath, "problem.txt");
      if (fs.existsSync(probFile)) {
        problemText = fs.readFileSync(probFile, "utf8").trim();
      }

      let chapters: { time: number; label: string; description: string }[] = [];
      let totalSeconds = 0;
      const timingsFile = path.join(dirPath, "timings.json");
      if (fs.existsSync(timingsFile)) {
        try {
          const t = JSON.parse(fs.readFileSync(timingsFile, "utf8"));
          totalSeconds = Math.round(Number(t.total_seconds || 0));
          if (Array.isArray(t.beats)) {
            chapters = t.beats.map((b: { key?: string; start?: number; text?: string }) => ({
              time: Math.floor(Number(b.start || 0)),
              label: String(b.key || "Beat").replace(/^step(\d+)$/i, "Step $1").replace(/^intro$/i, "Intro").replace(/^outro$/i, "Outro & Complexity"),
              description: String(b.text || "").slice(0, 140),
            }));
          }
        } catch {
          // ignore malformed timings
        }
      }

      bundles.push({
        folder: entry.name,
        mp4File: mp4,
        problemText,
        totalSeconds,
        chapters,
      });
    }

    return NextResponse.json({ bundles, outDir: MANIM_OUT_DIR });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to scan Manim output directory" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  try {
    const { folder, mp4File } = await req.json();
    if (!folder || !mp4File) {
      return NextResponse.json({ error: "folder and mp4File are required" }, { status: 400 });
    }

    const safeFolder = path.basename(String(folder));
    const safeMp4 = path.basename(String(mp4File));
    const srcPath = path.join(MANIM_OUT_DIR, safeFolder, safeMp4);

    if (!fs.existsSync(srcPath)) {
      return NextResponse.json({ error: "Source MP4 not found" }, { status: 404 });
    }

    const destDir = path.join(process.cwd(), "public", "uploads", "videos");
    if (!fs.existsSync(destDir)) {
      fs.mkdirSync(destDir, { recursive: true });
    }

    const destPath = path.join(destDir, safeMp4);
    fs.copyFileSync(srcPath, destPath);

    return NextResponse.json({ url: `/uploads/videos/${safeMp4}` });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Import failed" },
      { status: 500 }
    );
  }
}
