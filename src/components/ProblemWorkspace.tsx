"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowCounterClockwiseIcon,
  ArrowLeftIcon,
  BookmarkSimpleIcon,
  CheckCircleIcon,
  CircleNotchIcon,
  CodeIcon,
  PaperPlaneTiltIcon,
  PlayIcon,
  XCircleIcon,
} from "@phosphor-icons/react";
import { ManimPlayer } from "./ManimPlayer";
import { MarkdownView } from "./MarkdownView";
import { CompanyLogo } from "./CompanyLogo";
import type { ExecutionResponse, Language, Question, Submission } from "@/lib/types";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center font-mono text-xs text-slate-400">
      Loading the editor…
    </div>
  ),
});

type Tab = "problem" | "video" | "solution" | "code" | "runs";

interface ProblemWorkspaceProps {
  initialQuestion: Question;
  initialSubmissions: Submission[];
  initialTab?: "problem" | "video";
  runnerEnabled: boolean;
}

const LANG_META: Record<Language, { label: string; monaco: string }> = {
  cpp: { label: "C++ 17", monaco: "cpp" },
  python: { label: "Python 3", monaco: "python" },
  java: { label: "Java 15", monaco: "java" },
  javascript: { label: "JavaScript (Node)", monaco: "javascript" },
};
const LANGUAGES = Object.keys(LANG_META) as Language[];

const DIFF_COLOR = {
  Easy: "text-emerald-400",
  Medium: "text-gold",
  Hard: "text-rose-400",
} as const;

