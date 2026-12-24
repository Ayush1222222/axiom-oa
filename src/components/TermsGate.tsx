"use client";

import { useEffect, useState } from "react";
import {
  CheckCircleIcon,
  EyeSlashIcon,
  FileLockIcon,
  LockSimpleIcon,
  WarningIcon,
} from "@phosphor-icons/react";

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
      {/* Reopens the notice. A footer link, so it never sits on top of a question. */}
      {!open && (
        <footer className="flex justify-center px-4 pb-4 pt-1">
          <button
            onClick={() => {
              setChecked(true);
              setOpen(true);
            }}
            className="inline-flex min-h-9 items-center gap-1.5 text-xs text-slate-400 underline-offset-4 transition hover:text-white hover:underline"
          >
            <FileLockIcon size={15} weight="duotone" />
            Terms and content protection
          </button>
        </footer>
      )}

      {/* Terms & Conditions Consent Modal */}
      {open && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-[#05070E]/88 p-4 backdrop-blur-2xl">
          {/* Scrolls inside itself, or the Accept button can't be reached on a short phone. */}
          <div className="glass-panel fluid-enter max-h-full w-full max-w-[540px] overflow-y-auto rounded-3xl">
            {/* Header */}
            <div className="flex items-center justify-between border-b border-white/[0.08] px-6 py-5">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-2xl border border-[#F4C95D]/35 bg-[#F4C95D]/12 text-[#F4C95D]">
                  <FileLockIcon size={20} weight="duotone" />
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
                <WarningIcon size={16} weight="duotone" className="mt-0.5 shrink-0 text-[#F4C95D]" />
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
                <EyeSlashIcon size={16} weight="duotone" className="mt-0.5 shrink-0 text-[#67D4F1]" />
                <div>
                  <div className="font-semibold text-white">Forensic Account Watermarking</div>
                  <p className="mt-0.5 text-slate-400">
                    Protected DSA problems and MCQs carry a subtle watermark linked to your verified
                    email address and session date.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 rounded-2xl border border-white/8 bg-white/[0.025] p-3.5">
                <LockSimpleIcon size={16} weight="duotone" className="mt-0.5 shrink-0 text-emerald-400" />
                <div>
                  <div className="font-semibold text-white">
                    Personal Educational Use Only — No Redistribution
                  </div>
                  <p className="mt-0.5 text-slate-400">
                    All placement OA questions, test cases, and video walkthroughs are provided
                    strictly for individual interview preparation. Automated scraping,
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
            <div className="flex items-center justify-end border-t border-white/[0.08] bg-white/[0.02] px-6 py-4">
              <button
                type="button"
                disabled={!checked}
                onClick={acceptTerms}
                className="inline-flex items-center gap-2 rounded-xl bg-ice px-5 py-3 text-sm font-semibold text-ink transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <CheckCircleIcon size={16} weight="bold" />
                Accept &amp; Enter AxiomOA
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
