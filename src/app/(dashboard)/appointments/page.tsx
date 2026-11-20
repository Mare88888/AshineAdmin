"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/StatusBadge";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { categoryLabel, locationLabel, serviceName } from "@/lib/labels";
import { addDays, formatClock, formatDateLong, todayKey } from "@/lib/time";
import { ApiError, type Appointment, type AppointmentStatus, type ServiceOffering } from "@/lib/types";

const STATUSES: Array<AppointmentStatus | ""> = ["", "PENDING", "CONFIRMED", "DONE", "CANCELLED"];

export default function AppointmentsPage() {
  const toast = useToast();
  const [from, setFrom] = useState(todayKey);
  const [to, setTo] = useState(addDays(todayKey(), 21));
  const [status, setStatus] = useState<AppointmentStatus | "">("PENDING");
  const [rows, setRows] = useState<Appointment[]>([]);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const [appointments, catalog] = await Promise.all([
        api.appointments.list(from, to, status),
        api.services.list(),
      ]);
      setRows(appointments);
      setServices(catalog);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not load appointments");
    } finally {
      setLoading(false);
    }
  }, [from, to, status, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  const sorted = useMemo(() => {
    const rank: Record<string, number> = { PENDING: 0, CONFIRMED: 1, DONE: 2, CANCELLED: 3 };
    return [...rows].sort((a, b) => {
      const statusDiff = (rank[a.status] ?? 9) - (rank[b.status] ?? 9);
      if (statusDiff !== 0 && !status) return statusDiff;
      return new Date(a.startsAt).getTime() - new Date(b.startsAt).getTime();
    });
  }, [rows, status]);

  return (
    <div className="space-y-6">
      <div>
        <p className="field-label mb-1">Bookings</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Appointments</h1>
        <p className="mt-1 text-sm text-text-secondary">Filter by date and status. Open a row for confirm, cancel, done, or reschedule.</p>
      </div>

      <div className="panel grid gap-3 p-4 sm:grid-cols-4">
        <label>
          <span className="field-label">From</span>
          <input type="date" className="field date-picker-dark" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          <span className="field-label">To</span>
          <input type="date" className="field date-picker-dark" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <label>
          <span className="field-label">Status</span>
          <select className="field" value={status} onChange={(e) => setStatus(e.target.value as AppointmentStatus | "")}>
            <option value="">All</option>
            {STATUSES.filter(Boolean).map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <button type="button" className="btn-secondary w-full" onClick={() => void load()} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
      </div>

      <div className="panel overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[720px] text-left text-sm">
            <thead className="border-b border-border-default text-[11px] uppercase tracking-[0.12em] text-text-muted">
              <tr>
                <th className="px-4 py-3 font-semibold">When</th>
                <th className="px-4 py-3 font-semibold">Customer</th>
                <th className="px-4 py-3 font-semibold">Service</th>
                <th className="px-4 py-3 font-semibold">Where</th>
                <th className="px-4 py-3 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {sorted.map((row) => (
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
        {!loading && sorted.length === 0 && (
          <div className="px-4 py-8 text-center text-sm text-text-muted">No appointments in this range.</div>
        )}
      </div>
    </div>
  );
}
