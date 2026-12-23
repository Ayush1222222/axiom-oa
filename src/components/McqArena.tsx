"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircleFilled,
  CloseCircleFilled,
  PlusOutlined,
  ReloadOutlined,
  StarFilled,
  StarOutlined,
} from "@ant-design/icons";
import { CompanyLogo } from "./CompanyLogo";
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
    <div className="fluid-enter protected-surface mx-auto max-w-[1100px] px-4 pt-8 pb-16 sm:px-6">
      {/* Clean Editorial Header */}
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            MCQ Arena,{" "}
            <span className="font-serif-accent text-4xl font-normal italic text-[#67D4F1] sm:text-5xl">
              rapid fire.
            </span>
          </h1>
          <div className="mt-2.5 flex items-center gap-4 text-xs text-slate-400">
            <span>
              <strong className="font-mono text-white">{mcqs.length}</strong> OA questions
            </span>
            <span className="text-slate-700">/</span>
            <span>
              Score:{" "}
              <strong className="font-mono text-emerald-400">
                {stats.correct}/{stats.attempted}
              </strong>
            </span>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          {stats.attempted > 0 && (
            <button
              onClick={() => setAnswers({})}
              className="glass-pill inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-medium text-slate-300 transition hover:text-white"
            >
              <ReloadOutlined />
              Reset
            </button>
          )}
          <Link
            href="/admin?tab=mcq"
            className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/16"
          >
            <PlusOutlined />
            Add MCQ
          </Link>
        </div>
      </div>

      {/* Topic Filter Strip */}
      <div className="mb-6 flex flex-wrap gap-1.5">
        {topics.map((t) => (
          <button
            key={t}
            onClick={() => setTopic(t)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              topic === t
                ? "bg-white/14 text-white ring-1 ring-white/20"
                : "bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200"
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {/* Unified Glass Sheet */}
      <div className="glass-panel divide-y divide-white/[0.06] overflow-hidden rounded-3xl">
        {filtered.map((mcq, qIdx) => {
          const picked = answers[mcq.id];
          const isAnswered = picked !== undefined;
          const isRight = picked === mcq.correctIndex;

          return (
            <div key={mcq.id} className="p-6 sm:p-7">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-2.5 text-xs">
                  <CompanyLogo company={mcq.company} color="#67D4F1" size="sm" />
                  <span className="font-medium text-slate-200">{mcq.company}</span>
                  <span className="text-slate-700">·</span>
                  <span className="text-[#67D4F1]">{mcq.topic}</span>
                  <span className="text-slate-700">·</span>
                  <span className="font-mono text-[11px] text-slate-500">#{qIdx + 1}</span>
                </div>
                <button
                  onClick={() => toggleBookmark(mcq)}
                  className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                    mcq.isBookmarked
                      ? "text-[#F4C95D]"
                      : "text-slate-500 hover:bg-white/[0.06] hover:text-slate-200"
                  }`}
                >
                  {mcq.isBookmarked ? <StarFilled /> : <StarOutlined />}
                </button>
              </div>

              <h2 className="mt-4 font-display text-base font-medium leading-relaxed text-white sm:text-[17px]">
                {mcq.question}
              </h2>

              {mcq.codeSnippet && (
                <pre className="mt-3.5 overflow-x-auto rounded-2xl border border-white/10 bg-black/40 p-4 font-mono text-xs text-[#67D4F1]">
                  {mcq.codeSnippet}
                </pre>
              )}

              <div className="mt-5 grid gap-2.5 sm:grid-cols-2">
                {mcq.options.map((opt, idx) => {
                  const chosen = picked === idx;
                  const correct = idx === mcq.correctIndex;
                  let style =
                    "border-white/10 bg-white/[0.025] text-slate-200 hover:border-white/20 hover:bg-white/[0.06]";
                  if (isAnswered) {
                    if (correct) {
                      style = "border-emerald-400/50 bg-emerald-400/12 text-emerald-300";
                    } else if (chosen && !correct) {
                      style = "border-rose-400/50 bg-rose-400/12 text-rose-300";
                    } else {
                      style = "border-white/5 bg-transparent text-slate-500";
                    }
                  }

                  return (
                    <button
                      key={idx}
                      disabled={isAnswered}
                      onClick={() => setAnswers((prev) => ({ ...prev, [mcq.id]: idx }))}
                      className={`flex items-center gap-3 rounded-2xl border px-4 py-3 text-left text-sm transition ${style}`}
                    >
                      <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-current/25 font-mono text-xs font-semibold">
                        {String.fromCharCode(65 + idx)}
                      </span>
                      <span className="flex-1">{opt}</span>
                      {isAnswered && correct && <CheckCircleFilled className="shrink-0" />}
                      {isAnswered && chosen && !correct && <CloseCircleFilled className="shrink-0" />}
                    </button>
                  );
                })}
              </div>

              {isAnswered && (
                <div
                  className={`mt-4 rounded-2xl border px-4 py-3 text-xs leading-relaxed ${
                    isRight
                      ? "border-emerald-400/25 bg-emerald-400/[0.06] text-slate-200"
                      : "border-[#F4C95D]/25 bg-[#F4C95D]/[0.06] text-slate-200"
                  }`}
                >
                  <strong className="text-[#F4C95D]">Explanation: </strong>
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
