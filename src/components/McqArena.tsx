"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bookmark,
  CheckCircle2,
  HelpCircle,
  PlusCircle,
  RotateCcw,
  XCircle,
} from "lucide-react";
import type { Mcq } from "@/lib/types";

export function McqArena({ initialMcqs }: { initialMcqs: Mcq[] }) {
  const [mcqs, setMcqs] = useState<Mcq[]>(initialMcqs);
  const [topic, setTopic] = useState("All");
  const [answers, setAnswers] = useState<Record<number, number>>({});

  const topics = useMemo(() => {
    const set = new Set<string>();
    mcqs.forEach((m) => set.add(m.topic));
    return ["All", ...Array.from(set).sort()];
  }, [mcqs]);

  const filtered = useMemo(
    () => (topic === "All" ? mcqs : mcqs.filter((m) => m.topic === topic)),
    [mcqs, topic]
  );

  const stats = useMemo(() => {
    const attempted = Object.keys(answers).length;
    const correct = Object.entries(answers).filter(([id, idx]) => {
      const m = mcqs.find((x) => x.id === Number(id));
      return m && m.correctIndex === idx;
    }).length;
    return { attempted, correct };
  }, [answers, mcqs]);

  const toggleBookmark = async (mcq: Mcq) => {
    const nextVal = !mcq.isBookmarked;
    setMcqs((prev) =>
      prev.map((m) => (m.id === mcq.id ? { ...m, isBookmarked: nextVal } : m))
    );
    await fetch(`/api/mcqs/${mcq.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBookmarked: nextVal }),
    });
  };

  return (
    <div className="mx-auto max-w-[1180px] px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#58C4DD]/25 bg-[#58C4DD]/10 px-3 py-1 text-xs font-medium text-[#58C4DD]">
            <HelpCircle className="h-3.5 w-3.5" />
            CS Core & OA Rapid-Fire MCQs
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-white">MCQ Arena</h1>
          <p className="mt-1 text-sm text-slate-400">
            Practice real OS, CN, OOP, and DSA theory MCQs from your placement OAs — add new ones
            anytime as you take tests.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="studio-card rounded-xl px-4 py-2 text-right">
            <div className="text-[10px] uppercase tracking-wider text-slate-400">Session Score</div>
            <div className="font-mono text-sm font-bold text-[#52D681]">
              {stats.correct} / {stats.attempted}
            </div>
          </div>
          {stats.attempted > 0 && (
            <button
              onClick={() => setAnswers({})}
              className="inline-flex items-center gap-1.5 rounded-xl border border-white/10 bg-white/5 px-3 py-2.5 text-xs font-medium text-slate-300 hover:bg-white/10"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          )}
          <Link
            href="/admin?tab=mcq"
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#F5C451]/40 bg-[#F5C451]/15 px-4 py-2.5 text-xs font-semibold text-[#F5C451] hover:bg-[#F5C451]/25"
          >
            <PlusCircle className="h-4 w-4" />
            Add MCQ
          </Link>
        </div>
      </div>

      {/* Topic Pills */}
      <div className="mb-6 flex flex-wrap gap-2">
        {topics.map((t) => (
          <button
            key={t}
            onClick={() => setTopic(t)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              topic === t
                ? "bg-[#58C4DD]/20 text-[#58C4DD] ring-1 ring-[#58C4DD]/40"
                : "bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* MCQ Cards */}
      <div className="space-y-5">
        {filtered.map((mcq, qIdx) => {
          const picked = answers[mcq.id];
          const isAnswered = picked !== undefined;
          const isRight = picked === mcq.correctIndex;

          return (
            <div key={mcq.id} className="studio-card rounded-2xl p-6">
              <div className="flex items-start justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-mono text-slate-500">#{qIdx + 1}</span>
                  <span className="rounded-md bg-[#58C4DD]/15 px-2.5 py-0.5 font-semibold text-[#58C4DD]">
                    {mcq.topic}
                  </span>
                  <span className="rounded-md bg-white/[0.06] px-2.5 py-0.5 text-slate-300">
                    {mcq.company}
                  </span>
                  <span className="font-mono text-slate-500">{mcq.dateAsked}</span>
                </div>
                <button
                  onClick={() => toggleBookmark(mcq)}
                  className={`rounded-lg border p-1.5 transition ${
                    mcq.isBookmarked
                      ? "border-[#F5C451]/40 bg-[#F5C451]/15 text-[#F5C451]"
                      : "border-white/10 text-slate-400 hover:text-white"
                  }`}
                >
                  <Bookmark className={`h-4 w-4 ${mcq.isBookmarked ? "fill-current" : ""}`} />
                </button>
              </div>

              <h2 className="mt-3 font-display text-base font-semibold leading-snug text-white sm:text-lg">
                {mcq.question}
              </h2>

              {mcq.codeSnippet && (
                <pre className="mt-3 overflow-x-auto rounded-xl border border-white/10 bg-[#060913] p-4 font-mono text-xs text-[#58C4DD]">
                  {mcq.codeSnippet}
                </pre>
              )}

              <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                {mcq.options.map((opt, idx) => {
                  const chosen = picked === idx;
                  const correct = idx === mcq.correctIndex;
                  let style =
                    "border-white/10 bg-[#060913]/80 text-slate-200 hover:border-[#58C4DD]/40 hover:bg-[#58C4DD]/5";
                  if (isAnswered) {
                    if (correct) {
                      style = "border-[#52D681]/60 bg-[#52D681]/15 text-[#52D681]";
                    } else if (chosen && !correct) {
                      style = "border-[#F06464]/60 bg-[#F06464]/15 text-[#F06464]";
                    } else {
                      style = "border-white/5 bg-[#060913]/40 text-slate-500";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={isAnswered}
                      onClick={() => setAnswers((prev) => ({ ...prev, [mcq.id]: idx }))}
                      className={`flex items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm transition ${style}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md border border-current/30 font-mono text-xs font-bold">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {isAnswered && correct && <CheckCircle2 className="h-4 w-4 shrink-0" />}
                      {isAnswered && chosen && !correct && (
                        <XCircle className="h-4 w-4 shrink-0" />
                      )}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`mt-4 rounded-xl border p-4 text-xs leading-relaxed ${
                    isRight
                      ? "border-[#52D681]/30 bg-[#52D681]/[0.06] text-slate-200"
                      : "border-[#F5C451]/30 bg-[#F5C451]/[0.06] text-slate-200"
                  }`}
                >
                  <span className="font-display font-bold text-[#F5C451]">Explanation: </span>
                  {mcq.explanation}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
