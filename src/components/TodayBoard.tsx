"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { phoneHref, placeFor, serviceName } from "@/lib/labels";
import { formatClock, formatDateLong, formatDuration, minutesBetween, todayKey, zonedLocalToUtc } from "@/lib/time";
import { ApiError, type Appointment, type BlockedSlot, type ServiceOffering } from "@/lib/types";
import { StatusBadge } from "./StatusBadge";

function pickNext(jobs: Appointment[], now: number): Appointment | null {
  const open = jobs.filter((job) => job.status === "PENDING" || job.status === "CONFIRMED");
  const current = open.find((job) => {
    const start = new Date(job.startsAt).getTime();
    const end = new Date(job.endsAt).getTime();
    return start <= now && now < end;
  });
  if (current) return current;
  return (
    open
      .filter((job) => new Date(job.startsAt).getTime() > now)
      .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime())[0] ?? null
  );
}

export function TodayBoard() {
  const toast = useToast();
  const [day] = useState(todayKey);
  const [jobs, setJobs] = useState<Appointment[]>([]);
  const [blocked, setBlocked] = useState<BlockedSlot[]>([]);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [now, setNow] = useState(() => Date.now());

  const load = useCallback(
    async (quiet = false) => {
      if (!quiet) setLoading(true);
      try {
        const [appointments, blocks, catalog] = await Promise.all([
          api.appointments.list(day, day),
          api.blockedSlots.list(day, day),
          api.services.list(),
        ]);
        setJobs(appointments);
        setBlocked(blocks);
        setServices(catalog);
      } catch (error) {
        toast.error(error instanceof ApiError ? error.message : "Could not load today");
      } finally {
        if (!quiet) setLoading(false);
      }
    },
    [day, toast]
  );

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    const id = window.setInterval(() => setNow(Date.now()), 60_000);
    return () => window.clearInterval(id);
  }, []);

  useEffect(() => {
    function onVisible() {
      if (document.visibilityState === "visible") {
        setNow(Date.now());
        void load(true);
      }
    }
    document.addEventListener("visibilitychange", onVisible);
    return () => document.removeEventListener("visibilitychange", onVisible);
  }, [load]);

  const active = useMemo(
    () =>
      jobs
        .filter((job) => job.status !== "CANCELLED")
        .sort((a, b) => new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime()),
    [jobs]
  );
  const next = pickNext(active, now);
  const earlier = active.filter((job) => next && job.id !== next.id && new Date(job.startsAt) < new Date(next.startsAt));
  const later = active.filter((job) => next && job.id !== next.id && new Date(job.startsAt) >= new Date(next.startsAt));
  const pendingCount = active.filter((job) => job.status === "PENDING").length;
  const nextIsNow = next != null && new Date(next.startsAt).getTime() <= now && now < new Date(next.endsAt).getTime();

  async function confirm(job: Appointment) {
    setConfirmingId(job.id);
    try {
      const updated = await api.appointments.updateStatus(job.id, "CONFIRMED");
      setJobs((current) => current.map((item) => (item.id === job.id ? updated : item)));
      toast.success(`${job.name} confirmed.`);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not confirm");
    } finally {
      setConfirmingId(null);
    }
  }

  return (
    <div className="mx-auto max-w-lg space-y-5">
      <div>
        <p className="field-label mb-1">Today</p>
        <h1 className="text-2xl font-semibold tracking-tight">{formatDateLong(zonedLocalToUtc(day, "12:00"))}</h1>
        <p className="mt-1 text-sm text-text-secondary">
          {loading
            ? "Loading the day…"
            : active.length === 0
              ? "No jobs booked."
              : `${active.length} job${active.length === 1 ? "" : "s"}${pendingCount ? ` · ${pendingCount} to confirm` : ""}`}
        </p>
      </div>

      {loading ? (
        <div className="panel p-6 text-sm text-text-secondary">Loading today’s jobs…</div>
      ) : (
        <>
          {next ? (
            <JobCard
              job={next}
              services={services}
              emphasis
              label={nextIsNow ? "Now" : "Next"}
              confirming={confirmingId === next.id}
              onConfirm={() => confirm(next)}
            />
          ) : (
            <div className="panel p-6">
              <h2 className="text-lg font-semibold">Nothing left today</h2>
              <p className="mt-1 text-sm text-text-secondary">
                {active.length === 0 ? "The day is clear." : "Every job is marked done."}
              </p>
              <Link href="/calendar" className="btn-secondary mt-4 w-full">
                Open the week
              </Link>
            </div>
          )}

          {later.length > 0 && (
            <section className="space-y-3">
              <h2 className="field-label">Later</h2>
              {later.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  services={services}
                  confirming={confirmingId === job.id}
                  onConfirm={() => confirm(job)}
                />
              ))}
            </section>
          )}

          {!next && active.length > 0 && (
            <section className="space-y-3">
              <h2 className="field-label">Finished</h2>
              {active.map((job) => (
                <JobCard key={job.id} job={job} services={services} confirming={false} onConfirm={() => confirm(job)} />
              ))}
            </section>
          )}

          {earlier.length > 0 && (
            <section className="space-y-3">
              <h2 className="field-label">Earlier</h2>
              {earlier.map((job) => (
                <JobCard
                  key={job.id}
                  job={job}
                  services={services}
                  confirming={confirmingId === job.id}
                  onConfirm={() => confirm(job)}
                />
              ))}
            </section>
          )}

          {blocked.length > 0 && (
            <section className="space-y-2">
              <h2 className="field-label">Blocked</h2>
              {blocked.map((slot) => (
                <div key={slot.id} className="panel blocked-hatch px-4 py-3 text-sm">
                  <p className="font-medium">
                    {formatClock(slot.startsAt)}–{formatClock(slot.endsAt)}
                  </p>
                  <p className="text-text-secondary">{slot.reason?.trim() || "Unavailable"}</p>
                </div>
              ))}
            </section>
          )}
        </>
      )}
    </div>
  );
}

