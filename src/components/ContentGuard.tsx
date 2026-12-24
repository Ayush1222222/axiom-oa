"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { SafetyCertificateOutlined, WarningOutlined } from "@ant-design/icons";
import type { AuthUser } from "@/lib/auth";

interface ContentGuardProps {
  user: AuthUser | null;
}

function isEditableTarget(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  if (
    target.tagName === "INPUT" ||
    target.tagName === "TEXTAREA" ||
    target.isContentEditable
  ) {
    return true;
  }
  return Boolean(target.closest(".monaco-editor"));
}

export function ContentGuard({ user }: ContentGuardProps) {
  const pathname = usePathname();
  const [obscured, setObscured] = useState(false);
  const [warning, setWarning] = useState<string | null>(null);
  const strikesRef = useRef(0);
  const loggingOutRef = useRef(false);

  const isProtectedRoute =
    pathname.startsWith("/problems") || pathname.startsWith("/mcqs");
  const isAdmin = user?.role === "admin";
  const isAuthRoute = pathname === "/login" || pathname === "/signup";

  const triggerViolation = useCallback(
    async (eventType: string, immediateLogout: boolean) => {
      try {
        await navigator.clipboard?.writeText("");
      } catch {
        // clipboard permission may be denied
      }

      strikesRef.current += 1;
      const shouldLogout = !isAdmin && (immediateLogout || strikesRef.current >= 2);

      setObscured(true);
      setWarning(
        shouldLogout
          ? `Security violation (${eventType}). Ending session...`
          : `Protected content: ${eventType} is disabled${
              isAdmin ? " (Admin preview)" : ` (Strike ${strikesRef.current}/2)`
            }.`
      );

      const report = fetch("/api/security/violation", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          eventType,
          path: pathname,
          forceLogout: shouldLogout,
        }),
        signal: AbortSignal.timeout(5000),
      }).catch(() => {});

      if (shouldLogout && !loggingOutRef.current) {
        loggingOutRef.current = true;
        // Wait for the sign-out to be recorded, then load the sign-in page from scratch. A
        // client-side push could be cancelled, leaving this shield over the page for good.
        Promise.all([report, new Promise((done) => setTimeout(done, 700))]).then(() => {
          window.location.assign("/login?reason=security");
        });
      } else {
        setTimeout(() => {
          setObscured(false);
          setWarning(null);
        }, 2200);
      }
    },
    [isAdmin, pathname]
  );

  useEffect(() => {
    // Nothing on the sign-up and sign-in pages is protected, and a sign-out there would only
    // throw away a half-finished form.
    if (isAuthRoute) return;

    const onKeyDown = (e: KeyboardEvent) => {
      const key = e.key.toLowerCase();
      const ctrlOrMeta = e.ctrlKey || e.metaKey;

      // Screenshot & print keys (site-wide)
      if (e.key === "PrintScreen") {
        e.preventDefault();
        triggerViolation("PrintScreen", true);
        return;
      }
      if (ctrlOrMeta && key === "p") {
        e.preventDefault();
        triggerViolation("Print / Save PDF", true);
        return;
      }
      if (ctrlOrMeta && key === "s" && !isEditableTarget(e.target)) {
        e.preventDefault();
        triggerViolation("Save Page", true);
        return;
      }
      if (ctrlOrMeta && key === "u") {
        e.preventDefault();
        triggerViolation("View Source", true);
        return;
      }
      if (
        e.key === "F12" ||
        (ctrlOrMeta && e.shiftKey && ["i", "j", "c"].includes(key))
      ) {
        e.preventDefault();
        triggerViolation("DevTools Shortcut", true);
        return;
      }
      // macOS / browser screenshot combos
      if (e.metaKey && e.shiftKey && ["3", "4", "5"].includes(key)) {
        e.preventDefault();
        triggerViolation("Screen Capture Shortcut", true);
        return;
      }
      if (ctrlOrMeta && e.shiftKey && key === "s") {
        e.preventDefault();
        triggerViolation("Snipping Shortcut", true);
        return;
      }

      // Copy / Cut outside editor on protected pages
      if (isProtectedRoute && ctrlOrMeta && (key === "c" || key === "x")) {
        if (!isEditableTarget(e.target)) {
          e.preventDefault();
          triggerViolation("Copy Shortcut", false);
        }
      }
    };

    const onKeyUp = (e: KeyboardEvent) => {
      if (e.key === "PrintScreen") {
        triggerViolation("PrintScreen", true);
      }
    };

    const onCopyOrCut = (e: ClipboardEvent) => {
      if (isProtectedRoute && !isEditableTarget(e.target)) {
        e.preventDefault();
        triggerViolation("Clipboard Copy", false);
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      if (isProtectedRoute && !isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    const onDragStart = (e: DragEvent) => {
      if (isProtectedRoute && !isEditableTarget(e.target)) {
        e.preventDefault();
      }
    };

    // Privacy blur veil when tab loses focus (blocks Win+Shift+S / snipping overlays)
    const onBlur = () => {
      if (isProtectedRoute && !isAdmin) setObscured(true);
    };
    const onFocus = () => {
      if (!loggingOutRef.current) setObscured(false);
    };
    const onVisibility = () => {
      if (isProtectedRoute && !isAdmin) {
        setObscured(document.hidden);
      }
    };

    // Docked DevTools size heuristic
    const devToolsTimer = setInterval(() => {
      if (isAdmin || !isProtectedRoute) return;
      const widthGap = window.outerWidth - window.innerWidth;
      const heightGap = window.outerHeight - window.innerHeight;
      if (widthGap > 220 || heightGap > 220) {
        triggerViolation("DevTools Open", true);
      }
    }, 2500);

    window.addEventListener("keydown", onKeyDown, true);
    window.addEventListener("keyup", onKeyUp, true);
    document.addEventListener("copy", onCopyOrCut, true);
    document.addEventListener("cut", onCopyOrCut, true);
    document.addEventListener("contextmenu", onContextMenu, true);
    document.addEventListener("dragstart", onDragStart, true);
    window.addEventListener("blur", onBlur);
    window.addEventListener("focus", onFocus);
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      clearInterval(devToolsTimer);
      window.removeEventListener("keydown", onKeyDown, true);
      window.removeEventListener("keyup", onKeyUp, true);
      document.removeEventListener("copy", onCopyOrCut, true);
      document.removeEventListener("cut", onCopyOrCut, true);
      document.removeEventListener("contextmenu", onContextMenu, true);
      document.removeEventListener("dragstart", onDragStart, true);
      window.removeEventListener("blur", onBlur);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [isAuthRoute, isProtectedRoute, isAdmin, triggerViolation]);

  const watermarkLabel = `${user?.email || "AxiomOA Protected"} · ${new Date()
    .toISOString()
    .slice(0, 10)}`;

  return (
    <>
      {/* Subtle Forensic Watermark on Protected Question / MCQ Pages */}
      {isProtectedRoute && (
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 z-30 overflow-hidden opacity-[0.032] select-none"
        >
          <div className="grid h-[140vh] w-[140vw] -translate-x-[15vw] -translate-y-[15vh] -rotate-24 grid-cols-3 gap-20 p-12">
            {Array.from({ length: 18 }).map((_, i) => (
              <div
                key={i}
                className="flex items-center justify-center whitespace-nowrap font-mono text-sm font-semibold tracking-widest text-white"
              >
                {watermarkLabel}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Privacy Blur Veil on Focus Loss / Screenshot Attempt */}
      {obscured && (
        <div className="fixed inset-0 z-[100] flex flex-col items-center justify-center bg-[#05070E]/92 backdrop-blur-3xl transition-opacity">
          <div className="glass-panel flex max-w-sm flex-col items-center rounded-3xl px-8 py-7 text-center">
            <SafetyCertificateOutlined className="text-3xl text-[#F4C95D]" />
            <h2 className="mt-3 font-display text-lg font-semibold text-white">
              Content Shield Active
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-400">
              {warning || "Return focus to this window to resume viewing protected OA questions."}
            </p>
          </div>
        </div>
      )}

      {/* Non-blocking Warning Toast */}
      {warning && !obscured && (
        <div className="fixed bottom-5 right-5 z-[110] flex items-center gap-2.5 rounded-2xl border border-rose-500/40 bg-[#0D1222]/95 px-4 py-3 text-xs font-medium text-rose-200 shadow-2xl backdrop-blur-xl">
          <WarningOutlined className="text-sm text-rose-400" />
          <span>{warning}</span>
        </div>
      )}
    </>
  );
}
