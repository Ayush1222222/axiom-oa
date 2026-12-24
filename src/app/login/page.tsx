"use client";

import { Suspense, useEffect, useRef, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import {
  ArrowRightOutlined,
  CheckCircleOutlined,
  KeyOutlined,
  LockOutlined,
  MailOutlined,
  MobileOutlined,
  SafetyCertificateOutlined,
  UserOutlined,
  WarningOutlined,
} from "@ant-design/icons";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const securityLogout = searchParams.get("reason") === "security";

  const [authTab, setAuthTab] = useState<"otp" | "totp" | "password">("otp");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [totpCode, setTotpCode] = useState("");

  // OTP state
  const [otpStep, setOtpStep] = useState<"email" | "verify">("email");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [resendTimer, setResendTimer] = useState(0);
  const [demoCode, setDemoCode] = useState<string | null>(null);
  const [infoMsg, setInfoMsg] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const digitRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (resendTimer <= 0) return;
    const id = setTimeout(() => setResendTimer((t) => t - 1), 1000);
    return () => clearTimeout(id);
  }, [resendTimer]);

  const requestOtp = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setInfoMsg(null);
    setDemoCode(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, purpose: "login" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not send code.");
        return;
      }
      setOtpStep("verify");
      setOtpDigits(["", "", "", "", "", ""]);
      setResendTimer(30);
      if (data.demoCode) {
        setDemoCode(data.demoCode);
        setInfoMsg("Email provider not configured yet — use the preview OTP below.");
      } else {
        setInfoMsg(`6-digit verification code sent to ${email}.`);
      }
      setTimeout(() => digitRefs.current[0]?.focus(), 80);
    } catch {
      setError("Network error while requesting code.");
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (codeOverride?: string) => {
    const code = codeOverride ?? otpDigits.join("");
    if (code.length !== 6) {
      setError("Please enter all 6 digits.");
      return;
    }
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code, name }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Verification failed.");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to verify code.");
    } finally {
      setLoading(false);
    }
  };

  const handleDigitChange = (idx: number, val: string) => {
    const clean = val.replace(/\D/g, "");
    if (!clean) {
      setOtpDigits((prev) => prev.map((d, i) => (i === idx ? "" : d)));
      return;
    }
    // Support pasting all 6 digits
    if (clean.length > 1) {
      const next = clean.slice(0, 6).split("");
      while (next.length < 6) next.push("");
      setOtpDigits(next);
      digitRefs.current[Math.min(clean.length, 5)]?.focus();
      if (clean.length >= 6) verifyOtp(clean.slice(0, 6));
      return;
    }
    const next = otpDigits.map((d, i) => (i === idx ? clean : d));
    setOtpDigits(next);
    if (idx < 5) {
      digitRefs.current[idx + 1]?.focus();
    } else if (next.every(Boolean)) {
      verifyOtp(next.join(""));
    }
  };

  const handleDigitKeyDown = (idx: number, e: React.KeyboardEvent) => {
    if (e.key === "Backspace" && !otpDigits[idx] && idx > 0) {
      digitRefs.current[idx - 1]?.focus();
    }
  };

  const handleTotpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/totp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid authenticator code");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to reach server.");
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed");
        return;
      }
      router.push("/");
      router.refresh();
    } catch {
      setError("Unable to reach server.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fluid-enter mx-auto flex min-h-[calc(100vh-88px)] max-w-[440px] flex-col justify-center px-4 py-12">
      <div className="glass-panel rounded-3xl p-8">
        <div className="mb-6 flex items-center justify-between">
          <div>
            <h1 className="font-display text-2xl font-semibold tracking-tight text-white">
              Secure Sign In
            </h1>
            <p className="mt-1 text-xs text-slate-400">
              Verified access with TLS, HSTS &amp; 6-digit email OTP.
            </p>
          </div>
          <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-white/10 bg-white/[0.04] text-[#F4C95D]">
            <SafetyCertificateOutlined className="text-lg" />
          </div>
        </div>

        {/* Auth Mode Toggle */}
        <div className="mb-6 grid grid-cols-3 rounded-2xl border border-white/10 bg-black/30 p-1">
          <button
            type="button"
            onClick={() => {
              setAuthTab("otp");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-all ${
              authTab === "otp"
                ? "bg-white/12 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <KeyOutlined />
            Email OTP
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab("totp");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-all ${
              authTab === "totp"
                ? "bg-white/12 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <MobileOutlined />
            TOTP App
          </button>
          <button
            type="button"
            onClick={() => {
              setAuthTab("password");
              setError(null);
            }}
            className={`flex items-center justify-center gap-1 rounded-xl py-2 text-[11px] font-semibold transition-all ${
              authTab === "password"
                ? "bg-white/12 text-white shadow-sm"
                : "text-slate-400 hover:text-slate-200"
            }`}
          >
            <LockOutlined />
            Password
          </button>
        </div>

        {securityLogout && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2.5 text-xs text-amber-200">
            <WarningOutlined className="mt-0.5 shrink-0 text-amber-400" />
            <span>
              You were signed out because screenshot, copy, or DevTools activity was detected on a
              protected question.
            </span>
          </div>
        )}

        {error && (
          <div className="mb-4 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs text-rose-300">
            {error}
          </div>
        )}

        {infoMsg && (
          <div className="mb-4 flex items-start gap-2 rounded-xl border border-[#67D4F1]/30 bg-[#67D4F1]/10 px-3.5 py-2.5 text-xs text-[#A5E8F9]">
            <CheckCircleOutlined className="mt-0.5 shrink-0 text-[#67D4F1]" />
            <span>{infoMsg}</span>
          </div>
        )}

        {demoCode && (
          <div className="mb-4 rounded-xl border border-[#F4C95D]/35 bg-[#F4C95D]/10 px-3.5 py-2.5 text-center">
            <div className="text-[10px] font-semibold uppercase tracking-wider text-[#F4C95D]">
              Preview OTP (Set SMTP_USER &amp; SMTP_PASS for live email)
            </div>
            <div className="mt-1 font-mono text-xl font-bold tracking-[0.3em] text-white">
              {demoCode}
            </div>
          </div>
        )}

        {/* TAB 1: EMAIL OTP */}
        {authTab === "otp" && otpStep === "email" && (
          <form onSubmit={requestOtp} className="space-y-4">
            <div className="relative">
              <MailOutlined className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@domain.com"
                className="w-full rounded-xl border border-white/10 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#67D4F1]/60"
              />
            </div>

            <div className="relative">
              <UserOutlined className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Display name (optional for new accounts)"
                className="w-full rounded-xl border border-white/10 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#67D4F1]/60"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#67D4F1] to-[#F4C95D] py-2.5 text-sm font-semibold text-[#05070E] transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Sending code..." : "Send 6-Digit OTP"}
              <ArrowRightOutlined />
            </button>
          </form>
        )}

        {authTab === "otp" && otpStep === "verify" && (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              verifyOtp();
            }}
            className="space-y-5"
          >
            <div className="flex items-center justify-between gap-2">
              {otpDigits.map((digit, idx) => (
                <input
                  key={idx}
                  ref={(el) => {
                    digitRefs.current[idx] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={digit}
                  onChange={(e) => handleDigitChange(idx, e.target.value)}
                  onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                  className="h-12 w-12 rounded-xl border border-white/15 bg-black/40 text-center font-mono text-lg font-bold text-white outline-none transition focus:border-[#67D4F1] focus:ring-2 focus:ring-[#67D4F1]/25"
                />
              ))}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#67D4F1] to-[#F4C95D] py-2.5 text-sm font-semibold text-[#05070E] transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify & Sign In"}
              <ArrowRightOutlined />
            </button>

            <div className="flex items-center justify-between text-xs text-slate-400">
              <button
                type="button"
                onClick={() => {
                  setOtpStep("email");
                  setDemoCode(null);
                  setInfoMsg(null);
                  setError(null);
                }}
                className="hover:text-white"
              >
                ← Change email
              </button>
              <button
                type="button"
                disabled={resendTimer > 0 || loading}
                onClick={() => requestOtp()}
                className="text-[#67D4F1] hover:underline disabled:text-slate-500 disabled:no-underline"
              >
                {resendTimer > 0 ? `Resend in ${resendTimer}s` : "Resend OTP"}
              </button>
            </div>
          </form>
        )}

        {/* TAB 2: AUTHENTICATOR TOTP (RFC 6238) */}
        {authTab === "totp" && (
          <form onSubmit={handleTotpLogin} className="space-y-4">
            <div className="relative">
              <MailOutlined className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Account email"
                className="w-full rounded-xl border border-white/10 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#67D4F1]/60"
              />
            </div>

            <div className="relative">
              <MobileOutlined className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                inputMode="numeric"
                required
                maxLength={6}
                value={totpCode}
                onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, "").slice(0, 6))}
                placeholder="6-digit Authenticator code"
                className="w-full rounded-xl border border-white/10 bg-black/35 py-2.5 pl-10 pr-4 font-mono text-sm tracking-[0.25em] text-white placeholder-slate-500 outline-none transition focus:border-[#67D4F1]/60"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#67D4F1] to-[#F4C95D] py-2.5 text-sm font-semibold text-[#05070E] transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Verifying..." : "Verify TOTP & Sign In"}
              <ArrowRightOutlined />
            </button>

            <p className="text-[11px] leading-relaxed text-slate-400">
              Works 100% offline with Google Authenticator, Microsoft Authenticator, Bitwarden, or
              Authy (RFC 6238).
            </p>
          </form>
        )}

        {/* TAB 3: PASSWORD */}
        {authTab === "password" && (
          <form onSubmit={handlePasswordLogin} className="space-y-4">
            <div className="relative">
              <MailOutlined className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email address"
                className="w-full rounded-xl border border-white/10 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#67D4F1]/60"
              />
            </div>

            <div className="relative">
              <LockOutlined className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                className="w-full rounded-xl border border-white/10 bg-black/35 py-2.5 pl-10 pr-4 text-sm text-white placeholder-slate-500 outline-none transition focus:border-[#67D4F1]/60"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#67D4F1] to-[#F4C95D] py-2.5 text-sm font-semibold text-[#05070E] transition hover:brightness-110 disabled:opacity-50"
            >
              {loading ? "Signing in..." : "Sign In"}
              <ArrowRightOutlined />
            </button>

            <div className="rounded-2xl border border-white/8 bg-white/[0.02] p-3 text-[11px] text-slate-400">
              <div className="font-semibold text-slate-300">Studio Admin</div>
              <div className="mt-0.5 font-mono">admin@axiomoa.dev / admin123</div>
            </div>
          </form>
        )}

        <div className="mt-6 text-center">
          <Link href="/" className="text-xs text-slate-400 transition hover:text-white">
            ← Continue browsing archive
          </Link>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={null}>
      <LoginForm />
    </Suspense>
  );
}
