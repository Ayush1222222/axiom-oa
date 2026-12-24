import { spawn } from "node:child_process";
import type { ExecutionResponse, Language, TestCase, TestRunResult } from "./types";

const PISTON_LANGUAGES: Record<Language, { language: string; version: string; filename: string }> = {
  cpp: { language: "c++", version: "10.2.0", filename: "main.cpp" },
  python: { language: "python", version: "3.10.0", filename: "main.py" },
  java: { language: "java", version: "15.0.2", filename: "Main.java" },
  javascript: { language: "javascript", version: "18.15.0", filename: "main.js" },
};

const JUDGE0_LANG_IDS: Record<Language, number> = {
  cpp: 54,
  python: 71,
  java: 62,
  javascript: 63,
};

function normalizeOutput(s: string): string {
  return s
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trim();
}

async function runViaJudge0(
  language: Language,
  code: string,
  stdin: string
): Promise<{ stdout: string; stderr: string; runtimeMs: number; compileError?: string }> {
  const baseUrl = process.env.JUDGE0_API_URL!.replace(/\/$/, "");
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  if (process.env.JUDGE0_API_KEY) {
    headers["X-RapidAPI-Key"] = process.env.JUDGE0_API_KEY;
  }

  const start = Date.now();
  const res = await fetch(`${baseUrl}/submissions?base64_encoded=false&wait=true`, {
    method: "POST",
    headers,
    body: JSON.stringify({
      source_code: code,
      language_id: JUDGE0_LANG_IDS[language],
      stdin,
    }),
    signal: AbortSignal.timeout(12000),
  });

  if (!res.ok) throw new Error(`Judge0 returned ${res.status}`);
  const data = await res.json();
  const runtimeMs = data.time ? Math.round(parseFloat(data.time) * 1000) : Date.now() - start;

  if (data.compile_output) {
    return { stdout: "", stderr: data.compile_output, runtimeMs, compileError: data.compile_output };
  }
  return {
    stdout: data.stdout || "",
    stderr: data.stderr || data.message || "",
    runtimeMs,
  };
}

async function runViaPiston(
  language: Language,
  code: string,
  stdin: string
): Promise<{ stdout: string; stderr: string; runtimeMs: number; compileError?: string }> {
  const endpoint = process.env.PISTON_API_URL || "https://emkc.org/api/v2/piston/execute";
  const spec = PISTON_LANGUAGES[language];
  const start = Date.now();

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      language: spec.language,
      version: spec.version,
      files: [{ name: spec.filename, content: code }],
      stdin,
      run_timeout: 3000,
    }),
    signal: AbortSignal.timeout(10000),
  });

  if (!res.ok) throw new Error(`Piston API returned ${res.status}`);
  const data = await res.json();
  const runtimeMs = Date.now() - start;

  if (data.compile && data.compile.code !== 0) {
    return {
      stdout: "",
      stderr: data.compile.stderr || data.compile.output || "Compilation failed",
      runtimeMs,
      compileError: data.compile.stderr || data.compile.output,
    };
  }

  return {
    stdout: data.run?.stdout || "",
    stderr: data.run?.stderr || "",
    runtimeMs,
  };
}

function runLocalSubprocess(
  command: string,
  args: string[],
  stdin: string
): Promise<{ stdout: string; stderr: string; runtimeMs: number }> {
  if (process.env.NODE_ENV === "production") {
    return Promise.reject(new Error("Local subprocess execution is disabled in production."));
  }
  return new Promise((resolve, reject) => {
    const start = Date.now();
    // The dev server turns colour on for its children, which puts escape codes around printed
    // numbers and fails every test.
    const env: NodeJS.ProcessEnv = { ...process.env, FORCE_COLOR: "0" };
    delete env.NO_COLOR;
    const child = spawn(command, args, { stdio: ["pipe", "pipe", "pipe"], env });
    let stdout = "";
    let stderr = "";
    let timedOut = false;

    const timer = setTimeout(() => {
      timedOut = true;
      child.kill("SIGKILL");
    }, 3500);

    child.stdout.on("data", (d) => {
      stdout += d.toString();
    });
    child.stderr.on("data", (d) => {
      stderr += d.toString();
    });
    child.on("error", (err) => {
      clearTimeout(timer);
      reject(err);
    });
    child.on("close", () => {
      clearTimeout(timer);
      if (timedOut) {
        resolve({ stdout, stderr: "Time Limit Exceeded (3.5s)", runtimeMs: 3500 });
      } else {
        resolve({ stdout, stderr, runtimeMs: Date.now() - start });
      }
    });

    child.stdin.write(stdin);
    child.stdin.end();
  });
}