export function ProblemWorkspace({
  initialQuestion,
  initialSubmissions,
  initialTab = "problem",
  runnerEnabled,
}: ProblemWorkspaceProps) {
  const [question, setQuestion] = useState<Question>(initialQuestion);
  const [submissions, setSubmissions] = useState<Submission[]>(initialSubmissions);
  const hasVideo = Boolean(question.videoUrl);
  const hasTests = question.testCases.length > 0;

  const [tab, setTab] = useState<Tab>(initialTab === "video" && hasVideo ? "video" : "problem");
  const [language, setLanguage] = useState<Language>("javascript");
  const [codeByLang, setCodeByLang] = useState<Record<Language, string>>({
    javascript: question.starterCode.javascript || "",
    python: question.starterCode.python || "",
    cpp: question.starterCode.cpp || "",
    java: question.starterCode.java || "",
  });

  const [consoleTab, setConsoleTab] = useState<"cases" | "custom" | "result">(
    hasTests ? "cases" : "custom"
  );
  const [customInput, setCustomInput] = useState(question.examples[0]?.input || "");
  const [running, setRunning] = useState(false);
  const [execResult, setExecResult] = useState<ExecutionResponse | null>(null);

  // Questions added without a solution carry filler notes and the blank template as their "code".
  const notes = question.solutionNotes.startsWith("Upload or attach") ? "" : question.solutionNotes;
  const solutionLanguages = LANGUAGES.filter((l) => {
    const code = question.solutionCode[l]?.trim();
    return Boolean(code) && code !== question.starterCode[l]?.trim();
  });
  const solutionLanguage = solutionLanguages.includes(language) ? language : solutionLanguages[0];
  const hasSolution = Boolean(notes) || solutionLanguages.length > 0;

  const tabs: { id: Tab; label: string }[] = [
    { id: "problem", label: "Problem" },
    ...(hasVideo ? [{ id: "video" as const, label: "Video" }] : []),
    ...(hasSolution ? [{ id: "solution" as const, label: "Solution" }] : []),
    { id: "code", label: "Code" },
    ...(submissions.length > 0 ? [{ id: "runs" as const, label: `Runs (${submissions.length})` }] : []),
  ];

  const handleCodeChange = (val: string | undefined) => {
    setCodeByLang((prev) => ({ ...prev, [language]: val ?? "" }));
  };

  const resetCode = () => {
    setCodeByLang((prev) => ({ ...prev, [language]: question.starterCode[language] || "" }));
  };

  const loadSolution = () => {
    if (!solutionLanguage) return;
    setLanguage(solutionLanguage);
    setCodeByLang((prev) => ({ ...prev, [solutionLanguage]: question.solutionCode[solutionLanguage] }));
    setTab("code");
  };

  const toggleBookmark = async () => {
    const nextVal = !question.isBookmarked;
    setQuestion((q) => ({ ...q, isBookmarked: nextVal }));
    const res = await fetch(`/api/questions/${question.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBookmarked: nextVal }),
    }).catch(() => null);
    if (!res?.ok) setQuestion((q) => ({ ...q, isBookmarked: !nextVal }));
  };

  const runCode = async (mode: "run" | "submit" | "custom") => {
    setRunning(true);
    setConsoleTab("result");
    try {
      const res = await fetch("/api/execute", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          questionId: question.id,
          language,
          code: codeByLang[language],
          mode,
          customInput: mode === "custom" ? customInput : undefined,
        }),
      });
      const data = (await res.json()) as ExecutionResponse;
      setExecResult(data);

      if (mode === "submit") {
        if (data.status === "Accepted") {
          setQuestion((q) => ({ ...q, isSolved: true }));
        }
        const subRes = await fetch(`/api/questions/${question.slug}`);
        if (subRes.ok) {
          const refreshed = await subRes.json();
          setSubmissions(refreshed.submissions || []);
        }
      }
    } catch (err) {
      setExecResult({
        engine: "local-js",
        status: "Runtime Error",
        passedCount: 0,
        totalCount: 0,
        runtimeMs: 0,
        results: [],
        error: err instanceof Error ? err.message : "Network error",
      });
    } finally {
      setRunning(false);
    }
  };

  const statement = (
    <>
      <MarkdownView content={question.description} />

      {question.examples.length > 0 && (
        <div className="mt-6 space-y-3">
          <h2 className="text-base font-semibold text-white">Examples</h2>
          {question.examples.map((ex, i) => (
            <div key={i} className="rounded-xl border border-white/10 bg-black/30 p-3.5">
              <div className="grid gap-3 font-mono text-xs sm:grid-cols-2">
                <div className="min-w-0">
                  <div className="font-sans text-xs text-slate-500">Input</div>
                  <pre className="mt-1 overflow-x-auto text-slate-200">{ex.input}</pre>
                </div>
                <div className="min-w-0">
                  <div className="font-sans text-xs text-slate-500">Output</div>
                  <pre className="mt-1 overflow-x-auto text-emerald-300">{ex.output}</pre>
                </div>
              </div>
              {ex.explanation && (
                <p className="mt-2.5 text-sm leading-6 text-slate-400">{ex.explanation}</p>
              )}
            </div>
          ))}
        </div>
      )}
    </>
  );

  const constraints = question.constraints.length > 0 && (
    <div>
      <h2 className="text-sm font-semibold text-white">Constraints</h2>
      <ul className="mt-2 space-y-1.5 font-mono text-xs leading-5 text-slate-300">
        {question.constraints.map((c, i) => (
          <li key={i} className="break-words">
            {c}
          </li>
        ))}
      </ul>
    </div>
  );

  return (
    <div className="mx-auto max-w-[1180px] px-4 pb-8 sm:px-6">
      {/* Question heading */}
      <div className="flex items-start gap-3 pt-3">
        <Link
          href="/"
          aria-label="All questions"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 text-slate-300 transition hover:bg-white/10 hover:text-white"
        >
          <ArrowLeftIcon className="h-4 w-4" />
        </Link>
        <CompanyLogo company={question.company} color={question.companyColor} size="md" />
        <div className="min-w-0 flex-1">
          <h1 className="text-lg font-bold leading-snug tracking-tight text-white sm:text-2xl">
            {question.title}
          </h1>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-3 text-xs leading-5 text-slate-300">
            <span className="text-slate-200">{question.company}</span>
            <span className={DIFF_COLOR[question.difficulty]}>{question.difficulty}</span>
            <span>{question.topics.join(", ")}</span>
            {question.isSolved && (
              <span className="inline-flex items-center gap-1 text-emerald-400">
                <CheckCircleIcon weight="fill" className="h-3 w-3" />
                Solved
              </span>
            )}
          </p>
        </div>
        <button
          onClick={toggleBookmark}
          aria-pressed={question.isBookmarked}
          aria-label={question.isBookmarked ? "Remove from saved" : "Save question"}
          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition ${
            question.isBookmarked
              ? "border-gold/40 bg-gold/15 text-gold"
              : "border-white/20 text-slate-200 hover:text-white"
          }`}
        >
          <BookmarkSimpleIcon weight={question.isBookmarked ? "fill" : "regular"} className="h-4 w-4" />
        </button>
      </div>

      {/* Tabs */}
      <div role="tablist" className="no-scrollbar mt-4 flex gap-1 overflow-x-auto border-b border-white/10">
        {tabs.map((t) => (
          <button
            key={t.id}
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={`-mb-px shrink-0 border-b-2 px-3.5 py-2.5 text-sm font-medium transition focus-visible:-outline-offset-2 ${
              tab === t.id
                ? "border-ice text-white"
                : "border-transparent text-slate-300 hover:text-white"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      <div className="mt-4">
        {tab === "problem" && (
          <div className="protected-surface grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_280px]">
            <article className="glass-panel min-w-0 rounded-3xl p-5 sm:p-8">
              <div className="max-w-[72ch]">{statement}</div>
            </article>

            <aside className="space-y-5 lg:sticky lg:top-24">
              <div className="space-y-2">
                {hasVideo && (
                  <button
                    onClick={() => setTab("video")}
                    className="flex w-full items-center justify-center gap-2 rounded-xl bg-gold px-4 py-3 text-sm font-semibold text-ink transition hover:brightness-110"
                  >
                    <PlayIcon weight="fill" className="h-4 w-4" />
                    Watch it solved
                  </button>
                )}
                <button
                  onClick={() => setTab("code")}
                  className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/15 px-4 py-3 text-sm font-semibold text-slate-100 transition hover:bg-white/10"
                >
                  <CodeIcon weight="duotone" className="h-4 w-4" />
                  Write your code
                </button>
              </div>
              {constraints}
            </aside>
          </div>
        )}

        {tab === "video" && (
          <div className="protected-surface">
            <ManimPlayer
              videoType={question.videoType}
              videoUrl={question.videoUrl}
              chapters={question.videoChapters}
              title={question.title}
            />
          </div>
        )}

        {tab === "solution" && (
          <div className="protected-surface grid items-start gap-5 lg:grid-cols-2">
            <section className="glass-panel min-w-0 rounded-3xl p-5 sm:p-6">
              <h2 className="mb-3 text-base font-semibold text-white">How to think about it</h2>
              <MarkdownView content={notes || "No notes for this question yet."} />
            </section>

            <section className="glass-panel min-w-0 overflow-hidden rounded-3xl">
              {solutionLanguage ? (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-3">
                    <div className="flex flex-wrap gap-1">
                      {solutionLanguages.map((l) => (
                        <button
                          key={l}
                          onClick={() => setLanguage(l)}
                          aria-pressed={l === solutionLanguage}
                          className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                            l === solutionLanguage
                              ? "bg-ice/15 text-ice"
                              : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {LANG_META[l].label}
                        </button>
                      ))}
                    </div>
                    <button
                      onClick={loadSolution}
                      className="rounded-lg border border-white/15 px-2.5 py-1.5 text-xs font-semibold text-slate-200 transition hover:bg-white/10"
                    >
                      Open in editor
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                    {question.solutionCode[solutionLanguage]}
                  </pre>
                </>
              ) : (
                <p className="p-5 text-sm text-slate-400">No solution code for this question yet.</p>
              )}
            </section>
          </div>
        )}

        {tab === "code" && (
          <div className="grid gap-4 lg:h-[max(560px,calc(100vh_-_240px))] lg:grid-cols-12">
            {/* On small screens the statement has its own tab, so the editor gets the whole width. */}
            <div className="protected-surface glass-panel hidden min-h-0 overflow-y-auto rounded-3xl p-5 lg:col-span-5 lg:block">
              {statement}
              <div className="mt-6">{constraints}</div>
            </div>

            <div className="flex min-h-0 flex-col overflow-hidden rounded-3xl border border-white/10 bg-[#070b15] lg:col-span-7">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <select
                    aria-label="Language"
                    value={language}
                    onChange={(e) => setLanguage(e.target.value as Language)}
                    className="rounded-lg border border-white/15 bg-[#070b15] px-3 py-1.5 text-xs font-medium text-slate-100"
                  >
                    {LANGUAGES.map((lang) => (
                      <option key={lang} value={lang} className="bg-[#0B1120] text-slate-100">
                        {LANG_META[lang].label}
                      </option>
                    ))}
                  </select>
                  <button
                    onClick={resetCode}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 transition hover:bg-white/5 hover:text-white"
                  >
                    <ArrowCounterClockwiseIcon className="h-3.5 w-3.5" />
                    Reset
                  </button>
                </div>

                {runnerEnabled && (
                  <div className="flex items-center gap-2">
                    <button
                      disabled={running}
                      onClick={() => runCode(!hasTests || consoleTab === "custom" ? "custom" : "run")}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-ice/40 bg-ice/15 px-3.5 py-1.5 text-xs font-semibold text-ice transition hover:bg-ice/25 disabled:opacity-50"
                    >
                      {running ? (
                        <CircleNotchIcon weight="bold" className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <PlayIcon weight="fill" className="h-3.5 w-3.5" />
                      )}
                      {!hasTests || consoleTab === "custom" ? "Run my input" : "Run samples"}
                    </button>
                    {hasTests && (
                      <button
                        disabled={running}
                        onClick={() => runCode("submit")}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-400 px-4 py-1.5 text-xs font-bold text-ink transition hover:brightness-110 disabled:opacity-50"
                      >
                        <PaperPlaneTiltIcon weight="fill" className="h-3.5 w-3.5" />
                        Submit
                      </button>
                    )}
                  </div>
                )}
              </div>

              {!runnerEnabled && (
                <p className="border-b border-white/10 bg-white/[0.03] px-4 py-2 text-xs leading-5 text-slate-400">
                  Running code is turned off on this site. Draft your answer here, then test it in your
                  own editor.
                </p>
              )}

              <div className="h-[52vh] min-h-[280px] lg:h-auto lg:flex-1">
                <MonacoEditor
                  height="100%"
                  language={LANG_META[language].monaco}
                  value={codeByLang[language]}
                  onChange={handleCodeChange}
                  theme="axiom"
                  beforeMount={(monaco) => {
                    monaco.editor.defineTheme("axiom", {
                      base: "vs-dark",
                      inherit: true,
                      rules: [],
                      colors: { "editor.background": "#070b15" },
                    });
                  }}
                  options={{
                    minimap: { enabled: false },
                    fontSize: 13.5,
                    fontFamily: "var(--font-jetbrains-mono), monospace",
                    lineHeight: 22,
                    padding: { top: 14 },
                    scrollBeyondLastLine: false,
                    automaticLayout: true,
                    tabSize: 2,
                  }}
                />
              </div>

              {runnerEnabled && (
                <div className="flex h-[220px] shrink-0 flex-col border-t border-white/10">
                  <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
                    <div className="flex items-center gap-1">
                      {(
                        [
                          ...(hasTests
                            ? [{ id: "cases", label: `Test cases (${question.testCases.length})` }]
                            : []),
                          { id: "custom", label: "Your input" },
                          { id: "result", label: "Output" },
                        ] as { id: "cases" | "custom" | "result"; label: string }[]
                      ).map((t) => (
                        <button
                          key={t.id}
                          onClick={() => setConsoleTab(t.id)}
                          className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                            consoleTab === t.id ? "bg-ice/15 text-ice" : "text-slate-400 hover:text-white"
                          }`}
                        >
                          {t.label}
                        </button>
                      ))}
                    </div>
                    {execResult && (
                      <span className="font-mono text-[11px] text-slate-500">{execResult.engine}</span>
                    )}
                  </div>

                  <div className="min-h-0 flex-1 overflow-y-auto p-4 font-mono text-xs">
                    {consoleTab === "cases" && (
                      <div className="grid gap-3 sm:grid-cols-2">
                        {question.testCases
                          .filter((t) => !t.isHidden)
                          .map((tc, i) => (
                            <div key={i} className="rounded-xl border border-white/10 bg-black/30 p-3">
                              <div className="font-semibold text-ice">Sample {i + 1}</div>
                              <pre className="mt-1.5 overflow-x-auto text-slate-300">{tc.input}</pre>
                              <div className="mt-2 text-slate-500">
                                Expected: <span className="text-emerald-300">{tc.expected}</span>
                              </div>
                            </div>
                          ))}
                      </div>
                    )}

                    {consoleTab === "custom" && (
                      <textarea
                        aria-label="Your input"
                        value={customInput}
                        onChange={(e) => setCustomInput(e.target.value)}
                        placeholder="Type or paste the input your program should read"
                        className="h-full w-full resize-none rounded-xl border border-white/10 bg-black/30 p-3 text-xs text-slate-200"
                      />
                    )}

                    {consoleTab === "result" &&
                      (running ? (
                        <div className="flex items-center gap-2 text-ice">
                          <CircleNotchIcon weight="bold" className="h-4 w-4 animate-spin" />
                          Running…
                        </div>
                      ) : !execResult ? (
                        <p className="text-slate-500">Run your code to see its output here.</p>
                      ) : execResult.error ? (
                        <div className="rounded-xl border border-rose-400/40 bg-rose-400/10 p-3 text-rose-300">
                          {execResult.error}
                        </div>
                      ) : (
                        <div className="space-y-3">
                          {hasTests && (
                            <div className="flex flex-wrap items-center gap-3">
                              <span
                                className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                                  execResult.status === "Accepted" ? "text-emerald-400" : "text-rose-400"
                                }`}
                              >
                                {execResult.status === "Accepted" ? (
                                  <CheckCircleIcon weight="fill" className="h-4 w-4" />
                                ) : (
                                  <XCircleIcon weight="fill" className="h-4 w-4" />
                                )}
                                {execResult.status}
                              </span>
                              <span className="text-slate-400">
                                {execResult.passedCount}/{execResult.totalCount} passed,{" "}
                                {execResult.runtimeMs} ms
                              </span>
                            </div>
                          )}
                          <div className="grid gap-2.5 sm:grid-cols-2">
                            {execResult.results.map((r) => (
                              <div
                                key={r.index}
                                className={`rounded-xl border p-3 ${
                                  !hasTests
                                    ? "border-white/10 bg-black/30 sm:col-span-2"
                                    : r.passed
                                      ? "border-emerald-400/30 bg-emerald-400/[0.06]"
                                      : "border-rose-400/35 bg-rose-400/[0.07]"
                                }`}
                              >
                                {hasTests && (
                                  <div className="mb-2 flex items-center justify-between">
                                    <span className="font-semibold text-white">
                                      {r.isHidden ? "Hidden" : "Case"} {r.index + 1}
                                    </span>
                                    <span className={r.passed ? "text-emerald-400" : "text-rose-400"}>
                                      {r.passed ? "Passed" : "Failed"}
                                    </span>
                                  </div>
                                )}
                                {!r.isHidden && (
                                  <pre className="overflow-x-auto whitespace-pre-wrap text-slate-200">
                                    {r.actual || "(no output)"}
                                  </pre>
                                )}
                                {hasTests && !r.isHidden && r.expected && (
                                  <div className="mt-1 text-slate-400">
                                    Expected: <span className="text-emerald-300">{r.expected}</span>
                                  </div>
                                )}
                                {r.stderr && (
                                  <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-rose-300">
                                    {r.stderr}
                                  </pre>
                                )}
                              </div>
                            ))}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {tab === "runs" && (
          <div className="space-y-2.5">
            {submissions.map((sub) => (
              <div
                key={sub.id}
                className="glass-panel flex items-center justify-between rounded-2xl p-4"
              >
                <div>
                  <div
                    className={`text-sm font-bold ${
                      sub.status === "Accepted" ? "text-emerald-400" : "text-rose-400"
                    }`}
                  >
                    {sub.status}
                  </div>
                  <div className="mt-1 text-xs text-slate-400">
                    {LANG_META[sub.language]?.label || sub.language}, {sub.passedCount}/{sub.totalCount}{" "}
                    passed, {sub.runtimeMs} ms
                  </div>
                </div>
                <span className="font-mono text-[11px] text-slate-500">
                  {new Date(sub.createdAt).toLocaleTimeString()}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
