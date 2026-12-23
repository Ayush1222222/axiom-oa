"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
  CalendarOutlined,
  CodeOutlined,
  LoginOutlined,
  LogoutOutlined,
  PlusOutlined,
  QuestionCircleOutlined,
  UserOutlined,
} from "@ant-design/icons";
import type { AuthUser } from "@/lib/auth";

const NAV_ITEMS = [
  { href: "/", label: "Problems", icon: CodeOutlined },
  { href: "/mcqs", label: "MCQs", icon: QuestionCircleOutlined },
  { href: "/calendar", label: "Calendar", icon: CalendarOutlined },
];

export function Navbar({ user }: { user: AuthUser | null }) {
  const pathname = usePathname();
  const router = useRouter();

  const handleLogout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.refresh();
  };

  return (
    <header className="sticky top-0 z-50 px-4 pt-3 pb-2 sm:px-6">
      <div className="glass-pill mx-auto flex h-14 max-w-[1380px] items-center justify-between rounded-2xl px-4 sm:px-5">
        {/* Brand */}
        <Link href="/" className="group flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-[#67D4F1] to-[#F4C95D] font-serif-accent text-lg font-bold italic text-[#05070E] shadow-sm transition-transform duration-300 group-hover:scale-105">
            A
          </div>
          <span className="font-display text-[15px] font-bold tracking-tight text-white">
            Axiom<span className="text-[#67D4F1]">OA</span>
          </span>
        </Link>

        {/* Center Navigation */}
        <nav className="flex items-center gap-1 rounded-xl bg-white/[0.03] p-1">
          {NAV_ITEMS.map(({ href, label, icon: Icon }) => {
            const active =
              href === "/"
                ? pathname === "/" || pathname.startsWith("/problems")
                : pathname.startsWith(href);
            return (
              <Link
                key={href}
                href={href}
                className={`flex items-center gap-2 rounded-lg px-3.5 py-1.5 text-[13px] font-medium transition-all duration-200 ${
                  active
                    ? "bg-white/12 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.16)]"
                    : "text-slate-400 hover:bg-white/[0.05] hover:text-slate-100"
                }`}
              >
                <Icon className={active ? "text-[#67D4F1]" : "text-slate-400"} />
                <span className="hidden sm:inline">{label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Right Actions: Studio + Auth */}
        <div className="flex items-center gap-2">
          <Link
            href="/admin"
            className={`flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-semibold transition-all ${
              pathname.startsWith("/admin")
                ? "bg-[#F4C95D]/20 text-[#F4C95D] ring-1 ring-[#F4C95D]/40"
                : "bg-white/[0.06] text-slate-200 hover:bg-white/12 hover:text-white"
            }`}
          >
            <PlusOutlined />
            <span className="hidden md:inline">Studio</span>
          </Link>

          {user ? (
            <div className="flex items-center gap-2">
              <div className="hidden items-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-2.5 py-1 text-xs text-slate-200 sm:flex">
                <UserOutlined className="text-[#67D4F1]" />
                <span className="max-w-[110px] truncate font-medium">{user.name}</span>
              </div>
              <button
                onClick={handleLogout}
                title="Sign out"
                className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.04] text-slate-400 transition hover:border-rose-400/30 hover:bg-rose-500/10 hover:text-rose-300"
              >
                <LogoutOutlined />
              </button>
            </div>
          ) : (
            <Link
              href="/login"
              className="flex items-center gap-1.5 rounded-xl bg-gradient-to-r from-[#67D4F1] to-[#F4C95D] px-3.5 py-1.5 text-xs font-semibold text-[#05070E] transition hover:brightness-110"
            >
              <LoginOutlined />
              <span>Sign In</span>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
}