function JobCard({
  job,
  services,
  emphasis = false,
  label,
  confirming,
  onConfirm,
}: {
  job: Appointment;
  services: ServiceOffering[];
  emphasis?: boolean;
  label?: string;
  confirming: boolean;
  onConfirm: () => void;
}) {
  const place = placeFor(job);
  const minutes = minutesBetween(job.startsAt, job.endsAt);

  return (
    <article className={`panel p-4 ${emphasis ? "border-premium-accent/50 shadow-accent-glow-sm" : ""}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          {label && (
            <p className="mb-1 text-[11px] font-semibold uppercase tracking-[0.12em] text-premium-accent-light">{label}</p>
          )}
          <p className={`font-semibold tracking-tight ${emphasis ? "text-3xl" : "text-xl"}`}>
            {formatClock(job.startsAt)}
            <span className="text-base font-medium text-text-secondary">–{formatClock(job.endsAt)}</span>
          </p>
          <p className="mt-0.5 text-xs text-text-muted">{formatDuration(minutes)}</p>
        </div>
        <StatusBadge status={job.status} />
      </div>

      <h3 className={`mt-3 font-semibold ${emphasis ? "text-xl" : "text-base"}`}>{job.name}</h3>
      <p className="text-sm text-text-secondary">
        {serviceName(job.serviceCode, services)}
        {job.carType ? ` · ${job.carType}` : ""}
      </p>

      <div className="mt-3 rounded-sharp bg-premium-slate px-3 py-3">
        <p className="text-sm font-semibold">{place.heading}</p>
        <p className="mt-0.5 text-sm text-text-secondary">{place.detail}</p>
        {job.message?.trim() && (
          <p className="mt-2 whitespace-pre-wrap text-sm text-text-primary">{job.message.trim()}</p>
        )}
      </div>

      <div className="mt-3 grid grid-cols-2 gap-2">
        {job.phone ? (
          <a className="btn-secondary min-h-12 w-full" href={phoneHref(job.phone)}>
            Call
          </a>
        ) : (
          <span className="btn-secondary min-h-12 w-full pointer-events-none opacity-50">No phone</span>
        )}
        {place.mapsUrl ? (
          <a className="btn-secondary min-h-12 w-full" href={place.mapsUrl} target="_blank" rel="noopener noreferrer">
            Maps
          </a>
        ) : (
          <span className="btn-secondary min-h-12 w-full pointer-events-none opacity-50">No address</span>
        )}
      </div>

      {job.status === "PENDING" && (
        <button type="button" className="btn-primary mt-2 min-h-12 w-full text-base" onClick={onConfirm} disabled={confirming}>
          {confirming ? "Confirming…" : "Confirm"}
        </button>
      )}

      <Link href={`/appointments/${job.id}`} className="btn-ghost mt-1 w-full">
        Details
      </Link>
    </article>
  );
}
