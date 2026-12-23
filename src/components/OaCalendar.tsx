"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  ClockCircleOutlined,
  DeleteOutlined,
  LaptopOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import { CompanyLogo } from "./CompanyLogo";
import type { CalendarEvent, EventStatus } from "@/lib/types";

const STATUS_STYLES: Record<EventStatus, string> = {
  Upcoming: "border-[#67D4F1]/35 bg-[#67D4F1]/12 text-[#67D4F1]",
  Shortlisted: "border-[#F4C95D]/40 bg-[#F4C95D]/12 text-[#F4C95D]",
  Completed: "border-emerald-400/35 bg-emerald-400/12 text-emerald-300",
  Missed: "border-rose-400/35 bg-rose-400/12 text-rose-300",
};

export function OaCalendar({ initialEvents }: { initialEvents: CalendarEvent[] }) {
  const [events, setEvents] = useState<CalendarEvent[]>(initialEvents);
  const [filterStatus, setFilterStatus] = useState<string>("All");

  const filtered = useMemo(() => {
    if (filterStatus === "All") return events;
    return events.filter((e) => e.status === filterStatus);
  }, [events, filterStatus]);

  const updateStatus = async (id: number, status: EventStatus) => {
    setEvents((prev) => prev.map((e) => (e.id === id ? { ...e, status } : e)));
    await fetch(`/api/calendar/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status }),
    });
  };

  const deleteEvent = async (id: number) => {
    setEvents((prev) => prev.filter((e) => e.id !== id));
    await fetch(`/api/calendar/${id}`, { method: "DELETE" });
  };

  const counts = useMemo(
    () => ({
      upcoming: events.filter((e) => e.status === "Upcoming").length,
      shortlisted: events.filter((e) => e.status === "Shortlisted").length,
      completed: events.filter((e) => e.status === "Completed").length,
    }),
    [events]
  );

  return (
    <div className="fluid-enter mx-auto max-w-[1180px] px-4 pt-8 pb-16 sm:px-6">
      {/* Clean Editorial Header */}
      <div className="mb-8 flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="font-display text-3xl font-semibold tracking-tight text-white sm:text-4xl">
            OA & Interview{" "}
            <span className="font-serif-accent text-4xl font-normal italic text-[#F4C95D] sm:text-5xl">
              schedule.
            </span>
          </h1>
          <div className="mt-2.5 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-400">
            <span>
              <strong className="font-mono text-[#67D4F1]">{counts.upcoming}</strong> upcoming
            </span>
            <span className="text-slate-700">/</span>
            <span>
              <strong className="font-mono text-[#F4C95D]">{counts.shortlisted}</strong> shortlisted
            </span>
            <span className="text-slate-700">/</span>
            <span>
              <strong className="font-mono text-emerald-400">{counts.completed}</strong> completed
            </span>
          </div>
        </div>

        <Link
          href="/admin?tab=calendar"
          className="inline-flex items-center gap-1.5 rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/16"
        >
          <PlusOutlined />
          Schedule OA
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        {["All", "Upcoming", "Shortlisted", "Completed", "Missed"].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              filterStatus === s
                ? "bg-white/14 text-white ring-1 ring-white/20"
                : "bg-white/[0.03] text-slate-400 hover:bg-white/[0.07] hover:text-slate-200"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Unified Glass Timeline Sheet */}
      <div className="glass-panel divide-y divide-white/[0.06] overflow-hidden rounded-3xl">
        {filtered.length === 0 ? (
          <div className="p-14 text-center text-sm text-slate-400">
            No scheduled rounds matching this filter.
          </div>
        ) : (
          filtered.map((ev) => {
            const d = new Date(`${ev.eventDate}T00:00:00`);
            const dayNum = Number.isNaN(d.getTime()) ? ev.eventDate : d.getDate();
            const monthShort = Number.isNaN(d.getTime())
              ? ""
              : d.toLocaleString("en-US", { month: "short" });

            return (
              <div
                key={ev.id}
                className="flex flex-col gap-4 px-5 py-4.5 transition-colors hover:bg-white/[0.03] sm:flex-row sm:items-center sm:justify-between sm:px-6"
              >
                <div className="flex items-start gap-4">
                  {/* Date Pill */}
                  <div className="flex h-13 w-13 shrink-0 flex-col items-center justify-center rounded-2xl border border-white/10 bg-black/30">
                    <span className="font-mono text-[10px] font-semibold uppercase text-[#67D4F1]">
                      {monthShort}
                    </span>
                    <span className="font-display text-lg font-bold leading-tight text-white">
                      {dayNum}
                    </span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <CompanyLogo company={ev.company} color={ev.companyColor} size="sm" />
                      <h2 className="font-display text-base font-semibold text-white">
                        {ev.company}
                      </h2>
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-slate-300">
                        {ev.roundType}
                      </span>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-300">{ev.role}</p>

                    <div className="mt-2 flex flex-wrap items-center gap-4 font-mono text-[11px] text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <ClockCircleOutlined className="text-[#F4C95D]" />
                        {ev.eventTime} · {ev.durationMins}m
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <LaptopOutlined className="text-[#67D4F1]" />
                        {ev.platform}
                      </span>
                    </div>

                    {ev.notes && (
                      <p className="mt-2 max-w-2xl text-xs leading-relaxed text-slate-400">
                        {ev.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <select
                    value={ev.status}
                    onChange={(e) => updateStatus(ev.id, e.target.value as EventStatus)}
                    className={`rounded-xl border px-3 py-1.5 text-xs font-semibold outline-none ${
                      STATUS_STYLES[ev.status]
                    }`}
                  >
                    {(["Upcoming", "Shortlisted", "Completed", "Missed"] as EventStatus[]).map(
                      (s) => (
                        <option key={s} value={s} className="bg-[#0B1120] text-slate-100">
                          {s}
                        </option>
                      )
                    )}
                  </select>
                  <button
                    onClick={() => deleteEvent(ev.id)}
                    title="Delete event"
                    className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-slate-500 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300"
                  >
                    <DeleteOutlined />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
