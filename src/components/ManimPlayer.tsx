"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowSquareOutIcon } from "@phosphor-icons/react";
import type { VideoChapter, VideoType } from "@/lib/types";

interface ManimPlayerProps {
  videoType: VideoType;
  videoUrl: string | null;
  chapters: VideoChapter[];
  title: string;
}

const SPEEDS = [0.75, 1, 1.25, 1.5, 2];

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
      <p className="glass-panel rounded-3xl px-6 py-14 text-center text-sm text-slate-400">
        There is no video for this question yet.
      </p>
    );
  }

  const isYouTube =
    videoType === "youtube" || videoUrl.includes("youtube.com") || videoUrl.includes("youtu.be");
  const ytId = isYouTube ? extractYouTubeId(videoUrl) : null;

  const activeChapterIdx = chapters.reduce((acc, ch, idx) => (currentTime >= ch.time ? idx : acc), 0);

  const seekTo = (sec: number) => {
    if (isYouTube) {
      setYtStart(sec);
      setCurrentTime(sec);
    } else if (videoRef.current) {
      videoRef.current.currentTime = sec;
      videoRef.current.play().catch(() => {});
      // On a phone the chapter list sits under the player, so bring the player back into view.
      videoRef.current.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  };

  return (
    <div
      className={`grid items-start gap-4 ${chapters.length > 0 ? "lg:grid-cols-[minmax(0,1fr)_320px]" : ""}`}
    >
      <div className="min-w-0">
        {/* As wide as the column allows, but never so tall that the controls drop off the screen. */}
        <div className="mx-auto max-w-[max(560px,calc((100vh_-_290px)*16/9))]">
          <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black">
            {isYouTube && ytId ? (
              <iframe
                key={`${ytId}-${ytStart}`}
                src={`https://www.youtube.com/embed/${ytId}?start=${ytStart}&autoplay=${ytStart > 0 ? 1 : 0}&rel=0`}
                title={title}
                className="h-full w-full"
                allow="accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
              />
            ) : (
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                controlsList="nodownload"
                disablePictureInPicture
                playsInline
                preload="metadata"
                onLoadedMetadata={(e) => {
                  e.currentTarget.playbackRate = playbackRate;
                }}
                onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                className="h-full w-full scroll-mt-24 object-contain"
              />
            )}
          </div>

          {isYouTube ? (
            <a
              href={videoUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-ice"
            >
              Open on YouTube <ArrowSquareOutIcon className="h-3 w-3" />
            </a>
          ) : (
            <div className="mt-3 flex flex-wrap items-center gap-1">
              <span className="mr-1 text-xs text-slate-500">Speed</span>
              {SPEEDS.map((rate) => (
                <button
                  key={rate}
                  onClick={() => setPlaybackRate(rate)}
                  aria-pressed={playbackRate === rate}
                  className={`rounded-lg px-2.5 py-1.5 font-mono text-xs transition ${
                    playbackRate === rate ? "bg-ice/20 text-ice" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {rate}x
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {chapters.length > 0 && (
        <div className="glass-panel rounded-2xl p-2">
          <h2 className="px-2 py-2 text-sm font-semibold text-white">Chapters</h2>
          <ol className="lg:max-h-[max(320px,calc(100vh_-_310px))] lg:overflow-y-auto">
            {chapters.map((ch, idx) => {
              const isActive = idx === activeChapterIdx;
              // "Step 4" says nothing about what happens there, so show the narration instead.
              const generic = /^Step \d+$/.test(ch.label) && Boolean(ch.description);
              // Narration is stored cut at 160 characters, often mid-word.
              let text = ch.description?.trim() ?? "";
              if (text.length >= 159 && !/[.!?]$/.test(text)) text = `${text.replace(/\s+\S*$/, "")}…`;
              return (
                <li key={`${ch.time}-${idx}`}>
                  <button
                    onClick={() => seekTo(ch.time)}
                    aria-current={isActive ? "true" : undefined}
                    className={`flex w-full items-start gap-3 rounded-xl px-2.5 py-2 text-left transition focus-visible:-outline-offset-2 ${
                      isActive ? "bg-gold/10" : "hover:bg-white/[0.06]"
                    }`}
                  >
                    <span
                      className={`w-9 shrink-0 pt-0.5 font-mono text-xs ${isActive ? "text-gold" : "text-slate-500"}`}
                    >
                      {formatTime(ch.time)}
                    </span>
                    <span className="min-w-0">
                      <span
                        className={`text-sm leading-5 ${generic ? "line-clamp-2" : "block"} ${isActive ? "font-semibold text-gold" : "text-slate-200"}`}
                      >
                        {generic ? text : ch.label}
                      </span>
                      {isActive && !generic && text && (
                        <span className="mt-0.5 block text-xs leading-5 text-slate-400">
                          {text}
                        </span>
                      )}
                    </span>
                  </button>
                </li>
              );
            })}
          </ol>
        </div>
      )}
    </div>
  );
}