async function runSingleTest(
  language: Language,
  code: string,
  stdin: string
): Promise<{
  engine: ExecutionResponse["engine"];
  stdout: string;
  stderr: string;
  runtimeMs: number;
  compileError?: string;
}> {
  if (process.env.JUDGE0_API_URL) {
    try {
      const r = await runViaJudge0(language, code, stdin);
      return { engine: "judge0", ...r };
    } catch {
      // fall through
    }
  }

  if (language === "javascript") {
    try {
      const r = await runLocalSubprocess(process.execPath, ["-e", code], stdin);
      return { engine: "local-js", ...r };
    } catch {
      // fall through
    }
  }

  try {
    const r = await runViaPiston(language, code, stdin);
    return { engine: "piston", ...r };
  } catch (pistonErr) {
    if (language === "python") {
      for (const pyCmd of ["python", "python3"]) {
        try {
          const r = await runLocalSubprocess(pyCmd, ["-c", code], stdin);
          return { engine: "local-python", ...r };
        } catch {
          // try next
        }
      }
    }
    if (process.env.NODE_ENV === "production") {
      const hasConfiguredRunner = Boolean(process.env.JUDGE0_API_URL || process.env.PISTON_API_URL);
      throw new Error(
        hasConfiguredRunner
          ? "The code runner is unavailable. Try again later."
          : "Running code is turned off on this site."
      );
    }
    throw new Error(
      `Remote runner unavailable (${pistonErr instanceof Error ? pistonErr.message : "network error"}). ` +
        `Tip: JavaScript & Python run locally when installed, or set JUDGE0_API_URL / PISTON_API_URL in .env.local for C++ & Java.`
    );
  }
}

/** Whether this server can run code at all, so the editor doesn't offer buttons that can't work. */
export function isRunnerEnabled(): boolean {
  return (
    process.env.NODE_ENV !== "production" ||
    Boolean(process.env.JUDGE0_API_URL || process.env.PISTON_API_URL)
  );
}

export async function executeAgainstTests(
  language: Language,
  code: string,
  testCases: TestCase[]
): Promise<ExecutionResponse> {
  const results: TestRunResult[] = [];
  let passedCount = 0;
  let totalRuntime = 0;
  let engine: ExecutionResponse["engine"] = "piston";
  let hasCompileError = false;
  let hasRuntimeError = false;

  for (let i = 0; i < testCases.length; i++) {
    const tc = testCases[i];
    try {
      const out = await runSingleTest(language, code, tc.input);
      engine = out.engine;
      totalRuntime += out.runtimeMs;

      if (out.compileError) {
        hasCompileError = true;
        results.push({
          index: i,
          input: tc.input,
          expected: tc.expected,
          actual: "",
          passed: false,
          isHidden: tc.isHidden,
          stderr: out.compileError,
          runtimeMs: out.runtimeMs,
        });
        break;
      }

      const actualNorm = normalizeOutput(out.stdout);
      const expectedNorm = normalizeOutput(tc.expected);
      const passed = !out.stderr && (expectedNorm === "" ? true : actualNorm === expectedNorm);
      if (out.stderr) hasRuntimeError = true;
      if (passed) passedCount++;

      results.push({
        index: i,
        input: tc.input,
        expected: tc.expected,
        actual: out.stdout.trim(),
        passed,
        isHidden: tc.isHidden,
        stderr: out.stderr || undefined,
        runtimeMs: out.runtimeMs,
      });
    } catch (err) {
      return {
        engine,
        status: "Runtime Error",
        passedCount,
        totalCount: testCases.length,
        runtimeMs: totalRuntime,
        results,
        error: err instanceof Error ? err.message : "Execution failed",
      };
    }
  }

  let status: ExecutionResponse["status"] = "Wrong Answer";
  if (hasCompileError) status = "Compile Error";
  else if (hasRuntimeError && passedCount < testCases.length) status = "Runtime Error";
  else if (passedCount === testCases.length && testCases.length > 0) status = "Accepted";

  return {
    engine,
    status,
    passedCount,
    totalCount: testCases.length,
    runtimeMs: totalRuntime,
    results,
  };
}
