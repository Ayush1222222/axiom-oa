"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircleIcon,
  MagnifyingGlassIcon,
  PlayCircleIcon,
  StarIcon,
} from "@phosphor-icons/react";
import { CompanyLogo } from "./CompanyLogo";
import type { CalendarEvent, Difficulty, QuestionSummary } from "@/lib/types";

interface ProblemBrowserProps {
  initialQuestions: QuestionSummary[];
  nextEvent: CalendarEvent | null;
}

const DIFF_COLOR: Record<Difficulty, string> = {
  Easy: "text-emerald-400",
  Medium: "text-gold",
  Hard: "text-rose-400",
};

const VIEWS = [
  { id: "all", label: "All" },
  { id: "video", label: "With video" },
  { id: "saved", label: "Saved" },
  { id: "solved", label: "Solved" },
] as const;

/** How many companies show before "Show all". */
const TOP_COMPANIES = 11;
const PHONE_COMPANIES = 5;

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** "2026-12-22" as "22 Dec 2026", the same on the server and in every time zone. */
function formatDate(iso: string): string {
  const [y, m, d] = iso.split("-").map(Number);
  return y && MONTHS[m - 1] && d ? `${d} ${MONTHS[m - 1]} ${y}` : iso;
}

export function ProblemBrowser({ initialQuestions, nextEvent }: ProblemBrowserProps) {
  const [questions, setQuestions] = useState(initialQuestions);
  const [search, setSearch] = useState("");
  const [view, setView] = useState<(typeof VIEWS)[number]["id"]>("all");
  const [difficulty, setDifficulty] = useState("All");
  const [topic, setTopic] = useState("All");
  const [company, setCompany] = useState("All");
  const [allCompanies, setAllCompanies] = useState(false);

  const topics = useMemo(
    () => Array.from(new Set(questions.flatMap((q) => q.topics))).sort(),
    [questions]
  );

  const companies = useMemo(() => {
    const map = new Map<string, { count: number; color: string }>();
    questions.forEach((q) => {
      const prev = map.get(q.company);
      map.set(q.company, { count: (prev?.count || 0) + 1, color: q.companyColor });
    });
    return Array.from(map.entries()).sort(
      (a, b) => b[1].count - a[1].count || a[0].localeCompare(b[0])
    );
  }, [questions]);

  const shownCompanies = allCompanies
    ? companies
    : companies.filter(([name], i) => i < TOP_COMPANIES || name === company);

  const videos = questions.filter((q) => q.hasVideo);

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    return questions.filter((q) => {
      if (view === "video" && !q.hasVideo) return false;
      if (view === "solved" && !q.isSolved) return false;
      if (view === "saved" && !q.isBookmarked) return false;
      if (difficulty !== "All" && q.difficulty !== difficulty) return false;
      if (topic !== "All" && !q.topics.includes(topic)) return false;
      if (company !== "All" && q.company !== company) return false;
      if (!s) return true;
      return (
        q.title.toLowerCase().includes(s) ||
        q.company.toLowerCase().includes(s) ||
        q.topics.some((t) => t.toLowerCase().includes(s))
      );
    });
  }, [questions, view, difficulty, topic, company, search]);

  const hasFilters =
    Boolean(search) || view !== "all" || difficulty !== "All" || topic !== "All" || company !== "All";

  const clearFilters = () => {
    setSearch("");
    setView("all");
    setDifficulty("All");
    setTopic("All");
    setCompany("All");
  };

  const setBookmark = (id: number, isBookmarked: boolean) =>
    setQuestions((prev) => prev.map((q) => (q.id === id ? { ...q, isBookmarked } : q)));

  const toggleBookmark = async (q: QuestionSummary) => {
    const nextVal = !q.isBookmarked;
    setBookmark(q.id, nextVal);
    const res = await fetch(`/api/questions/${q.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBookmarked: nextVal }),
    }).catch(() => null);
    if (!res?.ok) setBookmark(q.id, !nextVal);
  };

  const chip = (active: boolean) =>
    `flex min-h-10 shrink-0 items-center gap-2 rounded-xl border py-1.5 pr-3 text-sm transition ${
      active
        ? "border-ice/70 bg-ice/25 text-white"
        : "border-white/15 bg-slate-950/40 text-slate-100 shadow-[inset_0_1px_0_rgba(255,255,255,0.12)] hover:border-white/35 hover:text-white"
    }`;

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-6 pt-6 sm:px-6 sm:pt-10">
      <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[40px]">
        Which company are you preparing for?
      </h1>
      <p className="mt-2 text-sm leading-6 text-slate-200">
        {questions.length} online assessment questions from {companies.length} companies
        {videos.length > 0 && `, ${videos.length} of them solved on video`}.
        {nextEvent && (
          <>
            {" "}
            <Link href="/calendar" className="text-ice hover:underline">
              Next on the calendar: {nextEvent.company}, {formatDate(nextEvent.eventDate)}
            </Link>
          </>
        )}
      </p>

      <div role="group" aria-label="Company" className="mt-5 flex flex-wrap gap-2">
        <button
          onClick={() => setCompany("All")}
          aria-pressed={company === "All"}
          className={`${chip(company === "All")} pl-3`}
        >
          All companies
        </button>
        {shownCompanies.map(([name, info], i) => (
          <button
            key={name}
            onClick={() => setCompany(company === name ? "All" : name)}
            aria-pressed={company === name}
            // A phone gets fewer, so the questions aren't a screen and a half down.
            className={`${chip(company === name)} pl-1.5 ${
              !allCompanies && i >= PHONE_COMPANIES && company !== name ? "max-sm:hidden" : ""
            }`}
          >
            <CompanyLogo company={name} color={info.color} size="sm" />
            {name}
            <span className="font-mono text-xs text-slate-400">{info.count}</span>
          </button>
        ))}
        {companies.length > TOP_COMPANIES && (
          <button
            onClick={() => setAllCompanies((v) => !v)}
            aria-expanded={allCompanies}
            className="rounded-xl px-3 py-2 text-sm font-medium text-ice hover:underline"
          >
            {allCompanies ? "Show fewer" : `Show all ${companies.length}`}
          </button>
        )}
      </div>

      {videos.length > 0 && !hasFilters && (
        <section className="mt-9">
          <h2 className="text-lg font-semibold text-white">Watch one being solved</h2>
          <div className="no-scrollbar mt-2 flex snap-x gap-3 overflow-x-auto p-1">
            {videos.map((q) => (
              <Link
                key={q.id}
                href={`/problems/${q.slug}?tab=video`}
                className="studio-card group flex w-[232px] shrink-0 snap-start flex-col rounded-2xl p-4"
              >
                <span className="flex items-center gap-2 text-xs text-slate-300">
                  <CompanyLogo company={q.company} color={q.companyColor} size="sm" />
                  {q.company}
                </span>
                <span className="mt-3 line-clamp-2 min-h-10 text-sm font-medium leading-5 text-white">
                  {q.title}
                </span>
                <span className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-gold">
                  <PlayCircleIcon size={18} weight="fill" />
                  Watch
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <section className="glass-panel mt-8 overflow-hidden rounded-3xl">
        <div className="space-y-3 border-b border-white/10 p-4 sm:px-6">
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <MagnifyingGlassIcon size={16} className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                aria-label="Search questions"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by question, company or topic"
                className="w-full rounded-xl border border-white/10 bg-black/30 py-2.5 pl-10 pr-3 text-base text-white placeholder:text-slate-500 sm:text-sm"
              />
            </div>
            <select
              aria-label="Topic"
              value={topic}
              onChange={(e) => setTopic(e.target.value)}
              className="rounded-xl border border-white/10 bg-black/30 px-3 py-2.5 text-sm text-slate-200"
            >
              <option value="All" className="bg-[#0B1120]">
                All topics
              </option>
              {topics.map((t) => (
                <option key={t} value={t} className="bg-[#0B1120]">
                  {t}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-x-5 gap-y-2">
            <div role="group" aria-label="Show" className="flex flex-wrap gap-1">
              {VIEWS.map((v) => (
                <button
                  key={v.id}
                  onClick={() => setView(v.id)}
                  aria-pressed={view === v.id}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition ${
                    view === v.id ? "bg-white/15 text-white" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {v.label}
                </button>
              ))}
            </div>
            <div role="group" aria-label="Difficulty" className="flex flex-wrap gap-1">
              {["All", "Easy", "Medium", "Hard"].map((d) => (
                <button
                  key={d}
                  onClick={() => setDifficulty(d)}
                  aria-pressed={difficulty === d}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-medium transition ${
                    difficulty === d ? "bg-ice/15 text-ice" : "text-slate-400 hover:text-white"
                  }`}
                >
                  {d === "All" ? "Any level" : d}
                </button>
              ))}
            </div>
            {hasFilters && (
              <button onClick={clearFilters} className="text-xs font-medium text-ice hover:underline">
                Clear filters
              </button>
            )}
          </div>
        </div>

        <ul className="divide-y divide-white/[0.06]">
          {filtered.map((q) => (
            <li
              key={q.id}
              className="group relative flex items-center gap-3 px-4 py-3.5 transition-colors hover:bg-white/[0.04] sm:px-6"
            >
              <CompanyLogo company={q.company} color={q.companyColor} size="md" />
              <div className="min-w-0 flex-1">
                {/* The link stretches over the whole row; the save button sits above it. */}
                <Link
                  href={`/problems/${q.slug}`}
                  className="text-sm font-medium leading-5 text-slate-100 after:absolute after:inset-0 group-hover:text-ice"
                >
                  {q.title}
                </Link>
                <div className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs leading-5 text-slate-500">
                  <span className="text-slate-400">{q.company}</span>
                  <span className={`md:hidden ${DIFF_COLOR[q.difficulty]}`}>{q.difficulty}</span>
                  <span>{formatDate(q.dateAsked)}</span>
                  <span className="hidden sm:inline">{q.topics.slice(0, 3).join(", ")}</span>
                  {q.isSolved && (
                    <span className="inline-flex items-center gap-1 text-emerald-400">
                      <CheckCircleIcon weight="fill" />
                      Solved
                    </span>
                  )}
                </div>
              </div>
              {q.hasVideo && (
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-gold/15 px-2 py-1 text-xs font-semibold text-gold">
                  <PlayCircleIcon size={14} weight="fill" />
                  <span className="sr-only sm:not-sr-only">Video</span>
                </span>
              )}
              <span
                className={`hidden w-16 shrink-0 text-right text-xs font-medium md:block ${DIFF_COLOR[q.difficulty]}`}
              >
                {q.difficulty}
              </span>
              <button
                onClick={() => toggleBookmark(q)}
                aria-pressed={q.isBookmarked}
                aria-label={q.isBookmarked ? `Remove ${q.title} from saved` : `Save ${q.title}`}
                className={`relative z-10 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition hover:bg-white/10 ${
                  q.isBookmarked ? "text-gold" : "text-slate-500 hover:text-slate-200"
                }`}
              >
                <StarIcon size={16} weight={q.isBookmarked ? "fill" : "regular"} />
              </button>
            </li>
          ))}
        </ul>

        {filtered.length === 0 && (
          <div className="px-6 py-14 text-center text-sm text-slate-400">
            No questions match these filters.{" "}
            <button onClick={clearFilters} className="font-medium text-ice hover:underline">
              Show all {questions.length}
            </button>
          </div>
        )}

        <p className="border-t border-white/[0.06] px-6 py-3 text-xs text-slate-500">
          {filtered.length} of {questions.length} questions
        </p>
      </section>
    </div>
  );
}
