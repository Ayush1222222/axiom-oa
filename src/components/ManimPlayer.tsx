"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Film, Play, Sparkles, Clock, ExternalLink } from "lucide-react";
import type { VideoChapter, VideoType } from "@/lib/types";

interface ManimPlayerProps {
  videoType: VideoType;
  videoUrl: string | null;
  chapters: VideoChapter[];
  title: string;
}

function formatTime(seconds: number): string {
  const m = Math.floor(seconds / 60);
  const s = Math.floor(seconds % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(
    /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([a-zA-Z0-9_-]{11})/
  );
  return match ? match[1] : null;
}

export function ManimPlayer({ videoType, videoUrl, chapters, title }: ManimPlayerProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [playbackRate, setPlaybackRate] = useState(1);
  const [ytStart, setYtStart] = useState(0);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.playbackRate = playbackRate;
    }
  }, [playbackRate]);

  if (!videoUrl) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#58C4DD]/25 bg-[#080D1B]/80 px-6 py-14 text-center">
        <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F5C451]/30 bg-[#F5C451]/10">
          <Film className="h-7 w-7 text-[#F5C451]" />
        </div>
        <h3 className="font-display text-lg font-semibold text-white">
          No Manim Video Attached Yet
        </h3>
        <p className="mt-2 max-w-md text-sm text-slate-400">
          Generate a 3Blue1Brown-style Manim explanation with Claude, then upload the{" "}
          <code className="rounded bg-white/5 px-1.5 py-0.5 text-[#58C4DD]">.mp4</code>, import
          directly from <code className="rounded bg-white/5 px-1.5 py-0.5 text-[#F5C451]">D:\antiXclaude\out</code>,
          or paste a YouTube link in Admin Studio.
        </p>
        <Link
          href="/admin"
          className="mt-5 inline-flex items-center gap-2 rounded-lg border border-[#F5C451]/40 bg-[#F5C451]/15 px-4 py-2 text-sm font-semibold text-[#F5C451] transition hover:bg-[#F5C451]/25"
        >
          <Sparkles className="h-4 w-4" />
          Open Admin Studio
        </Link>
      </div>
    );
  }

  const isYouTube =
    videoType === "youtube" ||
    videoUrl.includes("youtube.com") ||
    videoUrl.includes("youtu.be");
  const ytId = isYouTube ? extractYouTubeId(videoUrl) : null;

  const activeChapterIdx = chapters.reduce((acc, ch, idx) => {
    if (currentTime >= ch.time) return idx;
    return acc;
  }, 0);

  const seekTo = (sec: number) => {
    if (isYouTube) {
      setYtStart(sec);
      setCurrentTime(sec);
    } else if (videoRef.current) {
      videoRef.current.currentTime = sec;
      videoRef.current.play().catch(() => {});
    }
  };

  return (
    <div className="space-y-4">
      <div className="overflow-hidden rounded-2xl border border-[#58C4DD]/25 bg-black shadow-[0_0_40px_rgba(88,196,221,0.12)]">
        <div className="flex items-center justify-between border-b border-white/10 bg-[#0B1120] px-4 py-2.5">
          <div className="flex items-center gap-2">
            <span className="h-2 w-2 rounded-full bg-[#F5C451] shadow-[0_0_8px_#F5C451]" />
            <span className="font-display text-xs font-semibold uppercase tracking-wider text-[#F5C451]">
              3Blue1Brown Manim Visual Walkthrough
            </span>
          </div>
          {!isYouTube && (
            <div className="flex items-center gap-1">
              {[0.75, 1, 1.25, 1.5, 2].map((rate) => (
                <button
                  key={rate}
                  onClick={() => setPlaybackRate(rate)}
                  className={`rounded px-2 py-0.5 font-mono text-[11px] transition ${
                    playbackRate === rate
                      ? "bg-[#58C4DD]/25 text-[#58C4DD]"
                      : "text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          )}
          {isYouTube && (
            <a
              href={videoUrl}
              target="_blank"
              rel="noreferrer"
              className="flex items-center gap-1 text-xs text-slate-400 hover:text-[#58C4DD]"
            >
              YouTube <ExternalLink className="h-3 w-3" />
            </a>
          )}
        </div>

        <div className="relative aspect-video w-full bg-black">
          {isYouTube && ytId ? (
            <iframe
              key={`${ytId}-${ytStart}`}
              src={`https://www.youtube.com/embed/${ytId}?start=${ytStart}&autoplay=${ytStart > 0 ? 1 : 0}&rel=0`}
              title={title}
              className="h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <video
              ref={videoRef}
              src={videoUrl}
              controls
              playsInline
              onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
              className="h-full w-full object-contain"
            />
          )}
        </div>
      </div>

      {chapters.length > 0 && (
        <div className="rounded-2xl border border-[#58C4DD]/15 bg-[#0B1120]/90 p-4">
          <div className="mb-3 flex items-center justify-between">
            <h4 className="flex items-center gap-2 font-display text-sm font-semibold text-white">
              <Clock className="h-4 w-4 text-[#58C4DD]" />
              Interactive Chapters ({chapters.length})
            </h4>
            <span className="font-mono text-xs text-slate-400">
              Click any beat to jump
            </span>
          </div>

          <div className="space-y-1.5">
            {chapters.map((ch, idx) => {
              const isActive = idx === activeChapterIdx;
              return (
                <button
                  key={`${ch.time}-${idx}`}
                  onClick={() => seekTo(ch.time)}
                  className={`flex w-full items-start gap-3 rounded-xl border px-3 py-2.5 text-left transition-all ${
                    isActive
                      ? "border-[#F5C451]/45 bg-[#F5C451]/10"
                      : "border-transparent bg-white/[0.02] hover:border-[#58C4DD]/25 hover:bg-white/[0.05]"
                  }`}
                >
                  <span
                    className={`mt-0.5 inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 font-mono text-xs font-semibold ${
                      isActive
                        ? "bg-[#F5C451]/20 text-[#F5C451]"
                        : "bg-[#58C4DD]/15 text-[#58C4DD]"
                    }`}
                  >
                    <Play className="h-2.5 w-2.5 fill-current" />
                    {formatTime(ch.time)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div
                      className={`text-sm font-medium ${
                        isActive ? "text-[#F5C451]" : "text-slate-100"
                      }`}
                    >
                      {ch.label}
                    </div>
                    {ch.description && (
                      <p className="mt-0.5 text-xs leading-relaxed text-slate-400">
                        {ch.description}
                      </p>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
