"use client";

import { useEffect, useState } from "react";
import {
  CheckCircleOutlined,
  EyeInvisibleOutlined,
  FileProtectOutlined,
  LockOutlined,
  SafetyCertificateOutlined,
  WarningOutlined,
} from "@ant-design/icons";

const STORAGE_KEY = "axiomoa_terms_accepted_v1";

export function TermsGate() {
  const [open, setOpen] = useState(false);
  const [checked, setChecked] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    try {
      const accepted = localStorage.getItem(STORAGE_KEY);
      if (!accepted) {
        setOpen(true);
      }
    } catch {
      setOpen(true);
    }
  }, []);

  const acceptTerms = () => {
    if (!checked) return;
    try {
      localStorage.setItem(STORAGE_KEY, new Date().toISOString());
    } catch {
      // ignore storage errors
    }
    setOpen(false);
  };

  if (!mounted) return null;

  return (
    <>
      {/* Subtle floating Terms trigger in bottom-left */}
      {!open && (
        <button
          onClick={() => {
            setChecked(true);
            setOpen(true);
          }}
          className="fixed bottom-4 left-4 z-40 inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-[#080D1B]/75 px-3 py-1.5 text-[11px] font-medium text-slate-400 backdrop-blur-xl transition hover:border-white/20 hover:text-white"
        >
          <FileProtectOutlined className="text-[#F4C95D]" />
          Terms &amp; Shield
        </button>
      )}

      {/* Terms & Conditions Consent Modal */}
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#05070E]/88 p-4 backdrop-blur-2xl">
          <div className="glass-panel fluid-enter w-full max-w-[540px] overflow-hidden rounded-3xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F4C95D]/35 bg-[#F4C95D]/12 text-[#F4C95D]">
                  <FileProtectOutlined className="text-lg" />
                </div>
                <div>
                  <h2 className="font-display text-lg font-semibold text-white">
                    Terms &amp; Content Protection Notice
                  </h2>
                  <p className="text-xs text-slate-400">
                    Please review and accept before accessing AxiomOA.
                  </p>
                </div>
              </div>
            </div>

            {/* Rules Body */}
            <div className="space-y-3.5 px-6 py-5 text-xs leading-relaxed text-slate-300">
              <div className="flex items-start gap-3 rounded-2xl border border-amber-400/25 bg-amber-400/[0.06] p-3.5">
                <WarningOutlined className="mt-0.5 shrink-0 text-sm text-[#F4C95D]" />
                <div>
                  <div className="font-semibold text-[#F4C95D]">
                    Strict Anti-Screenshot &amp; Anti-Copy Enforcement
                  </div>
                  <p className="mt-0.5 text-slate-300">
                    Taking screenshots, copying question statements, printing/exporting PDFs, or
                    opening DevTools on protected pages is monitored and will{" "}
                    <strong className="text-white">automatically log you out</strong> and record a
                    security audit event.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.025] p-3.5">
                <EyeInvisibleOutlined className="mt-0.5 shrink-0 text-sm text-[#67D4F1]" />
                <div>
                  <div className="font-semibold text-white">Forensic Account Watermarking</div>
                  <p className="mt-0.5 text-slate-400">
                    Protected DSA problems and MCQs carry a subtle watermark linked to your verified
                    email address and session date.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.025] p-3.5">
                <LockOutlined className="mt-0.5 shrink-0 text-sm text-emerald-400" />
                <div>
                  <div className="font-semibold text-white">
                    Personal Educational Use Only — No Redistribution
                  </div>
                  <p className="mt-0.5 text-slate-400">
                    All placement OA questions, test cases, and 3Blue1Brown Manim video walkthroughs
                    are provided strictly for individual interview preparation. Automated scraping,
                    mirroring, or sharing is prohibited.
                  </p>
                </div>
              </div>

              {/* Checkbox */}
              <label className="mt-4 flex cursor-pointer items-start gap-3 rounded-2xl border border-white/10 bg-black/30 p-3.5 transition hover:border-white/20">
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={(e) => setChecked(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 cursor-pointer accent-[#67D4F1]"
                />
                <span className="text-xs text-slate-200">
                  I understand and agree to the{" "}
                  <strong className="text-white">AxiomOA Terms &amp; Conditions</strong>, including
                  active anti-copy/screenshot protection and automatic session termination on
                  violation.
                </span>
              </label>
            </div>

            {/* Footer */}
            <div className="flex items-center justify-between border-t border-white/[0.08] bg-white/[0.02] px-6 py-4">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                <SafetyCertificateOutlined className="text-[#67D4F1]" />
                TLS + HSTS Protected
              </span>
              <button
                type="button"
                disabled={!checked}
                onClick={acceptTerms}
                className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#67D4F1] to-[#F4C95D] px-5 py-2.5 text-xs font-semibold text-[#05070E] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckCircleOutlined />
                Accept &amp; Enter AxiomOA
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
