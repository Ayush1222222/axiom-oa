import fs from "node:fs";
import path from "node:path";
import { NextRequest, NextResponse } from "next/server";
import { requireAuth } from "@/lib/api-helpers";

export async function POST(req: NextRequest) {
  const auth = await requireAuth();
  if (auth.error) return auth.error;
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file || !(file instanceof File)) {
      return NextResponse.json({ error: "No video file provided" }, { status: 400 });
    }

    if (file.size > 100 * 1024 * 1024) {
      return NextResponse.json({ error: "Video file exceeds 100MB limit" }, { status: 413 });
    }

    const ext = path.extname(file.name).toLowerCase() || ".mp4";
    if (![".mp4", ".webm", ".mov"].includes(ext)) {
      return NextResponse.json(
        { error: "Only .mp4, .webm, and .mov files are supported" },
        { status: 400 }
      );
    }

    const uploadsDir = path.join(process.cwd(), "public", "uploads", "videos");
    if (!fs.existsSync(uploadsDir)) {
      fs.mkdirSync(uploadsDir, { recursive: true });
    }

    const safeBase = path
      .basename(file.name, ext)
      .toLowerCase()
      .replace(/[^a-z0-9-_]+/g, "-")
      .slice(0, 50);
    const filename = `${safeBase || "manim-solution"}-${Date.now().toString(36)}${ext}`;
    const targetPath = path.join(uploadsDir, filename);

    const bytes = await file.arrayBuffer();
    fs.writeFileSync(targetPath, Buffer.from(bytes));

    return NextResponse.json({
      url: `/uploads/videos/${filename}`,
      filename,
      size: file.size,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Upload failed" },
      { status: 500 }
    );
  }
}
