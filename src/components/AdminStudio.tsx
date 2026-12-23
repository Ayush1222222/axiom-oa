"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  CalendarDays,
  CheckCircle2,
  Code2,
  Film,
  FolderSync,
  HelpCircle,
  Loader2,
  Plus,
  Trash2,
  Upload,
} from "lucide-react";
import type { Difficulty, Question, RoundType, VideoChapter } from "@/lib/types";

interface ManimBundle {
  folder: string;
  mp4File: string;
  problemText: string;
  totalSeconds: number;
  chapters: VideoChapter[];
}

interface AdminStudioProps {
  initialQuestions: Question[];
  initialTab: "dsa" | "video" | "mcq" | "calendar";
}

export function AdminStudio({ initialQuestions, initialTab }: AdminStudioProps) {
  const router = useRouter();
  const [tab, setTab] = useState<"dsa" | "video" | "mcq" | "calendar">(initialTab);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Manim scanner state
  const [bundles, setBundles] = useState<ManimBundle[]>([]);
  const [scanning, setScanning] = useState(false);

  // 1. DSA Question Form
  const [title, setTitle] = useState("");
  const [company, setCompany] = useState("Google");
  const [companyColor, setCompanyColor] = useState("#58C4DD");
  const [difficulty, setDifficulty] = useState<Difficulty>("Medium");
  const [topicsStr, setTopicsStr] = useState("Dynamic Programming, Array");
  const [dateAsked, setDateAsked] = useState(new Date().toISOString().slice(0, 10));
  const [description, setDescription] = useState("");
  const [constraintsStr, setConstraintsStr] = useState("1 <= n <= 10^5");
  const [solutionNotes, setSolutionNotes] = useState("");
  const [testCases, setTestCases] = useState<
    { input: string; expected: string; isHidden: boolean }[]
  >([{ input: "", expected: "", isHidden: false }]);
  const [videoType, setVideoType] = useState<"none" | "mp4" | "youtube">("none");
  const [videoUrl, setVideoUrl] = useState("");
  const [chapters, setChapters] = useState<VideoChapter[]>([]);
  const [uploading, setUploading] = useState(false);

  // 2. Attach Video to Existing Question
  const [selectedSlug, setSelectedSlug] = useState(initialQuestions[0]?.slug || "");
  const [attachVideoType, setAttachVideoType] = useState<"mp4" | "youtube">("mp4");
  const [attachVideoUrl, setAttachVideoUrl] = useState("");
  const [attachChapters, setAttachChapters] = useState<VideoChapter[]>([]);

  // 3. MCQ Form
  const [mcqQuestion, setMcqQuestion] = useState("");
  const [mcqCode, setMcqCode] = useState("");
  const [mcqOptions, setMcqOptions] = useState(["", "", "", ""]);
  const [mcqCorrect, setMcqCorrect] = useState(0);
  const [mcqExplanation, setMcqExplanation] = useState("");
  const [mcqCompany, setMcqCompany] = useState("Amazon");
  const [mcqTopic, setMcqTopic] = useState("OS");
  const [mcqDifficulty, setMcqDifficulty] = useState<Difficulty>("Medium");

  // 4. Calendar Form
  const [evCompany, setEvCompany] = useState("Microsoft");
  const [evColor, setEvColor] = useState("#00A4EF");
  const [evRole, setEvRole] = useState("SDE Intern");
  const [evRound, setEvRound] = useState<RoundType>("OA");
  const [evDate, setEvDate] = useState(new Date().toISOString().slice(0, 10));
  const [evTime, setEvTime] = useState("19:00 IST");
  const [evPlatform, setEvPlatform] = useState("HackerRank");
  const [evDuration, setEvDuration] = useState(90);
  const [evNotes, setEvNotes] = useState("");

  const showSuccess = (msg: string) => {
    setErrorMsg(null);
    setStatusMsg(msg);
  };
  const showError = (msg: string) => {
    setStatusMsg(null);
    setErrorMsg(msg);
  };

  const scanManimFolder = async () => {
    setScanning(true);
    try {
      const res = await fetch("/api/manim-import");
      const data = await res.json();
      setBundles(data.bundles || []);
      if (!data.bundles?.length) {
        showError(`No rendered .mp4 bundles found in ${data.outDir || "D:\\antiXclaude\\out"}`);
      }
    } catch {
      showError("Failed to scan Manim output directory.");
    } finally {
      setScanning(false);
    }
  };

  const importBundle = async (bundle: ManimBundle, target: "new" | "attach") => {
    setUploading(true);
    try {
      const res = await fetch("/api/manim-import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ folder: bundle.folder, mp4File: bundle.mp4File }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);

      if (target === "new") {
        setVideoType("mp4");
        setVideoUrl(data.url);
        setChapters(bundle.chapters);
        if (!title) {
          setTitle(
            bundle.folder
              .replace(/[-_]+/g, " ")
              .replace(/\b\w/g, (c) => c.toUpperCase())
          );
        }
        if (!description && bundle.problemText) {
          setDescription(bundle.problemText);
        }
      } else {
        setAttachVideoType("mp4");
        setAttachVideoUrl(data.url);
        setAttachChapters(bundle.chapters);
      }
      showSuccess(`Imported ${bundle.mp4File} + ${bundle.chapters.length} timestamped chapters!`);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Import failed");
    } finally {
      setUploading(false);
    }
  };

  const handleFileUpload = async (
    file: File | undefined,
    onDone: (url: string) => void
  ) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      onDone(data.url);
      showSuccess(`Uploaded ${file.name} to ${data.url}`);
    } catch (err) {
      showError(err instanceof Error ? err.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  const submitDsa = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const validTests = testCases.filter((t) => t.input.trim() || t.expected.trim());
      const res = await fetch("/api/questions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          company,
          companyColor,
          difficulty,
          topics: topicsStr
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          dateAsked,
          description,
          constraints: constraintsStr
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          examples: validTests
            .filter((t) => !t.isHidden)
            .slice(0, 2)
            .map((t) => ({ input: t.input, output: t.expected })),
          testCases: validTests,
          solutionNotes,
          videoType: videoType === "none" ? null : videoType,
          videoUrl: videoType === "none" ? null : videoUrl || null,
          videoChapters: chapters,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showSuccess(`Created "${data.question.title}"!`);
      setTitle("");
      setDescription("");
      setSolutionNotes("");
      setVideoUrl("");
      setChapters([]);
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to save question");
    } finally {
      setSaving(false);
    }
  };

  const submitAttachVideo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlug || !attachVideoUrl) {
      showError("Select a question and provide a video URL or upload.");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch(`/api/questions/${selectedSlug}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          videoType: attachVideoType,
          videoUrl: attachVideoUrl,
          videoChapters: attachChapters,
        }),
      });
      if (!res.ok) throw new Error("Failed to attach video");
      showSuccess("Attached Manim video & chapters to question!");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to attach video");
    } finally {
      setSaving(false);
    }
  };

  const submitMcq = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/mcqs", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          question: mcqQuestion,
          codeSnippet: mcqCode.trim() || null,
          options: mcqOptions,
          correctIndex: mcqCorrect,
          explanation: mcqExplanation,
          company: mcqCompany,
          topic: mcqTopic,
          difficulty: mcqDifficulty,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showSuccess("MCQ saved to MCQ Arena!");
      setMcqQuestion("");
      setMcqCode("");
      setMcqOptions(["", "", "", ""]);
      setMcqExplanation("");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to save MCQ");
    } finally {
      setSaving(false);
    }
  };

  const submitEvent = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/calendar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company: evCompany,
          companyColor: evColor,
          role: evRole,
          roundType: evRound,
          eventDate: evDate,
          eventTime: evTime,
          platform: evPlatform,
          durationMins: Number(evDuration),
          notes: evNotes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      showSuccess(`Scheduled ${evCompany} (${evRound}) on ${evDate}!`);
      setEvNotes("");
      router.refresh();
    } catch (err) {
      showError(err instanceof Error ? err.message : "Failed to schedule event");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1100px] px-4 py-8 sm:px-6">
      <div className="mb-6">
        <h1 className="font-display text-3xl font-bold text-white">Admin Studio</h1>
        <p className="mt-1 text-sm text-slate-400">
          Add your placement DSA questions, attach Claude-generated 3Blue1Brown Manim videos, log
          new MCQs, and update your OA calendar.
        </p>
      </div>

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2">
        {(
          [
            { id: "dsa", label: "New DSA Question", icon: Code2 },
            { id: "video", label: "Attach Manim Video", icon: Film },
            { id: "mcq", label: "Add MCQ", icon: HelpCircle },
            { id: "calendar", label: "Add OA Date", icon: CalendarDays },
          ] as const
        ).map((t) => {
          const Icon = t.icon;
          const active = tab === t.id;
          return (
            <button
              key={t.id}
              onClick={() => {
                setTab(t.id);
                setStatusMsg(null);
                setErrorMsg(null);
              }}
              className={`flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                active
                  ? "border-[#F5C451]/50 bg-[#F5C451]/15 text-[#F5C451]"
                  : "border-white/10 bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-white"
              }`}
            >
              <Icon className="h-4 w-4" />
              {t.label}
            </button>
          );
        })}
      </div>

      {statusMsg && (
        <div className="mb-5 flex items-center gap-2 rounded-xl border border-[#52D681]/40 bg-[#52D681]/10 px-4 py-3 text-sm text-[#52D681]">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          {statusMsg}
        </div>
      )}
      {errorMsg && (
        <div className="mb-5 rounded-xl border border-[#F06464]/40 bg-[#F06464]/10 px-4 py-3 text-sm text-[#F06464]">
          {errorMsg}
        </div>
      )}

      {/* TAB 1: NEW DSA QUESTION */}
      {tab === "dsa" && (
        <form onSubmit={submitDsa} className="studio-card space-y-6 rounded-2xl p-6">
          {/* Quick Manim Folder Importer */}
          <div className="rounded-xl border border-[#F5C451]/25 bg-[#F5C451]/[0.05] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="font-display text-sm font-bold text-[#F5C451]">
                  Auto-Import from Claude Manim Pipeline (D:\antiXclaude\out)
                </h3>
                <p className="text-xs text-slate-400">
                  Scan your rendered Manim folders to pull the .mp4, problem text, and timestamped
                  beats automatically.
                </p>
              </div>
              <button
                type="button"
                onClick={scanManimFolder}
                disabled={scanning}
                className="inline-flex items-center gap-2 rounded-lg border border-[#F5C451]/40 bg-[#F5C451]/15 px-3 py-2 text-xs font-semibold text-[#F5C451] hover:bg-[#F5C451]/25"
              >
                {scanning ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <FolderSync className="h-3.5 w-3.5" />
                )}
                Scan Render Folder
              </button>
            </div>
            {bundles.length > 0 && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {bundles.map((b) => (
                  <div
                    key={b.folder}
                    className="flex items-center justify-between rounded-lg border border-white/10 bg-[#060913] p-3"
                  >
                    <div className="min-w-0">
                      <div className="truncate font-mono text-xs font-semibold text-white">
                        {b.folder}/{b.mp4File}
                      </div>
                      <div className="text-[11px] text-slate-400">
                        {b.chapters.length} chapters · {b.totalSeconds}s
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => importBundle(b, "new")}
                      className="rounded-md bg-[#58C4DD]/20 px-2.5 py-1 text-xs font-semibold text-[#58C4DD] hover:bg-[#58C4DD]/30"
                    >
                      Import
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Problem Title *
              </label>
              <input
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Minimum Cost to Connect Server Racks"
                className="w-full rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#58C4DD]/50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Company</label>
              <div className="flex gap-2">
                <input
                  value={company}
                  onChange={(e) => setCompany(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#58C4DD]/50"
                />
                <input
                  type="color"
                  value={companyColor}
                  onChange={(e) => setCompanyColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded-xl border border-white/10 bg-[#060913] p-1"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Difficulty
                </label>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                  className="w-full rounded-xl border border-white/10 bg-[#060913] px-3 py-2.5 text-sm text-white outline-none"
                >
                  <option value="Easy">Easy</option>
                  <option value="Medium">Medium</option>
                  <option value="Hard">Hard</option>
                </select>
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Date Asked
                </label>
                <input
                  type="date"
                  value={dateAsked}
                  onChange={(e) => setDateAsked(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060913] px-3 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Topics (comma-separated)
              </label>
              <input
                value={topicsStr}
                onChange={(e) => setTopicsStr(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none focus:border-[#58C4DD]/50"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Problem Statement (including stdin/stdout format)
              </label>
              <textarea
                rows={5}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem, input format, and output format..."
                className="w-full rounded-xl border border-white/10 bg-[#060913] p-3.5 text-sm text-white outline-none focus:border-[#58C4DD]/50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Constraints (one per line)
              </label>
              <textarea
                rows={3}
                value={constraintsStr}
                onChange={(e) => setConstraintsStr(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060913] p-3 font-mono text-xs text-white outline-none focus:border-[#58C4DD]/50"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                3b1b Intuition & Complexity Notes
              </label>
              <textarea
                rows={3}
                value={solutionNotes}
                onChange={(e) => setSolutionNotes(e.target.value)}
                placeholder="Key mathematical insight, invariant, and O(...) complexity..."
                className="w-full rounded-xl border border-white/10 bg-[#060913] p-3 text-sm text-white outline-none focus:border-[#58C4DD]/50"
              />
            </div>
          </div>

          {/* Test Cases */}
          <div className="space-y-3 border-t border-white/10 pt-5">
            <div className="flex items-center justify-between">
              <h3 className="font-display text-sm font-bold text-[#58C4DD]">
                Judge Test Cases (stdin → expected stdout)
              </h3>
              <button
                type="button"
                onClick={() =>
                  setTestCases((prev) => [...prev, { input: "", expected: "", isHidden: false }])
                }
                className="inline-flex items-center gap-1 rounded-lg border border-[#58C4DD]/30 bg-[#58C4DD]/10 px-2.5 py-1 text-xs font-semibold text-[#58C4DD]"
              >
                <Plus className="h-3.5 w-3.5" /> Add Case
              </button>
            </div>
            {testCases.map((tc, idx) => (
              <div
                key={idx}
                className="grid gap-3 rounded-xl border border-white/10 bg-[#060913] p-3 sm:grid-cols-12"
              >
                <textarea
                  rows={2}
                  placeholder="stdin"
                  value={tc.input}
                  onChange={(e) =>
                    setTestCases((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, input: e.target.value } : item))
                    )
                  }
                  className="rounded-lg border border-white/10 bg-[#0B1120] p-2 font-mono text-xs text-white sm:col-span-5"
                />
                <textarea
                  rows={2}
                  placeholder="expected stdout"
                  value={tc.expected}
                  onChange={(e) =>
                    setTestCases((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, expected: e.target.value } : item
                      )
                    )
                  }
                  className="rounded-lg border border-white/10 bg-[#0B1120] p-2 font-mono text-xs text-[#52D681] sm:col-span-5"
                />
                <div className="flex items-center justify-between gap-2 sm:col-span-2 sm:flex-col sm:justify-center">
                  <label className="flex items-center gap-1.5 text-xs text-slate-400">
                    <input
                      type="checkbox"
                      checked={tc.isHidden}
                      onChange={(e) =>
                        setTestCases((prev) =>
                          prev.map((item, i) =>
                            i === idx ? { ...item, isHidden: e.target.checked } : item
                          )
                        )
                      }
                    />
                    Hidden
                  </label>
                  <button
                    type="button"
                    onClick={() => setTestCases((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-slate-500 hover:text-[#F06464]"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Manim Video Section */}
          <div className="space-y-3 border-t border-white/10 pt-5">
            <h3 className="font-display text-sm font-bold text-[#F5C451]">
              Manim Video Solution (Optional)
            </h3>
            <div className="flex flex-wrap gap-2">
              {(["none", "mp4", "youtube"] as const).map((vt) => (
                <button
                  key={vt}
                  type="button"
                  onClick={() => setVideoType(vt)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                    videoType === vt
                      ? "bg-[#F5C451]/20 text-[#F5C451] ring-1 ring-[#F5C451]/40"
                      : "bg-white/5 text-slate-400"
                  }`}
                >
                  {vt === "none" ? "No Video Yet" : vt === "mp4" ? "Local / Hosted MP4" : "YouTube URL"}
                </button>
              ))}
            </div>

            {videoType !== "none" && (
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
                <input
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder={
                    videoType === "youtube"
                      ? "https://www.youtube.com/watch?v=..."
                      : "/uploads/videos/my-manim.mp4"
                  }
                  className="flex-1 rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 font-mono text-xs text-white outline-none"
                />
                {videoType === "mp4" && (
                  <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#58C4DD]/40 bg-[#58C4DD]/15 px-4 py-2.5 text-xs font-semibold text-[#58C4DD] hover:bg-[#58C4DD]/25">
                    <Upload className="h-3.5 w-3.5" />
                    {uploading ? "Uploading..." : "Upload .mp4"}
                    <input
                      type="file"
                      accept="video/mp4,video/webm"
                      className="hidden"
                      onChange={(e) =>
                        handleFileUpload(e.target.files?.[0], (url) => setVideoUrl(url))
                      }
                    />
                  </label>
                )}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#58C4DD] to-[#F5C451] px-6 py-3 text-sm font-bold text-[#060913] transition hover:brightness-110 disabled:opacity-50"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" />}
            Publish DSA Question
          </button>
        </form>
      )}

      {/* TAB 2: ATTACH MANIM VIDEO TO EXISTING QUESTION */}
      {tab === "video" && (
        <form onSubmit={submitAttachVideo} className="studio-card space-y-5 rounded-2xl p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#F5C451]/25 bg-[#F5C451]/[0.05] p-4">
            <span className="text-xs text-slate-300">
              Pull newly rendered Manim videos & chapters from{" "}
              <code className="text-[#F5C451]">D:\antiXclaude\out</code>
            </span>
            <button
              type="button"
              onClick={scanManimFolder}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#F5C451]/40 bg-[#F5C451]/15 px-3 py-1.5 text-xs font-semibold text-[#F5C451]"
            >
              <FolderSync className="h-3.5 w-3.5" />
              Scan Folder
            </button>
          </div>

          {bundles.length > 0 && (
            <div className="grid gap-2 sm:grid-cols-2">
              {bundles.map((b) => (
                <div
                  key={b.folder}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-[#060913] p-3"
                >
                  <div className="min-w-0">
                    <div className="truncate font-mono text-xs text-white">{b.mp4File}</div>
                    <div className="text-[11px] text-slate-400">{b.chapters.length} beats</div>
                  </div>
                  <button
                    type="button"
                    onClick={() => importBundle(b, "attach")}
                    className="rounded-md bg-[#58C4DD]/20 px-2.5 py-1 text-xs font-semibold text-[#58C4DD]"
                  >
                    Use This
                  </button>
                </div>
              ))}
            </div>
          )}

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Target Question
            </label>
            <select
              value={selectedSlug}
              onChange={(e) => setSelectedSlug(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
            >
              {initialQuestions.map((q) => (
                <option key={q.slug} value={q.slug} className="bg-[#0B1120]">
                  [{q.company}] {q.title}
                </option>
              ))}
            </select>
          </div>

          <div className="flex gap-2">
            {(["mp4", "youtube"] as const).map((vt) => (
              <button
                key={vt}
                type="button"
                onClick={() => setAttachVideoType(vt)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                  attachVideoType === vt
                    ? "bg-[#58C4DD]/20 text-[#58C4DD]"
                    : "bg-white/5 text-slate-400"
                }`}
              >
                {vt === "mp4" ? "Local / Hosted MP4" : "YouTube URL"}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-3 sm:flex-row">
            <input
              value={attachVideoUrl}
              onChange={(e) => setAttachVideoUrl(e.target.value)}
              placeholder="/uploads/videos/solution.mp4 or YouTube URL"
              className="flex-1 rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 font-mono text-xs text-white outline-none"
            />
            {attachVideoType === "mp4" && (
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-[#58C4DD]/40 bg-[#58C4DD]/15 px-4 py-2.5 text-xs font-semibold text-[#58C4DD]">
                <Upload className="h-3.5 w-3.5" />
                Upload .mp4
                <input
                  type="file"
                  accept="video/mp4,video/webm"
                  className="hidden"
                  onChange={(e) =>
                    handleFileUpload(e.target.files?.[0], (url) => setAttachVideoUrl(url))
                  }
                />
              </label>
            )}
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#58C4DD] to-[#F5C451] px-6 py-3 text-sm font-bold text-[#060913]"
          >
            Save Manim Video to Question
          </button>
        </form>
      )}

      {/* TAB 3: ADD MCQ */}
      {tab === "mcq" && (
        <form onSubmit={submitMcq} className="studio-card space-y-5 rounded-2xl p-6">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              MCQ Question *
            </label>
            <textarea
              required
              rows={3}
              value={mcqQuestion}
              onChange={(e) => setMcqQuestion(e.target.value)}
              placeholder="Paste the MCQ from your OA..."
              className="w-full rounded-xl border border-white/10 bg-[#060913] p-3.5 text-sm text-white outline-none focus:border-[#58C4DD]/50"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Optional Code Snippet
            </label>
            <textarea
              rows={2}
              value={mcqCode}
              onChange={(e) => setMcqCode(e.target.value)}
              placeholder="Optional C++ / Python / Java snippet..."
              className="w-full rounded-xl border border-white/10 bg-[#060913] p-3 font-mono text-xs text-[#58C4DD] outline-none"
            />
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            {mcqOptions.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="correctOption"
                  checked={mcqCorrect === idx}
                  onChange={() => setMcqCorrect(idx)}
                  className="accent-[#52D681]"
                />
                <input
                  required
                  value={opt}
                  onChange={(e) =>
                    setMcqOptions((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                  }
                  placeholder={`Option ${String.fromCharCode(65 + idx)}`}
                  className="flex-1 rounded-xl border border-white/10 bg-[#060913] px-3 py-2 text-sm text-white outline-none"
                />
              </div>
            ))}
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">
              Explanation
            </label>
            <textarea
              rows={2}
              value={mcqExplanation}
              onChange={(e) => setMcqExplanation(e.target.value)}
              placeholder="Why is this option correct?"
              className="w-full rounded-xl border border-white/10 bg-[#060913] p-3 text-sm text-white outline-none"
            />
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <input
              value={mcqCompany}
              onChange={(e) => setMcqCompany(e.target.value)}
              placeholder="Company"
              className="rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
            />
            <input
              value={mcqTopic}
              onChange={(e) => setMcqTopic(e.target.value)}
              placeholder="Topic (OS, CN, OOP...)"
              className="rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
            />
            <select
              value={mcqDifficulty}
              onChange={(e) => setMcqDifficulty(e.target.value as Difficulty)}
              className="rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
            >
              <option value="Easy">Easy</option>
              <option value="Medium">Medium</option>
              <option value="Hard">Hard</option>
            </select>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#58C4DD] to-[#F5C451] px-6 py-3 text-sm font-bold text-[#060913]"
          >
            Save MCQ
          </button>
        </form>
      )}

      {/* TAB 4: ADD OA CALENDAR EVENT */}
      {tab === "calendar" && (
        <form onSubmit={submitEvent} className="studio-card space-y-5 rounded-2xl p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Company</label>
              <div className="flex gap-2">
                <input
                  required
                  value={evCompany}
                  onChange={(e) => setEvCompany(e.target.value)}
                  className="flex-1 rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
                />
                <input
                  type="color"
                  value={evColor}
                  onChange={(e) => setEvColor(e.target.value)}
                  className="h-10 w-12 cursor-pointer rounded-xl border border-white/10 bg-[#060913] p-1"
                />
              </div>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Role</label>
              <input
                value={evRole}
                onChange={(e) => setEvRole(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                Round Type
              </label>
              <select
                value={evRound}
                onChange={(e) => setEvRound(e.target.value as RoundType)}
                className="w-full rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
              >
                <option value="OA">OA</option>
                <option value="Technical">Technical</option>
                <option value="System Design">System Design</option>
                <option value="HR">HR</option>
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Platform</label>
              <input
                value={evPlatform}
                onChange={(e) => setEvPlatform(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-xs font-semibold text-slate-300">Date</label>
              <input
                type="date"
                required
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#060913] px-3.5 py-2.5 text-sm text-white outline-none"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">Time</label>
                <input
                  value={evTime}
                  onChange={(e) => setEvTime(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#060913] px-3 py-2.5 text-sm text-white outline-none"
                />
              </div>
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-slate-300">
                  Mins
                </label>
                <input
                  type="number"
                  value={evDuration}
                  onChange={(e) => setEvDuration(Number(e.target.value))}
                  className="w-full rounded-xl border border-white/10 bg-[#060913] px-3 py-2.5 text-sm text-white outline-none"
                />
              </div>
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-xs font-semibold text-slate-300">Prep Notes</label>
            <textarea
              rows={3}
              value={evNotes}
              onChange={(e) => setEvNotes(e.target.value)}
              placeholder="Pattern, expected topics, time limits..."
              className="w-full rounded-xl border border-white/10 bg-[#060913] p-3 text-sm text-white outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#58C4DD] to-[#F5C451] px-6 py-3 text-sm font-bold text-[#060913]"
          >
            Add to OA Calendar
          </button>
        </form>
      )}
    </div>
  );
}
