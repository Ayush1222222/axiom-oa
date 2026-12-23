"use client";

import { useState } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import {
  ArrowLeft,
  Bookmark,
  CheckCircle2,
  Clock,
  Code2,
  Film,
  History,
  Lightbulb,
  Loader2,
  Play,
  RotateCcw,
  Send,
  Terminal,
  XCircle,
} from "lucide-react";
import { ManimPlayer } from "./ManimPlayer";
import { MarkdownView } from "./MarkdownView";
import { CompanyLogo } from "./CompanyLogo";
import type { ExecutionResponse, Language, Question, Submission } from "@/lib/types";

const MonacoEditor = dynamic(() => import("@monaco-editor/react"), {
  ssr: false,
  loading: () => (
    <div className="flex h-full items-center justify-center bg-[#060913] font-mono text-xs text-slate-400">
      Loading Monaco Studio...
    </div>
  ),
});

interface ProblemWorkspaceProps {
  initialQuestion: Question;
  initialSubmissions: Submission[];
  initialTab?: "problem" | "video";
}

const LANG_META: Record<Language, { label: string; monaco: string }> = {
  javascript: { label: "JavaScript (Node)", monaco: "javascript" },
  python: { label: "Python 3", monaco: "python" },
  cpp: { label: "C++ 17", monaco: "cpp" },
  java: { label: "Java 15", monaco: "java" },
};

