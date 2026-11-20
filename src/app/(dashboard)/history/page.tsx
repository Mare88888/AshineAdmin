"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DownloadIcon } from "@/components/Icons";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { appointmentsToCsv, downloadCsv } from "@/lib/csv";
import { categoryLabel, locationLabel, serviceName, STATUS_LABEL } from "@/lib/labels";
import { formatClock, formatDateLong, toDateKey } from "@/lib/time";
import { ApiError, type Appointment, type AppointmentStatus, type ServiceOffering } from "@/lib/types";

const STATUSES: AppointmentStatus[] = ["PENDING", "CONFIRMED", "DONE", "CANCELLED"];

export default function HistoryPage() {
  const toast = useToast();
  const [rows, setRows] = useState<Appointment[]>([]);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<AppointmentStatus | "">("");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [appointments, catalog] = await Promise.all([api.appointments.list(), api.services.list()]);
      setRows(appointments);
      setServices(catalog);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not load history");
    } finally {
      setLoading(false);
    }
  }, [toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const filtered = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return [...rows]
      .filter((row) => {
        if (status && row.status !== status) return false;
        const day = toDateKey(row.startsAt);
        if (from && day < from) return false;
        if (to && day > to) return false;
        if (!needle) return true;
        const haystack = [
          row.name,
          row.email,
          row.phone,
          row.serviceCode,
          serviceName(row.serviceCode, services),
          row.message,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        return haystack.includes(needle);
      })
      .sort((a, b) => new Date(b.startsAt).getTime() - new Date(a.startsAt).getTime());
  }, [rows, query, status, from, to, services]);

  const counts = useMemo(() => {
    const next = { total: filtered.length, PENDING: 0, CONFIRMED: 0, DONE: 0, CANCELLED: 0 };
    for (const row of filtered) next[row.status] += 1;
    return next;
  }, [filtered]);

  function exportCsv() {
    if (filtered.length === 0) {
      toast.error("Nothing to export for the current filters.");
      return;
    }
    downloadCsv(appointmentsToCsv(filtered, services));
    toast.success(`Exported ${filtered.length} booking${filtered.length === 1 ? "" : "s"}.`);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="field-label mb-1">Archive</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">History</h1>
          <p className="mt-1 text-sm text-text-secondary">
            Every booking request is stored here - name, contact, package, time, and whether it was done. Export a CSV for inspection.
          </p>
        </div>
        <button type="button" className="btn-primary" onClick={exportCsv} disabled={loading || filtered.length === 0}>
          <DownloadIcon />
          Export CSV
        </button>
      </div>

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
        <Stat label="Shown" value={counts.total} />
        <Stat label="Pending" value={counts.PENDING} />
        <Stat label="Confirmed" value={counts.CONFIRMED} />
        <Stat label="Done" value={counts.DONE} />
        <Stat label="Cancelled" value={counts.CANCELLED} />
      </div>

      <div className="panel grid gap-3 p-4 lg:grid-cols-5">
        <label className="lg:col-span-2">
          <span className="field-label">Search</span>
          <input
            className="field"
            placeholder="Name, email, phone, package…"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </label>
        <label>
          <span className="field-label">Status</span>
          <select className="field" value={status} onChange={(event) => setStatus(event.target.value as AppointmentStatus | "")}>
            <option value="">All</option>
            {STATUSES.map((value) => (
              <option key={value} value={value}>
                {STATUS_LABEL[value]}
              </option>
            ))}
          </select>
        </label>
        <label>
          <span className="field-label">From</span>
          <input type="date" className="field date-picker-dark" value={from} onChange={(event) => setFrom(event.target.value)} />
        </label>
        <label>
          <span className="field-label">To</span>
          <input type="date" className="field date-picker-dark" value={to} onChange={(event) => setTo(event.target.value)} />
        </label>
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[960px] text-left text-sm">
            <thead className="border-b border-border-default text-[11px] uppercase tracking-[0.12em] text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Package</th>
                <th className="px-4 py-3 font-semibold">Where</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((row) => (
                <tr key={row.id} className="border-b border-border-default/80 last:border-0 hover:bg-premium-zinc/60">
                  <td className="px-4 py-3">
                    <Link href={`/appointments/${row.id}`} className="font-medium hover:text-premium-accent">
                      {formatDateLong(row.startsAt)}
                    </Link>
                    <div className="text-xs text-text-muted">
                      {formatClock(row.startsAt)}–{formatClock(row.endsAt)}
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <div>{row.name}</div>
                    <div className="text-xs text-text-muted">{row.email}</div>
                    {row.phone ? <div className="text-xs text-text-muted">{row.phone}</div> : null}
                  </td>
                  <td className="px-4 py-3">
                    <div>{serviceName(row.serviceCode, services)}</div>
                    <div className="text-xs text-text-muted">{categoryLabel(row.serviceCategory)}</div>
                  </td>
                  <td className="px-4 py-3 text-text-secondary">{locationLabel(row.locationType, row.distance, row.streetAddress)}</td>
                  <td className="px-4 py-3">
                    <StatusBadge status={row.status} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {loading && <div className="px-4 py-6 text-sm text-text-muted">Loading history…</div>}
        {!loading && filtered.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-text-muted">
            {rows.length === 0 ? "No booking requests stored yet." : "No rows match these filters."}
          </div>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="panel px-4 py-3">
      <div className="field-label mb-1">{label}</div>
      <div className="text-xl font-semibold tabular-nums">{value}</div>
    </div>
  );
}
