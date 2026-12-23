"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CalendarDays,
  Clock,
  Laptop,
  PlusCircle,
  Trash2,
} from "lucide-react";
import { CompanyLogo } from "./CompanyLogo";
import type { CalendarEvent, EventStatus } from "@/lib/types";

const STATUS_STYLES: Record<EventStatus, string> = {
  Upcoming: "border-[#58C4DD]/40 bg-[#58C4DD]/15 text-[#58C4DD]",
  Shortlisted: "border-[#F5C451]/45 bg-[#F5C451]/15 text-[#F5C451]",
  Completed: "border-[#52D681]/40 bg-[#52D681]/15 text-[#52D681]",
  Missed: "border-[#F06464]/40 bg-[#F06464]/15 text-[#F06464]",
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
    <div className="mx-auto max-w-[1280px] px-4 py-8 sm:px-6">
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <div className="inline-flex items-center gap-2 rounded-full border border-[#58C4DD]/25 bg-[#58C4DD]/10 px-3 py-1 text-xs font-medium text-[#58C4DD]">
            <CalendarDays className="h-3.5 w-3.5" />
            Placement OA & Interview Tracker
          </div>
          <h1 className="mt-3 font-display text-3xl font-bold text-white">OA Calendar</h1>
          <p className="mt-1 text-sm text-slate-400">
            Track upcoming online assessments, technical rounds, platforms, and prep notes in one
            place.
          </p>
        </div>

        <Link
          href="/admin?tab=calendar"
          className="inline-flex items-center gap-2 rounded-xl border border-[#F5C451]/40 bg-[#F5C451]/15 px-4 py-2.5 text-sm font-semibold text-[#F5C451] transition hover:bg-[#F5C451]/25"
        >
          <PlusCircle className="h-4 w-4" />
          Schedule OA / Interview
        </Link>
      </div>

      {/* Summary Cards */}
      <div className="mb-6 grid gap-4 sm:grid-cols-3">
        <div className="studio-card rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-400">Upcoming OAs</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#58C4DD]">
            {counts.upcoming}
          </div>
        </div>
        <div className="studio-card rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-400">Shortlisted</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#F5C451]">
            {counts.shortlisted}
          </div>
        </div>
        <div className="studio-card rounded-2xl p-5">
          <div className="text-xs uppercase tracking-wider text-slate-400">Completed</div>
          <div className="mt-2 font-display text-3xl font-bold text-[#52D681]">
            {counts.completed}
          </div>
        </div>
      </div>

      {/* Filter Bar */}
      <div className="mb-6 flex flex-wrap items-center gap-2">
        {["All", "Upcoming", "Shortlisted", "Completed", "Missed"].map((s) => (
          <button
            key={s}
            onClick={() => setFilterStatus(s)}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
              filterStatus === s
                ? "bg-[#58C4DD]/20 text-[#58C4DD] ring-1 ring-[#58C4DD]/40"
                : "bg-white/[0.04] text-slate-400 hover:bg-white/[0.08] hover:text-white"
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      {/* Event Timeline Cards */}
      <div className="space-y-3.5">
        {filtered.length === 0 ? (
          <div className="studio-card rounded-2xl p-12 text-center text-sm text-slate-400">
            No events matching this filter.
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
                className="studio-card flex flex-col gap-4 rounded-2xl p-5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="flex items-start gap-4">
                  {/* Date Badge */}
                  <div className="flex h-14 w-14 shrink-0 flex-col items-center justify-center rounded-xl border border-[#58C4DD]/25 bg-[#060913]">
                    <span className="font-mono text-[10px] font-bold uppercase text-[#58C4DD]">
                      {monthShort}
                    </span>
                    <span className="font-display text-xl font-bold text-white">{dayNum}</span>
                  </div>

                  <div>
                    <div className="flex flex-wrap items-center gap-2.5">
                      <CompanyLogo company={ev.company} color={ev.companyColor} size="sm" />
                      <h2 className="font-display text-lg font-bold text-white">{ev.company}</h2>
                      <span className="rounded-md bg-white/[0.06] px-2 py-0.5 font-mono text-[11px] text-slate-200">
                        {ev.roundType}
                      </span>
                    </div>
                    <p className="mt-0.5 text-sm text-slate-300">{ev.role}</p>

                    <div className="mt-2 flex flex-wrap items-center gap-4 font-mono text-xs text-slate-400">
                      <span className="inline-flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-[#F5C451]" />
                        {ev.eventTime} ({ev.durationMins} mins)
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <Laptop className="h-3.5 w-3.5 text-[#58C4DD]" />
                        {ev.platform}
                      </span>
                    </div>

                    {ev.notes && (
                      <p className="mt-2.5 max-w-2xl text-xs leading-relaxed text-slate-400">
                        {ev.notes}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2.5 self-end sm:self-center">
                  <select
                    value={ev.status}
                    onChange={(e) => updateStatus(ev.id, e.target.value as EventStatus)}
                    className={`rounded-lg border px-3 py-1.5 text-xs font-semibold outline-none ${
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
                    className="rounded-lg border border-white/10 p-2 text-slate-500 transition hover:border-[#F06464]/40 hover:bg-[#F06464]/10 hover:text-[#F06464]"
                  >
                    <Trash2 className="h-4 w-4" />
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
