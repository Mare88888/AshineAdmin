"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api";
import { serviceName } from "@/lib/labels";
import {
  addDays,
  addMinutesToIso,
  CALENDAR_END_HOUR,
  CALENDAR_START_HOUR,
  clockFromMinutes,
  formatClock,
  formatDayHeading,
  nowClockParts,
  snapMinutes,
  startOfWeek,
  todayKey,
  weekKeys,
  zonedLocalToUtc,
  dayCoverage,
  type DayCoverage,
} from "@/lib/time";
import { ApiError, type Appointment, type BlockedSlot, type ServiceOffering } from "@/lib/types";
import { AppointmentDetail } from "./AppointmentDetail";
import { BlockSlotModal } from "./BlockSlotModal";
import { ChevronIcon, CloseIcon } from "./Icons";
import { StatusBadge } from "./StatusBadge";
import { useToast } from "./Toast";

const HOUR_PX = 56;
const HOURS = Array.from({ length: CALENDAR_END_HOUR - CALENDAR_START_HOUR }, (_, i) => CALENDAR_START_HOUR + i);
const GRID_HEIGHT = HOURS.length * HOUR_PX;

type View = "week" | "day";
type BlockDraft = { id?: number; startsAt: string; endsAt: string; reason: string };

function layoutOnDay(startsAt: string, endsAt: string, dateKey: string) {
  const dayStart = zonedLocalToUtc(dateKey, clockFromMinutes(CALENDAR_START_HOUR * 60));
  const dayEnd = zonedLocalToUtc(dateKey, clockFromMinutes(CALENDAR_END_HOUR * 60));
  const start = Math.max(new Date(startsAt).getTime(), dayStart.getTime());
  const end = Math.min(new Date(endsAt).getTime(), dayEnd.getTime());
  if (end <= start) return null;
  const pxPerMinute = HOUR_PX / 60;
  return {
    top: ((start - dayStart.getTime()) / 60000) * pxPerMinute,
    height: Math.max(22, ((end - start) / 60000) * pxPerMinute),
  };
}

function useNowTick() {
  const [now, setNow] = useState(() => nowClockParts());
  useEffect(() => {
    const id = window.setInterval(() => setNow(nowClockParts()), 30_000);
    return () => window.clearInterval(id);
  }, []);
  return now;
}

