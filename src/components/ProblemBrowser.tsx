"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowRightOutlined,
  CalendarOutlined,
  CheckCircleFilled,
  CloseCircleOutlined,
  PlayCircleFilled,
  SearchOutlined,
  StarFilled,
  StarOutlined,
} from "@ant-design/icons";
import { CompanyLogo } from "./CompanyLogo";
import type { CalendarEvent, Difficulty, Question } from "@/lib/types";

interface ProblemBrowserProps {
  initialQuestions: Question[];
  nextEvent: CalendarEvent | null;
}

const DIFF_DOT: Record<Difficulty, string> = {
  Easy: "text-emerald-400",
  Medium: "text-[#F4C95D]",
  Hard: "text-rose-400",
};

export function ProblemBrowser({ initialQuestions, nextEvent }: ProblemBrowserProps) {
  const [questions, setQuestions] = useState<Question[]>(initialQuestions);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<"all" | "video" | "solved" | "saved">("all");
  const [difficulty, setDifficulty] = useState<string>("All");
  const [topic, setTopic] = useState<string>("All");
  const [company, setCompany] = useState<string>("All");

  const allTopics = useMemo(() => {
    const set = new Set<string>();
    questions.forEach((q) => q.topics.forEach((t) => set.add(t)));
    return ["All", ...Array.from(set).sort()];
  }, [questions]);

  const companyMeta = useMemo(() => {
    const map = new Map<string, { count: number; color: string }>();
    questions.forEach((q) => {
      const prev = map.get(q.company);
      map.set(q.company, { count: (prev?.count || 0) + 1, color: q.companyColor });
    });
    return Array.from(map.entries()).sort((a, b) => b[1].count - a[1].count);
  }, [questions]);

  const stats = useMemo(() => {
    const total = questions.length;
    const solved = questions.filter((q) => q.isSolved).length;
    const withVideo = questions.filter((q) => Boolean(q.videoUrl)).length;
    return { total, solved, withVideo };
  }, [questions]);

  const filtered = useMemo(() => {
    return questions.filter((q) => {
      if (view === "video" && !q.videoUrl) return false;
      if (view === "solved" && !q.isSolved) return false;
      if (view === "saved" && !q.isBookmarked) return false;
      if (difficulty !== "All" && q.difficulty !== difficulty) return false;
      if (topic !== "All" && !q.topics.includes(topic)) return false;
      if (company !== "All" && q.company !== company) return false;
      if (search.trim()) {
        const s = search.toLowerCase();
        const hit =
          q.title.toLowerCase().includes(s) ||
          q.company.toLowerCase().includes(s) ||
          q.topics.some((t) => t.toLowerCase().includes(s));
        if (!hit) return false;
      }
      return true;
    });
  }, [questions, view, difficulty, topic, company, search]);

  const toggleBookmark = async (e: React.MouseEvent, q: Question) => {
    e.preventDefault();
    e.stopPropagation();
    const nextVal = !q.isBookmarked;
    setQuestions((prev) =>
      prev.map((item) => (item.id === q.id ? { ...item, isBookmarked: nextVal } : item))
    );
    await fetch(`/api/questions/${q.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBookmarked: nextVal }),
    });
  };

  const featuredVideo = questions.find((q) => Boolean(q.videoUrl));
  const hasFilters =
    Boolean(search) || view !== "all" || difficulty !== "All" || topic !== "All" || company !== "All";

  return (
    <div className="mx-auto max-w-[1380px] px-4 pt-8 pb-16 sm:px-6">
      {/* Editorial Minimalist Header (No boxy cards-in-cards) */}
      <section className="mb-8 flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            Placement OA Archive,{" "}
            <span className="font-serif-accent text-4xl font-normal italic text-[#F4C95D] sm:text-5xl">
              visually explained.
            </span>
          </h1>
          <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-400">
            <span>
              <strong className="font-mono text-white">{stats.total}</strong> questions across{" "}
              <strong className="font-mono text-white">{companyMeta.length}</strong> companies
            </span>
            <span className="text-slate-700">/</span>
            <span>
              <strong className="font-mono text-emerald-400">{stats.solved}</strong> solved
            </span>
            <span className="text-slate-700">/</span>
            <span>
              <strong className="font-mono text-[#F4C95D]">{stats.withVideo}</strong> Manim
              walkthrough
            </span>
          </div>
        </div>

        {/* Floating Quick Pills */}
        <div className="flex flex-wrap items-center gap-2.5">
          {featuredVideo && (
            <Link
              href={`/problems/${featuredVideo.slug}?tab=video`}
              className="glass-pill group inline-flex items-center gap-2.5 rounded-full px-4 py-2 text-xs font-medium text-slate-100 transition hover:border-[#F4C95D]/40 hover:text-white"
            >
              <PlayCircleFilled className="text-sm text-[#F4C95D]" />
              <span>Watch Kruskal&apos;s MST (Manim)</span>
              <ArrowRightOutlined className="text-[10px] text-slate-400 transition-transform group-hover:translate-x-0.5" />
            </Link>
          )}
          {nextEvent && (
            <Link
              href="/calendar"
              className="glass-pill inline-flex items-center gap-2 rounded-full px-4 py-2 text-xs text-slate-300 transition hover:border-[#67D4F1]/40 hover:text-white"
            >
              <CalendarOutlined className="text-[#67D4F1]" />
              <span>
                Next: <strong className="text-white">{nextEvent.company}</strong> ·{" "}
                <span className="font-mono text-[11px] text-slate-400">{nextEvent.eventDate}</span>
              </span>
            </Link>
          )}
        </div>
      </section>

      {/* Company Logo Ribbon (Top Companies) */}
      <section className="mb-5">
        <div className="no-scrollbar flex items-center gap-2 overflow-x-auto pb-1">
          <button
            onClick={() => setCompany("All")}
            className={`shrink-0 rounded-xl px-3.5 py-2 text-xs font-medium transition-all ${
              company === "All"
                ? "bg-white/14 text-white ring-1 ring-white/20"
                : "bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200"
            }`}
          >
            All ({stats.total})
          </button>
          {companyMeta.slice(0, 16).map(([name, info]) => {
            const active = company === name;
            return (
              <button
                key={name}
                onClick={() => setCompany(active ? "All" : name)}
                className={`flex shrink-0 items-center gap-2 rounded-xl px-3 py-1.5 text-xs font-medium transition-all ${
                  active
                    ? "bg-[#67D4F1]/18 text-white ring-1 ring-[#67D4F1]/45"
                    : "bg-white/[0.03] text-slate-300 hover:bg-white/[0.07] hover:text-white"
                }`}
              >
                <CompanyLogo company={name} color={info.color} size="sm" />
                <span>{name}</span>
                <span className="font-mono text-[10px] text-slate-500">{info.count}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Unified Liquid Glass Sheet (Controls + Rows in one fluid surface) */}
      <section className="glass-panel overflow-hidden rounded-3xl">
        {/* Filter Toolbar */}
        <div className="flex flex-col gap-3 border-b border-white/[0.07] p-4 sm:px-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: "all", label: "All" },
                { id: "video", label: "Manim Videos" },
                { id: "solved", label: "Solved" },
                { id: "saved", label: "Saved" },
              ] as const
            ).map((t) => (
              <button
                key={t.id}
                onClick={() => setView(t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                  view === t.id
                    ? "bg-white/12 text-white"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-200"
                }`}
              >
                {t.label}
              </button>
            ))}

            <span className="mx-1 hidden h-4 w-px bg-white/10 sm:inline-block" />

            {(["All", "Easy", "Medium", "Hard"] as const).map((d) => (
              <button
                key={d}
                onClick={() => setDifficulty(d)}
                className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                  difficulty === d
                    ? "bg-[#67D4F1]/15 text-[#67D4F1]"
                    : "text-slate-400 hover:text-white"
                }`}
              >
                {d}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative min-w-[220px] flex-1 sm:flex-initial">
              <SearchOutlined className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-xs text-slate-500" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search problem, company, topic..."
                className="w-full rounded-xl border border-white/10 bg-black/30 py-2 pl-9 pr-3 text-xs text-white placeholder-slate-500 outline-none transition focus:border-[#67D4F1]/50"
              />
            </div>

            <select
              value={company}
              onChange={(e) => setCompany(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-slate-200 outline-none focus:border-[#67D4F1]/50"
            >
              <option value="All" className="bg-[#0B1120]">
                All {companyMeta.length} Companies
              </option>
              {companyMeta
                .slice()
                .sort((a, b) => a[0].localeCompare(b[0]))
                .map(([name, info]) => (
                  <option key={name} value={name} className="bg-[#0B1120]">
                    {name} ({info.count})
                  </option>
                ))}
            </select>

            <select
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2 text-xs text-slate-200 outline-none focus:border-[#67D4F1]/50"
            >
              {allTopics.map((t) => (
                <option key={t} value={t} className="bg-[#0B1120]">
                  {t === "All" ? "All Topics" : t}
                </option>
              ))}
            </select>

            {hasFilters && (
              <button
                onClick={() => {
                  setSearch("");
                  setView("all");
                  setDifficulty("All");
                  setTopic("All");
                  setCompany("All");
                }}
                className="inline-flex items-center gap-1 rounded-xl px-2.5 py-2 text-xs text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                <CloseCircleOutlined />
                Reset
              </button>
            )}
          </div>
        </div>

        {/* Column Header */}
        <div className="hidden grid-cols-12 items-center border-b border-white/[0.06] bg-white/[0.015] px-6 py-2.5 text-[11px] font-medium uppercase tracking-wider text-slate-500 md:grid">
          <div className="col-span-6">Problem</div>
          <div className="col-span-3">Topics</div>
          <div className="col-span-1 text-right">Difficulty</div>
          <div className="col-span-2 text-right">Action</div>
        </div>

        {/* Seamless Fluid Rows */}
        <div className="divide-y divide-white/[0.055]">
          {filtered.length === 0 ? (
            <div className="px-6 py-16 text-center text-sm text-slate-400">
              No questions match your current filters.
            </div>
          ) : (
            filtered.map((q) => (
              <Link
                key={q.id}
                href={`/problems/${q.slug}`}
                className="group grid grid-cols-1 items-center gap-3 px-4 py-3.5 transition-colors duration-150 hover:bg-white/[0.035] sm:px-6 md:grid-cols-12"
              >
                {/* Company Logo + Title */}
                <div className="flex min-w-0 items-center gap-3.5 md:col-span-6">
                  <CompanyLogo company={q.company} color={q.companyColor} size="md" />
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      {q.isSolved && (
                        <CheckCircleFilled className="shrink-0 text-xs text-emerald-400" />
                      )}
                      <span className="truncate text-sm font-medium text-slate-100 transition group-hover:text-[#67D4F1]">
                        {q.title}
                      </span>
                      {q.videoUrl && (
                        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-[#F4C95D]/15 px-2 py-0.5 text-[10px] font-semibold text-[#F4C95D]">
                          <PlayCircleFilled className="text-[10px]" />
                          Manim
                        </span>
                      )}
                    </div>
                    <div className="mt-0.5 flex items-center gap-2 text-xs text-slate-500">
                      <span className="text-slate-400">{q.company}</span>
                      <span>·</span>
                      <span className="font-mono text-[11px]">{q.dateAsked}</span>
                    </div>
                  </div>
                </div>

                {/* Topics */}
                <div className="flex flex-wrap items-center gap-1.5 md:col-span-3">
                  {q.topics.slice(0, 3).map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-white/[0.04] px-2 py-0.5 text-[11px] text-slate-400"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                {/* Difficulty */}
                <div className="flex items-center justify-between md:col-span-1 md:justify-end">
                  <span className={`text-xs font-medium ${DIFF_DOT[q.difficulty]}`}>
                    {q.difficulty}
                  </span>
                </div>

                {/* Bookmark + Open */}
                <div className="flex items-center justify-end gap-2 md:col-span-2">
                  <button
                    onClick={(e) => toggleBookmark(e, q)}
                    title={q.isBookmarked ? "Remove bookmark" : "Save"}
                    className={`flex h-8 w-8 items-center justify-center rounded-lg transition ${
                      q.isBookmarked
                        ? "text-[#F4C95D]"
                        : "text-slate-500 hover:bg-white/[0.06] hover:text-slate-200"
                    }`}
                  >
                    {q.isBookmarked ? <StarFilled /> : <StarOutlined />}
                  </button>
                  <span className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-slate-400 transition group-hover:bg-white/[0.08] group-hover:text-white">
                    Solve
                    <ArrowRightOutlined className="text-[10px] transition-transform group-hover:translate-x-0.5" />
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>

        {/* Footer Count */}
        <div className="flex items-center justify-between border-t border-white/[0.06] bg-white/[0.015] px-6 py-3 font-mono text-[11px] text-slate-500">
          <span>
            Showing {filtered.length} of {questions.length} problems
          </span>
          <span>AxiomOA Studio</span>
        </div>
      </section>
    </div>
  );
}
