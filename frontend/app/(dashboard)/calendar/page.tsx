"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  addMonths,
  eachDayOfInterval,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Topbar } from "@/components/layout/Topbar";
import { api } from "@/lib/apiClient";
import { cn } from "@/lib/utils";
import type { CalendarEvent, CalendarEventType } from "@/lib/types";

const EVENT_DOT: Record<CalendarEventType, string> = {
  site_visit: "bg-blue-500",
  installation: "bg-green-500",
  followup: "bg-amber-500",
  testing: "bg-red-500",
  other: "bg-slate-400",
};

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

export default function CalendarPage() {
  const router = useRouter();
  const [cursor, setCursor] = useState(new Date());
  const [events, setEvents] = useState<CalendarEvent[]>([]);

  const monthStart = startOfMonth(cursor);
  const monthEnd = endOfMonth(cursor);
  const gridStart = startOfWeek(monthStart);
  const gridEnd = endOfWeek(monthEnd);
  const days = eachDayOfInterval({ start: gridStart, end: gridEnd });

  const load = useCallback(() => {
    const params = new URLSearchParams({ start: gridStart.toISOString(), end: gridEnd.toISOString() });
    api.get<CalendarEvent[]>(`/calendar?${params.toString()}`).then(setEvents).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [gridStart.toISOString(), gridEnd.toISOString()]);

  useEffect(() => {
    load();
  }, [load]);

  function eventsOn(day: Date) {
    return events.filter((e) => isSameDay(new Date(e.event_date), day));
  }

  function openEvent(event: CalendarEvent) {
    if (event.related_lead_id) router.push(`/leads/${event.related_lead_id}`);
    else if (event.related_project_id) router.push(`/projects/${event.related_project_id}`);
    else if (event.related_site_visit_id) router.push(`/site-visits/${event.related_site_visit_id}`);
  }

  return (
    <>
      <Topbar title="Calendar" />
      <main className="flex-1 space-y-4 p-6">
        <div className="card">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold text-navy">{format(cursor, "MMMM yyyy")}</h2>
            <div className="flex gap-2">
              <button type="button" onClick={() => setCursor(subMonths(cursor, 1))} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Previous month">
                <ChevronLeft className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => setCursor(addMonths(cursor, 1))} className="rounded-lg p-2 hover:bg-slate-100" aria-label="Next month">
                <ChevronRight className="h-4 w-4" />
              </button>
            </div>
          </div>

          <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-slate-100 bg-slate-100 text-xs">
            {WEEKDAYS.map((day) => (
              <div key={day} className="bg-slate-50 px-2 py-1.5 text-center font-medium text-slate-500">
                {day}
              </div>
            ))}
            {days.map((day) => {
              const dayEvents = eventsOn(day);
              return (
                <div
                  key={day.toISOString()}
                  className={cn(
                    "min-h-24 bg-white p-1.5",
                    !isSameMonth(day, cursor) && "bg-slate-50 text-slate-300"
                  )}
                >
                  <p className="mb-1 text-right text-xs">{format(day, "d")}</p>
                  <div className="space-y-1">
                    {dayEvents.slice(0, 3).map((event) => (
                      <button
                        key={event.id}
                        onClick={() => openEvent(event)}
                        className="flex w-full items-center gap-1 truncate rounded px-1 py-0.5 text-left text-[11px] hover:bg-slate-50"
                        title={event.title}
                      >
                        <span className={cn("h-1.5 w-1.5 flex-shrink-0 rounded-full", EVENT_DOT[event.event_type])} />
                        <span className="truncate">{event.title}</span>
                      </button>
                    ))}
                    {dayEvents.length > 3 && <p className="px-1 text-[11px] text-slate-400">+{dayEvents.length - 3} more</p>}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-4 flex flex-wrap gap-4 text-xs text-slate-500">
            {(Object.keys(EVENT_DOT) as CalendarEventType[]).map((type) => (
              <span key={type} className="flex items-center gap-1.5">
                <span className={cn("h-2 w-2 rounded-full", EVENT_DOT[type])} />
                {type.replace("_", " ")}
              </span>
            ))}
          </div>
        </div>
      </main>
    </>
  );
}
