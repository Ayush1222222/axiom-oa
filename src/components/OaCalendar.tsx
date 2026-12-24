"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ClockIcon, LaptopIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { CompanyLogo } from "./CompanyLogo";
import type { CalendarEvent, EventStatus } from "@/lib/types";

const STATUS_STYLES: Record<EventStatus, string> = {
  Upcoming: "border-[#67D4F1]/35 bg-[#67D4F1]/12 text-[#67D4F1]",
  Shortlisted: "border-[#F4C95D]/40 bg-[#F4C95D]/12 text-[#F4C95D]",
  Completed: "border-emerald-400/35 bg-emerald-400/12 text-emerald-300",
  Missed: "border-rose-400/35 bg-rose-400/12 text-rose-300",
};

export function OaCalendar({
  initialEvents,
  canEdit,
}: {
  initialEvents: CalendarEvent[];
  canEdit: boolean;
}) {
  const [events, setEvents] = useState<CalendarEvent[]>(initialEvents);
  const [filterStatus, setFilterStatus] = useState<string>("All");
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    if (filterStatus === "All") return events;
    return events.filter((e) => e.status === filterStatus);
  }, [events, filterStatus]);

  // Changes show at once and are put back if the server refuses them.
  const save = async (next: CalendarEvent[], id: number, init: RequestInit) => {
    const before = events;
    setError(null);
    setEvents(next);
    const res = await fetch(`/api/calendar/${id}`, init).catch(() => null);
    if (!res?.ok) {
      setEvents(before);
      setError("That change wasn't saved. Sign in again and retry.");
    }
  };

  const updateStatus = (id: number, status: EventStatus) =>
    save(
      events.map((e) => (e.id === id ? { ...e, status } : e)),
      id,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      }
    );

  const deleteEvent = (ev: CalendarEvent) => {
    if (!window.confirm(`Delete the ${ev.company} ${ev.roundType} round from the calendar?`)) return;
    save(
      events.filter((e) => e.id !== ev.id),
      ev.id,
      { method: "DELETE" }
    );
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
    <div className="fluid-enter mx-auto max-w-[1180px] px-4 pb-10 pt-6 sm:px-6 sm:pt-10">
      <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-[28px] font-bold leading-tight tracking-tight text-white sm:text-[40px]">
            OA and interview dates
          </h1>
          <p className="mt-2 text-sm text-slate-200">
            {counts.upcoming} upcoming, {counts.shortlisted} shortlisted, {counts.completed} completed.
          </p>
        </div>

        {canEdit && (
          <Link
            href="/admin?tab=calendar"
            className="inline-flex items-center gap-1.5 self-start rounded-xl bg-white/10 px-4 py-2 text-xs font-semibold text-white transition hover:bg-white/16 sm:self-auto"
          >
            <PlusIcon weight="bold" />
            Schedule OA
          </Link>
        )}
      </div>

      {error && (
        <p role="alert" className="mb-4 rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-200">
          {error}
        </p>
      )}

      {/* Filter Bar */}
      <div className="mb-5 flex flex-wrap items-center gap-1.5">
        {["All", "Upcoming", "Shortlisted", "Completed", "Missed"].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`rounded-xl px-3.5 py-1.5 text-xs font-medium transition ${
              filterStatus === s
                ? "bg-white/14 text-white ring-1 ring-white/20"
                : "bg-slate-950/40 text-slate-200 hover:bg-white/[0.08] hover:text-white"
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
                        <ClockIcon size={15} weight="duotone" className="text-[#F4C95D]" />
                        {ev.eventTime} · {ev.durationMins}m
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <LaptopIcon size={15} weight="duotone" className="text-[#67D4F1]" />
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
                  {canEdit ? (
                    <>
                      <select
                        aria-label={`Status of the ${ev.company} round`}
                        value={ev.status}
                        onChange={(e) => updateStatus(ev.id, e.target.value as EventStatus)}
                        className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${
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
                        onClick={() => deleteEvent(ev)}
                        aria-label={`Delete the ${ev.company} round`}
                        className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 text-slate-500 transition hover:border-rose-400/40 hover:bg-rose-500/10 hover:text-rose-300"
                      >
                        <TrashIcon size={15} />
                      </button>
                    </>
                  ) : (
                    <span
                      className={`rounded-xl border px-3 py-1.5 text-xs font-semibold ${STATUS_STYLES[ev.status]}`}
                    >
                      {ev.status}
                    </span>
                  )}
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