export function ProblemWorkspace({
  initialQuestion,
  initialSubmissions,
  initialTab = "problem",
}: ProblemWorkspaceProps) {
  const [question, setQuestion] = useState<Question>(initialQuestion);
  const [submissions, setSubmissions] = useState<Submission[]>(initialSubmissions);
  const [leftTab, setLeftTab] = useState<"problem" | "video" | "solution" | "submissions">(
    initialTab
  );
  const [language, setLanguage] = useState<Language>("javascript");
  const [codeByLang, setCodeByLang] = useState<Record<Language, string>>({
    javascript: question.starterCode.javascript || "",
    python: question.starterCode.python || "",
    cpp: question.starterCode.cpp || "",
    java: question.starterCode.java || "",
  });

  const [consoleTab, setConsoleTab] = useState<"cases" | "custom" | "result">(
    question.testCases.length > 0 ? "cases" : "custom"
  );
  const [customInput, setCustomInput] = useState(question.examples[0]?.input || "");
  const [running, setRunning] = useState(false);
  const [execResult, setExecResult] = useState<ExecutionResponse | null>(null);

  const currentCode = codeByLang[language];

  const handleCodeChange = (val: string | undefined) => {
    setCodeByLang((prev) => ({ ...prev, [language]: val ?? "" }));
  };

  const resetCode = () => {
    setCodeByLang((prev) => ({
      ...prev,
      [language]: question.starterCode[language] || "",
    }));
  };

  const loadOptimalSolution = () => {
    const sol = question.solutionCode[language];
    if (sol) {
      setCodeByLang((prev) => ({ ...prev, [language]: sol }));
    }
  };

  const toggleBookmark = async () => {
    const nextVal = !question.isBookmarked;
    setQuestion((q) => ({ ...q, isBookmarked: nextVal }));
    await fetch(`/api/questions/${question.slug}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isBookmarked: nextVal }),
    });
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
          code: currentCode,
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

  return (
    <div className="fluid-enter flex h-[calc(100vh-76px)] flex-col overflow-hidden px-2 pb-2 sm:px-4">
      <div className="glass-panel flex min-h-0 flex-1 flex-col overflow-hidden rounded-3xl">
      {/* Top Sub-bar */}
      <div className="flex items-center justify-between border-b border-white/[0.08] bg-white/[0.02] px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <Link
            href="/"
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-xs font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            Archive
          </Link>
          <CompanyLogo company={question.company} color={question.companyColor} size="sm" />
          <h1 className="truncate font-display text-sm font-bold text-white sm:text-base">
            {question.title}
          </h1>
          {question.isSolved && (
            <span className="hidden items-center gap-1 rounded-full bg-[#52D681]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#52D681] sm:inline-flex">
              <CheckCircle2 className="h-3 w-3" />
              Solved
            </span>
          )}
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleBookmark}
            className={`rounded-lg border p-1.5 transition ${
              question.isBookmarked
                ? "border-[#F5C451]/40 bg-[#F5C451]/15 text-[#F5C451]"
                : "border-white/10 text-slate-400 hover:text-white"
            }`}
          >
            <Bookmark className={`h-4 w-4 ${question.isBookmarked ? "fill-current" : ""}`} />
          </button>
        </div>
      </div>

      {/* Split Workspace */}
      <div className="grid min-h-0 flex-1 grid-cols-1 lg:grid-cols-12">
        {/* LEFT PANE: Statement / Manim Video / Solution / Submissions */}
        <div className="protected-surface flex min-h-0 flex-col border-b border-white/[0.08] bg-black/20 lg:col-span-5 lg:border-b-0 lg:border-r">
          {/* Tabs */}
          <div className="flex items-center gap-1 border-b border-white/10 bg-[#0B1120] px-3 py-2">
            {(
              [
                { id: "problem", label: "Problem", icon: Code2 },
                {
                  id: "video",
                  label: "Manim Video",
                  icon: Film,
                  highlight: Boolean(question.videoUrl),
                },
                { id: "solution", label: "Intuition", icon: Lightbulb },
                { id: "submissions", label: `Runs (${submissions.length})`, icon: History },
              ] as const
            ).map((t) => {
              const Icon = t.icon;
              const active = leftTab === t.id;
              return (
                <button
                  key={t.id}
                  onClick={() => setLeftTab(t.id)}
                  className={`relative flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                    active
                      ? "bg-[#58C4DD]/15 text-[#58C4DD]"
                      : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
                  }`}
                >
                  <Icon className="h-3.5 w-3.5" />
                  {t.label}
                  {"highlight" in t && t.highlight && (
                    <span className="h-1.5 w-1.5 rounded-full bg-[#F5C451] shadow-[0_0_6px_#F5C451]" />
                  )}
                </button>
              );
            })}
          </div>

          {/* Left Pane Body */}
          <div className="min-h-0 flex-1 overflow-y-auto p-5">
            {leftTab === "problem" && (
              <div className="space-y-6">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className="rounded-md border px-2.5 py-0.5 text-xs font-semibold"
                    style={{
                      borderColor: `${question.companyColor}44`,
                      backgroundColor: `${question.companyColor}18`,
                      color: question.companyColor,
                    }}
                  >
                    {question.company}
                  </span>
                  <span
                    className={`rounded-md px-2.5 py-0.5 text-xs font-semibold ${
                      question.difficulty === "Easy"
                        ? "bg-[#52D681]/15 text-[#52D681]"
                        : question.difficulty === "Medium"
                        ? "bg-[#F5C451]/15 text-[#F5C451]"
                        : "bg-[#F06464]/15 text-[#F06464]"
                    }`}
                  >
                    {question.difficulty}
                  </span>
                  {question.topics.map((t) => (
                    <span
                      key={t}
                      className="rounded-md bg-white/[0.05] px-2 py-0.5 text-xs text-slate-300"
                    >
                      {t}
                    </span>
                  ))}
                </div>

                {/* Statement */}
                <MarkdownView content={question.description} />

                {/* Examples */}
                {question.examples.length > 0 && (
                  <div className="space-y-3">
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#58C4DD]">
                      Examples
                    </h3>
                    {question.examples.map((ex, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-white/10 bg-[#0B1120] p-3.5 font-mono text-xs"
                      >
                        <div className="text-[11px] font-semibold text-slate-400">
                          Example {i + 1}
                        </div>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <div>
                            <div className="text-[10px] uppercase text-slate-500">Input</div>
                            <pre className="mt-1 overflow-x-auto rounded-lg bg-[#060913] p-2.5 text-slate-200">
                              {ex.input}
                            </pre>
                          </div>
                          <div>
                            <div className="text-[10px] uppercase text-slate-500">Output</div>
                            <pre className="mt-1 overflow-x-auto rounded-lg bg-[#060913] p-2.5 text-[#52D681]">
                              {ex.output}
                            </pre>
                          </div>
                        </div>
                        {ex.explanation && (
                          <p className="mt-2.5 font-sans text-xs text-slate-400">
                            <span className="font-semibold text-slate-300">Explanation: </span>
                            {ex.explanation}
                          </p>
                        )}
                      </div>
                    ))}
                  </div>
                )}

                {/* Constraints */}
                {question.constraints.length > 0 && (
                  <div>
                    <h3 className="font-display text-xs font-bold uppercase tracking-wider text-[#F5C451]">
                      Constraints
                    </h3>
                    <ul className="mt-2 space-y-1.5">
                      {question.constraints.map((c, i) => (
                        <li
                          key={i}
                          className="inline-block mr-2 rounded-lg border border-white/10 bg-[#0B1120] px-2.5 py-1 font-mono text-xs text-slate-300"
                        >
                          {c}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            )}

            {leftTab === "video" && (
              <ManimPlayer
                videoType={question.videoType}
                videoUrl={question.videoUrl}
                chapters={question.videoChapters}
                title={question.title}
              />
            )}

            {leftTab === "solution" && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-[#F5C451]/25 bg-[#F5C451]/[0.05] p-4">
                  <div className="flex items-center gap-2 font-display text-sm font-bold text-[#F5C451]">
                    <Lightbulb className="h-4 w-4" />
                    Mathematical Intuition & Approach
                  </div>
                  <div className="mt-2.5">
                    <MarkdownView
                      content={question.solutionNotes || "No solution notes added yet."}
                    />
                  </div>
                </div>

                {question.solutionCode[language] && (
                  <div className="overflow-hidden rounded-2xl border border-white/10 bg-[#0B1120]">
                    <div className="flex items-center justify-between border-b border-white/10 px-4 py-2.5">
                      <span className="font-mono text-xs text-[#58C4DD]">
                        Reference Solution ({LANG_META[language].label})
                      </span>
                      <button
                        onClick={loadOptimalSolution}
                        className="rounded-lg border border-[#58C4DD]/35 bg-[#58C4DD]/15 px-2.5 py-1 text-xs font-semibold text-[#58C4DD] transition hover:bg-[#58C4DD]/25"
                      >
                        Load into Editor
                      </button>
                    </div>
                    <pre className="overflow-x-auto p-4 font-mono text-xs leading-relaxed text-slate-200">
                      {question.solutionCode[language]}
                    </pre>
                  </div>
                )}
              </div>
            )}

            {leftTab === "submissions" && (
              <div className="space-y-2.5">
                {submissions.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 p-8 text-center text-sm text-slate-400">
                    No submissions yet. Hit <strong>Submit</strong> to judge against all test cases!
                  </div>
                ) : (
                  submissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="flex items-center justify-between rounded-xl border border-white/10 bg-[#0B1120] p-3.5"
                    >
                      <div>
                        <div
                          className={`text-sm font-bold ${
                            sub.status === "Accepted" ? "text-[#52D681]" : "text-[#F06464]"
                          }`}
                        >
                          {sub.status}
                        </div>
                        <div className="mt-1 flex items-center gap-2 font-mono text-xs text-slate-400">
                          <span>{sub.language.toUpperCase()}</span>
                          <span>•</span>
                          <span>
                            {sub.passedCount}/{sub.totalCount} passed
                          </span>
                          <span>•</span>
                          <span>{sub.runtimeMs} ms</span>
                        </div>
                      </div>
                      <span className="font-mono text-[11px] text-slate-500">
                        {new Date(sub.createdAt).toLocaleTimeString()}
                      </span>
                    </div>
                  ))
                )}
              </div>
            )}
          </div>
        </div>

        {/* RIGHT PANE: Monaco Editor + Judge Console */}
        <div className="flex min-h-0 flex-col bg-[#060913] lg:col-span-7">
          {/* Editor Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/10 bg-[#0B1120] px-4 py-2">
            <div className="flex items-center gap-2">
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value as Language)}
                className="rounded-lg border border-[#58C4DD]/30 bg-[#060913] px-3 py-1.5 font-mono text-xs font-medium text-[#58C4DD] outline-none"
              >
                {(Object.keys(LANG_META) as Language[]).map((lang) => (
                  <option key={lang} value={lang} className="bg-[#0B1120] text-slate-100">
                    {LANG_META[lang].label}
                  </option>
                ))}
              </select>
              <button
                onClick={resetCode}
                title="Reset starter code"
                className="inline-flex items-center gap-1 rounded-lg border border-white/10 px-2.5 py-1.5 text-xs text-slate-400 transition hover:bg-white/5 hover:text-white"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                disabled={running}
                onClick={() => runCode(consoleTab === "custom" ? "custom" : "run")}
                className="inline-flex items-center gap-1.5 rounded-lg border border-[#58C4DD]/40 bg-[#58C4DD]/15 px-3.5 py-1.5 text-xs font-semibold text-[#58C4DD] transition hover:bg-[#58C4DD]/25 disabled:opacity-50"
              >
                {running ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5 fill-current" />
                )}
                {consoleTab === "custom" ? "Run Custom" : "Run Samples"}
              </button>

              <button
                disabled={running}
                onClick={() => runCode("submit")}
                className="inline-flex items-center gap-1.5 rounded-lg bg-gradient-to-r from-[#52D681] to-[#34B368] px-4 py-1.5 text-xs font-bold text-[#060913] transition hover:brightness-110 disabled:opacity-50"
              >
                {running ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Submit All
              </button>
            </div>
          </div>

          {/* Monaco Editor */}
          <div className="min-h-[280px] flex-1">
            <MonacoEditor
              height="100%"
              language={LANG_META[language].monaco}
              value={currentCode}
              onChange={handleCodeChange}
              theme="vs-dark"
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

          {/* Judge Console */}
          <div className="flex h-[240px] flex-col border-t border-[#58C4DD]/20 bg-[#080D1B]">
            <div className="flex items-center justify-between border-b border-white/10 px-4 py-2">
              <div className="flex items-center gap-2">
                <Terminal className="h-3.5 w-3.5 text-[#58C4DD]" />
                {(
                  [
                    { id: "cases", label: `Test Cases (${question.testCases.length})` },
                    { id: "custom", label: "Custom Stdin" },
                    { id: "result", label: "Judge Verdict" },
                  ] as const
                ).map((t) => (
                  <button
                    key={t.id}
                    onClick={() => setConsoleTab(t.id)}
                    className={`rounded-md px-2.5 py-1 text-xs font-semibold transition ${
                      consoleTab === t.id
                        ? "bg-[#58C4DD]/15 text-[#58C4DD]"
                        : "text-slate-400 hover:text-white"
                    }`}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
              {execResult && (
                <span className="rounded bg-white/5 px-2 py-0.5 font-mono text-[10px] uppercase text-slate-400">
                  engine: {execResult.engine}
                </span>
              )}
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto p-4 font-mono text-xs">
              {consoleTab === "cases" && (
                <div className="grid gap-3 sm:grid-cols-2">
                  {question.testCases
                    .filter((t) => !t.isHidden)
                    .map((tc, i) => (
                      <div
                        key={i}
                        className="rounded-xl border border-white/10 bg-[#0B1120] p-3"
                      >
                        <div className="text-[11px] font-semibold text-[#58C4DD]">
                          Sample #{i + 1}
                        </div>
                        <pre className="mt-1.5 overflow-x-auto text-slate-300">{tc.input}</pre>
                        <div className="mt-2 text-[10px] text-slate-500">
                          Expected: <span className="text-[#52D681]">{tc.expected}</span>
                        </div>
                      </div>
                    ))}
                </div>
              )}

              {consoleTab === "custom" && (
                <textarea
                  value={customInput}
                  onChange={(e) => setCustomInput(e.target.value)}
                  placeholder="Paste custom stdin test input here..."
                  className="h-full w-full resize-none rounded-xl border border-white/10 bg-[#060913] p-3 text-xs text-slate-200 outline-none focus:border-[#58C4DD]/50"
                />
              )}

              {consoleTab === "result" && (
                <div>
                  {running ? (
                    <div className="flex items-center gap-2 text-[#58C4DD]">
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Executing against test suite...
                    </div>
                  ) : !execResult ? (
                    <p className="text-slate-500">
                      Click <strong>Run Samples</strong> or <strong>Submit All</strong> to judge
                      your code.
                    </p>
                  ) : execResult.error ? (
                    <div className="rounded-xl border border-[#F06464]/40 bg-[#F06464]/10 p-3 text-[#F06464]">
                      {execResult.error}
                    </div>
                  ) : (
                    <div className="space-y-3">
                      <div className="flex flex-wrap items-center gap-3">
                        <span
                          className={`inline-flex items-center gap-1.5 text-sm font-bold ${
                            execResult.status === "Accepted"
                              ? "text-[#52D681]"
                              : "text-[#F06464]"
                          }`}
                        >
                          {execResult.status === "Accepted" ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <XCircle className="h-4 w-4" />
                          )}
                          {execResult.status}
                        </span>
                        <span className="text-slate-400">
                          {execResult.passedCount}/{execResult.totalCount} passed
                        </span>
                        <span className="inline-flex items-center gap-1 text-slate-400">
                          <Clock className="h-3.5 w-3.5" />
                          {execResult.runtimeMs} ms
                        </span>
                      </div>

                      <div className="grid gap-2.5 sm:grid-cols-2">
                        {execResult.results.map((r) => (
                          <div
                            key={r.index}
                            className={`rounded-xl border p-3 ${
                              r.passed
                                ? "border-[#52D681]/30 bg-[#52D681]/[0.06]"
                                : "border-[#F06464]/35 bg-[#F06464]/[0.07]"
                            }`}
                          >
                            <div className="flex items-center justify-between">
                              <span className="font-semibold text-white">
                                {r.isHidden ? `Hidden #${r.index + 1}` : `Case #${r.index + 1}`}
                              </span>
                              <span
                                className={
                                  r.passed ? "text-[#52D681]" : "text-[#F06464]"
                                }
                              >
                                {r.passed ? "PASS" : "FAIL"} · {r.runtimeMs}ms
                              </span>
                            </div>
                            {!r.isHidden && (
                              <div className="mt-2 space-y-1 text-[11px]">
                                <div className="text-slate-400">
                                  Output: <span className="text-white">{r.actual || "(empty)"}</span>
                                </div>
                                {r.expected && (
                                  <div className="text-slate-400">
                                    Expected:{" "}
                                    <span className="text-[#52D681]">{r.expected}</span>
                                  </div>
                                )}
                              </div>
                            )}
                            {r.stderr && (
                              <pre className="mt-2 overflow-x-auto whitespace-pre-wrap text-[11px] text-[#F06464]">
                                {r.stderr}
                              </pre>
                            )}
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
      </div>
    </div>
  );
}
