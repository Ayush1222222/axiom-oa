"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";

type Mode = "signin" | "signup";
type Step = "details" | "code" | "password";

const RESEND_SECONDS = 30;
const CODE_LIFE_MS = 5 * 60 * 1000;
// Remembers that a code is waiting, because phones often reload a tab after a trip to the mail app.
const PENDING_KEY = "axiomoa_pending_code";

const INPUT =
  "w-full rounded-xl border border-white/15 bg-black/35 px-3.5 py-3 text-base text-white outline-none transition placeholder:text-slate-500 focus:border-[#67D4F1] focus:ring-2 focus:ring-[#67D4F1]/30";
const BUTTON =
  "w-full rounded-xl bg-[#67D4F1] py-3 text-sm font-semibold text-[#05070E] transition hover:bg-[#8ADEF5] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#67D4F1] disabled:cursor-wait disabled:opacity-60";
const LINK =
  "rounded text-[#67D4F1] hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#67D4F1] disabled:text-slate-500 disabled:no-underline";

function Field({ id, label, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-slate-200">
        {label}
      </label>
      {children}
    </div>
  );
}

export function AuthForm({
  mode,
  securityLogout = false,
  adminLink = false,
}: {
  mode: Mode;
  securityLogout?: boolean;
  adminLink?: boolean;
}) {
  const isSignUp = mode === "signup";

  const [step, setStep] = useState<Step>("details");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [devCode, setDevCode] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [wait, setWait] = useState(0);
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const id = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(id);
  }, [wait]);

  useEffect(() => {
    try {
      const saved = JSON.parse(sessionStorage.getItem(PENDING_KEY) || "null");
      const age = Date.now() - saved?.sentAt;
      if (saved?.mode !== mode || !(age < CODE_LIFE_MS)) return;
      setEmail(saved.email);
      setName(saved.name);
      setStep("code");
      setWait(Math.max(0, RESEND_SECONDS - Math.floor(age / 1000)));
    } catch {
      // No storage, or nothing usable in it: start from the first step.
    }
  }, [mode]);

  const remember = (pending: object | null) => {
    try {
      if (pending) sessionStorage.setItem(PENDING_KEY, JSON.stringify(pending));
      else sessionStorage.removeItem(PENDING_KEY);
    } catch {
      // Private browsing can refuse storage; only the reload recovery is lost.
    }
  };

  const goTo = (next: Step) => {
    remember(null);
    setStep(next);
    setError(null);
    setNotice(null);
    setDevCode(null);
    setCode("");
    setPassword("");
  };

  /** POSTs JSON and returns the reply, or null after showing what went wrong. */
  const post = async (url: string, body: object) => {
    setError(null);
    setBusy(true);
    try {
      const res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(data.error || "Something went wrong. Try again.");
        return null;
      }
      return data as { demoCode?: string };
    } catch {
      setError("Can't reach the server. Check your connection and try again.");
      return null;
    } finally {
      setBusy(false);
    }
  };

  // A full page load, so every part of the site is rebuilt for the signed-in user. A client-side
  // push could be cancelled, leaving a signed-in visitor on this form.
  const finish = () => {
    remember(null);
    setBusy(true);
    window.location.assign("/");
  };

  const sendCode = async (again = false) => {
    if (busy) return;
    setNotice(null);
    const data = await post("/api/auth/otp/request", {
      email: email.trim(),
      purpose: isSignUp ? "register" : "login",
    });
    if (!data) return;
    remember({ mode, email: email.trim(), name: name.trim(), sentAt: Date.now() });
    setStep("code");
    setCode("");
    setWait(RESEND_SECONDS);
    setDevCode(data.demoCode ?? null);
    if (again) setNotice("We sent a new code. Older codes no longer work.");
  };

  const verify = async (value: string) => {
    if (busy) return;
    if (value.length !== 6) {
      setError("Enter all 6 digits.");
      return;
    }
    const data = await post("/api/auth/otp/verify", {
      email: email.trim(),
      code: value,
      name: isSignUp ? name.trim() : "",
    });
    if (data) finish();
    // Select the rejected digits so the next ones typed replace them.
    else codeRef.current?.select();
  };

  const passwordSignIn = async () => {
    if (busy) return;
    const data = await post("/api/auth/login", { email: email.trim(), password });
    if (data) finish();
  };

  const title =
    step === "code"
      ? "Check your email"
      : step === "password"
        ? "Admin sign-in"
        : isSignUp
          ? "Create your account"
          : "Sign in";

  const intro =
    step === "code" ? (
      <>
        Enter the 6-digit code we sent to <span className="break-all text-slate-200">{email.trim()}</span>. It
        works for 5 minutes.
      </>
    ) : step === "password" ? (
      "For the site's administrator account."
    ) : isSignUp ? (
      "We'll email you a 6-digit code to confirm your address. No password to remember."
    ) : (
      "We'll email you a 6-digit code. No password needed."
    );

  return (
    <div className="fluid-enter mx-auto w-full max-w-[420px] px-4 pb-16 pt-8 sm:pt-14">
      <div className="glass-panel rounded-3xl p-6 sm:p-8">
        <h1 className="font-display text-[26px] font-bold tracking-tight text-white">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-slate-200">{intro}</p>

        {securityLogout && step === "details" && (
          <p role="status" className="mt-5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-3 text-sm leading-6 text-amber-200">
            You were signed out because a screenshot, copy or developer tools action was detected on a
            protected question.
          </p>
        )}

        {error && (
          <p role="alert" className="mt-5 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-3 text-sm leading-6 text-rose-200">
            {error}
          </p>
        )}

        {notice && (
          <p role="status" className="mt-5 rounded-xl border border-[#67D4F1]/30 bg-[#67D4F1]/10 px-3.5 py-3 text-sm leading-6 text-[#BDEFFB]">
            {notice}
          </p>
        )}

        {devCode && (
          <p role="status" className="mt-5 rounded-xl border border-white/15 bg-white/[0.04] px-3.5 py-3 text-sm leading-6 text-slate-300">
            Local preview, so no email was sent. Your code is{" "}
            <span className="font-mono font-bold text-white">{devCode}</span>.
          </p>
        )}

        {step === "details" && (
          <form
            className="mt-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              sendCode();
            }}
          >
            {isSignUp && (
              <Field id="name" label="Your name">
                <input
                  id="name"
                  name="name"
                  autoComplete="name"
                  autoFocus
                  required
                  maxLength={60}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className={INPUT}
                />
              </Field>
            )}
            <Field id="email" label="Email">
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                autoFocus={!isSignUp}
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT}
              />
            </Field>
            <button type="submit" disabled={busy} className={BUTTON}>
              {busy ? "Sending…" : "Email me a code"}
            </button>
          </form>
        )}

        {step === "code" && (
          <form
            className="mt-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              verify(code);
            }}
          >
            <Field id="code" label="6-digit code">
              <input
                id="code"
                ref={codeRef}
                name="code"
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                autoFocus
                value={code}
                onChange={(e) => {
                  const digits = e.target.value.replace(/\D/g, "").slice(0, 6);
                  setCode(digits);
                  if (digits.length === 6 && digits !== code) verify(digits);
                }}
                className={`${INPUT} text-center font-mono text-2xl tracking-[0.4em]`}
              />
            </Field>
            <button type="submit" disabled={busy} className={BUTTON}>
              {busy ? "Checking…" : isSignUp ? "Create account" : "Sign in"}
            </button>
            <p className="text-sm text-slate-400">Nothing yet? Check your spam folder.</p>
            <div className="flex flex-wrap justify-between gap-x-4 gap-y-2 text-sm">
              <button type="button" disabled={wait > 0 || busy} onClick={() => sendCode(true)} className={LINK}>
                {wait > 0 ? `Send a new code in ${wait}s` : "Send a new code"}
              </button>
              <button type="button" onClick={() => goTo("details")} className={LINK}>
                Use a different email
              </button>
            </div>
          </form>
        )}

        {step === "password" && (
          <form
            className="mt-6 space-y-5"
            onSubmit={(e) => {
              e.preventDefault();
              passwordSignIn();
            }}
          >
            <Field id="admin-email" label="Email">
              <input
                id="admin-email"
                name="email"
                type="email"
                autoComplete="username"
                autoFocus
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className={INPUT}
              />
            </Field>
            <Field id="password" label="Password">
              <input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className={INPUT}
              />
            </Field>
            <button type="submit" disabled={busy} className={BUTTON}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
            <button type="button" onClick={() => goTo("details")} className={`${LINK} text-sm`}>
              Use an emailed code instead
            </button>
          </form>
        )}
      </div>

      {step === "details" && (
        <p className="mt-6 text-center text-sm text-slate-300">
          {isSignUp ? "Already have an account? " : "New to AxiomOA? "}
          <Link href={isSignUp ? "/login" : "/signup"} className={LINK}>
            {isSignUp ? "Sign in" : "Create an account"}
          </Link>
        </p>
      )}

      <div className="mt-4 flex justify-center gap-6 text-sm">
        <Link href="/" className="text-slate-300 hover:text-white">
          Back to problems
        </Link>
        {adminLink && step === "details" && (
          <button type="button" onClick={() => goTo("password")} className="text-slate-300 hover:text-white">
            Admin sign-in
          </button>
        )}
      </div>
    </div>
  );
}