export function CalendarBoard() {
  const toast = useToast();
  const [view, setView] = useState<View>("week");
  const [anchor, setAnchor] = useState(todayKey);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blocked, setBlocked] = useState<BlockedSlot[]>([]);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [loading, setLoading] = useState(true);
  const [showCancelled, setShowCancelled] = useState(false);
  const [selected, setSelected] = useState<Appointment | null>(null);
  const [blockDraft, setBlockDraft] = useState<BlockDraft | null>(null);
  const now = useNowTick();

  const monday = startOfWeek(anchor);
  const days = view === "week" ? weekKeys(monday) : [anchor];
  const rangeFrom = days[0];
  const rangeTo = days[days.length - 1];

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [nextAppointments, nextBlocked, nextServices] = await Promise.all([
        api.appointments.list(rangeFrom, rangeTo),
        api.blockedSlots.list(rangeFrom, rangeTo),
        api.services.list(),
      ]);
      setAppointments(nextAppointments);
      setBlocked(nextBlocked);
      setServices(nextServices);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not load calendar");
    } finally {
      setLoading(false);
    }
  }, [rangeFrom, rangeTo, toast]);

  useEffect(() => {
    const mq = window.matchMedia("(max-width: 1023px)");
    const apply = () => setView(mq.matches ? "day" : "week");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const visibleAppointments = useMemo(
    () => (showCancelled ? appointments : appointments.filter((item) => item.status !== "CANCELLED")),
    [appointments, showCancelled]
  );

  const pendingCount = appointments.filter((item) => item.status === "PENDING").length;

  const dayStates = useMemo(() => {
    const activeAppointments = appointments.filter((item) => item.status !== "CANCELLED");
    const map = new Map<string, DayCoverage>();
    for (const dateKey of days) {
      map.set(
        dateKey,
        dayCoverage(
          dateKey,
          activeAppointments.map((item) => ({ startsAt: item.startsAt, endsAt: item.endsAt })),
          blocked.map((item) => ({ startsAt: item.startsAt, endsAt: item.endsAt }))
        )
      );
    }
    return map;
  }, [days, appointments, blocked]);

  function shift(daysDelta: number) {
    setAnchor((current) => addDays(current, daysDelta));
  }

  function handleGridClick(event: React.MouseEvent<HTMLDivElement>, dateKey: string) {
    if ((event.target as HTMLElement).closest("[data-event]")) return;
    const rect = event.currentTarget.getBoundingClientRect();
    const ratio = (event.clientY - rect.top) / rect.height;
    const minutes = snapMinutes(ratio * HOURS.length * 60);
    const clock = clockFromMinutes(CALENDAR_START_HOUR * 60 + minutes);
    const startsAt = zonedLocalToUtc(dateKey, clock).toISOString();
    setBlockDraft({
      startsAt,
      endsAt: addMinutesToIso(startsAt, 60),
      reason: "",
    });
  }

  const heading =
    view === "week"
      ? `${formatDayHeading(days[0]).day} ${formatDayHeading(days[0]).month} – ${formatDayHeading(days[6]).day} ${formatDayHeading(days[6]).month}`
      : `${formatDayHeading(anchor).weekday} ${formatDayHeading(anchor).day} ${formatDayHeading(anchor).month}`;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
        <div>
          <p className="field-label mb-1">Schedule</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">{heading}</h1>
          <p className="mt-1 text-sm text-text-secondary">Maribor · click empty time to block it</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-sharp border border-border-default">
            <button type="button" className="btn-ghost px-3" onClick={() => shift(view === "week" ? -7 : -1)} aria-label="Previous">
              <ChevronIcon />
            </button>
            <button type="button" className="btn-ghost px-3 text-xs uppercase tracking-wider" onClick={() => setAnchor(todayKey())}>
              Today
            </button>
            <button type="button" className="btn-ghost px-3" onClick={() => shift(view === "week" ? 7 : 1)} aria-label="Next">
              <ChevronIcon className="rotate-180" />
            </button>
          </div>
          <div className="flex rounded-sharp border border-border-default">
            <button
              type="button"
              className={`px-3 py-2 text-xs font-semibold uppercase tracking-wider ${view === "day" ? "bg-premium-accent-muted text-premium-accent-light" : "text-text-secondary"}`}
              onClick={() => setView("day")}
            >
              Day
            </button>
            <button
              type="button"
              className={`px-3 py-2 text-xs font-semibold uppercase tracking-wider ${view === "week" ? "bg-premium-accent-muted text-premium-accent-light" : "text-text-secondary"}`}
              onClick={() => {
                setView("week");
                setAnchor(startOfWeek(anchor));
              }}
            >
              Week
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs text-text-muted">
            <input
              type="checkbox"
              className="accent-premium-accent"
              checked={showCancelled}
              onChange={(event) => setShowCancelled(event.target.checked)}
            />
            Show cancelled
          </label>
        </div>
      </div>

      {pendingCount > 0 && (
        <div className="rounded-card border border-warning/30 bg-warning/10 px-4 py-3 text-sm text-warning">
          {pendingCount} pending booking{pendingCount === 1 ? "" : "s"} in this {view}. Confirm them so the slot stays locked in.
        </div>
      )}

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <div className="min-w-[720px]">
            <div
              className="grid border-b border-border-default"
              style={{ gridTemplateColumns: `4.5rem repeat(${days.length}, minmax(0, 1fr))` }}
            >
              <div className="border-r border-border-default" />
              {days.map((dateKey) => {
                const headingParts = formatDayHeading(dateKey);
                const isToday = dateKey === now.dateKey;
                const state = dayStates.get(dateKey) ?? "open";
                const stateLabel =
                  state === "closed"
                    ? "Closed"
                    : state === "blocked"
                      ? "Blocked"
                      : state === "full"
                        ? "Full"
                        : null;
                const stateClass =
                  state === "blocked"
                    ? "bg-premium-graphite/50 text-text-muted"
                    : state === "full"
                      ? "bg-warning/15 text-warning"
                      : state === "closed"
                        ? "opacity-60"
                        : "";
                return (
                  <div
                    key={dateKey}
                    className={`border-r border-border-default px-2 py-3 text-center last:border-r-0 ${isToday ? "bg-premium-accent-muted/40" : ""} ${stateClass}`}
                  >
                    <div className="text-[11px] font-semibold uppercase tracking-[0.14em] text-text-muted">{headingParts.weekday}</div>
                    <div className={`mt-1 text-lg font-semibold ${isToday ? "text-premium-accent-light" : ""}`}>{headingParts.day}</div>
                    {stateLabel && (
                      <div className="mt-1 text-[10px] font-semibold uppercase tracking-[0.12em] text-text-muted">
                        {stateLabel}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>

            <div
              className="relative grid"
              style={{ gridTemplateColumns: `4.5rem repeat(${days.length}, minmax(0, 1fr))`, height: GRID_HEIGHT }}
            >
              <div className="relative border-r border-border-default">
                {HOURS.map((hour) => {
                  const top = (hour - CALENDAR_START_HOUR) * HOUR_PX;
                  return (
                    <div key={hour}>
                      <div className="absolute right-2 -translate-y-1 text-[11px] text-text-muted" style={{ top }}>
                        {clockFromMinutes(hour * 60)}
                      </div>
                      <div className="absolute right-2 -translate-y-1 text-[10px] text-text-disabled" style={{ top: top + HOUR_PX / 2 }}>
                        {clockFromMinutes(hour * 60 + 30)}
                      </div>
                    </div>
                  );
                })}
              </div>
              {days.map((dateKey) => (
                <div
                  key={dateKey}
                  className="relative border-r border-border-default last:border-r-0"
                  style={{ height: GRID_HEIGHT }}
                  onClick={(event) => handleGridClick(event, dateKey)}
                  role="presentation"
                >
                  {HOURS.map((hour) => {
                    const top = (hour - CALENDAR_START_HOUR) * HOUR_PX;
                    return (
                      <div key={hour}>
                        <div
                          className="absolute inset-x-0 border-t border-border-default/80"
                          style={{ top }}
                        />
                        <div
                          className="absolute inset-x-0 border-t border-dashed border-border-default/50"
                          style={{ top: top + HOUR_PX / 2 }}
                        />
                      </div>
                    );
                  })}
                  {blocked.map((slot) => {
                    const box = layoutOnDay(slot.startsAt, slot.endsAt, dateKey);
                    if (!box) return null;
                    return (
                      <button
                        key={`b-${slot.id}`}
                        type="button"
                        data-event="block"
                        className="blocked-hatch absolute inset-x-1 overflow-hidden rounded-sharp border border-premium-graphite text-left"
                        style={{ top: box.top, height: box.height }}
                        onClick={(event) => {
                          event.stopPropagation();
                          setBlockDraft({
                            id: slot.id,
                            startsAt: slot.startsAt,
                            endsAt: slot.endsAt,
                            reason: slot.reason ?? "",
                          });
                        }}
                      >
                        <span className="block px-1.5 py-1 text-[11px] font-medium text-text-muted">
                          Blocked{slot.reason ? ` · ${slot.reason}` : ""}
                        </span>
                      </button>
                    );
                  })}
                  {visibleAppointments.map((appointment) => {
                    const box = layoutOnDay(appointment.startsAt, appointment.endsAt, dateKey);
                    if (!box) return null;
                    const tone =
                      appointment.status === "PENDING"
                        ? "border-warning/60 bg-warning/20"
                        : appointment.status === "CONFIRMED"
                          ? "border-premium-accent/50 bg-premium-accent/20"
                          : appointment.status === "DONE"
                            ? "border-success/40 bg-success/15"
                            : "border-premium-graphite bg-premium-zinc/80";
                    return (
                      <button
                        key={`a-${appointment.id}`}
                        type="button"
                        data-event="appointment"
                        className={`absolute inset-x-1 overflow-hidden rounded-sharp border text-left ${tone}`}
                        style={{ top: box.top, height: box.height }}
                        onClick={(event) => {
                          event.stopPropagation();
                          setSelected(appointment);
                        }}
                      >
                        <div className="px-1.5 py-1">
                          <div className="truncate text-[11px] font-semibold text-text-primary">
                            {formatClock(appointment.startsAt)} {appointment.name}
                          </div>
                          {box.height > 38 && (
                            <div className="truncate text-[11px] text-text-secondary">
                              {serviceName(appointment.serviceCode, services)}
                            </div>
                          )}
                        </div>
                      </button>
                    );
                  })}
                  {dateKey === now.dateKey &&
                    now.minutes >= CALENDAR_START_HOUR * 60 &&
                    now.minutes <= CALENDAR_END_HOUR * 60 && (
                      <div
                        className="pointer-events-none absolute inset-x-0 z-10 border-t-2 border-premium-accent"
                        style={{ top: ((now.minutes - CALENDAR_START_HOUR * 60) / 60) * HOUR_PX }}
                      >
                        <span className="absolute -left-1 -top-1.5 h-3 w-3 rounded-full bg-premium-accent" />
                      </div>
                    )}
                </div>
              ))}
            </div>
          </div>
        </div>
        {loading && (
          <div className="border-t border-border-default px-4 py-3 text-sm text-text-muted">Refreshing calendar…</div>
        )}
        {!loading && visibleAppointments.length === 0 && blocked.length === 0 && (
          <div className="border-t border-border-default px-4 py-6 text-sm text-text-muted">
            No bookings or blocks in this {view}. Empty time is bookable on ashine.si.
          </div>
        )}
      </div>

      {selected && (
        <div className="fixed inset-0 z-50 flex justify-end">
          <button type="button" className="absolute inset-0 bg-black/60" aria-label="Close appointment" onClick={() => setSelected(null)} />
          <aside className="relative z-10 h-full w-full max-w-lg overflow-y-auto border-l border-border-default bg-premium-charcoal p-5 sm:p-6">
            <div className="mb-4 flex items-center justify-between">
              <StatusBadge status={selected.status} />
              <button type="button" className="btn-ghost px-2" onClick={() => setSelected(null)} aria-label="Close">
                <CloseIcon />
              </button>
            </div>
            <AppointmentDetail
              appointment={selected}
              services={services}
              compact
              onChange={(next) => {
                setSelected(next);
                setAppointments((current) => current.map((item) => (item.id === next.id ? next : item)));
              }}
            />
          </aside>
        </div>
      )}

      <BlockSlotModal
        open={blockDraft !== null}
        draft={blockDraft}
        onClose={() => setBlockDraft(null)}
        onSaved={(slot) => {
          setBlocked((current) => {
            const exists = current.some((item) => item.id === slot.id);
            return exists ? current.map((item) => (item.id === slot.id ? slot : item)) : [...current, slot];
          });
        }}
        onDeleted={(id) => setBlocked((current) => current.filter((item) => item.id !== id))}
      />
    </div>
  );
}
