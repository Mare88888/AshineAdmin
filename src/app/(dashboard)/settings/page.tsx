"use client";

import { FormEvent, useEffect, useState } from "react";
import { AdminInviteCard } from "@/components/AdminInviteCard";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { formatDuration } from "@/lib/time";
import { ApiError, type ServiceOffering } from "@/lib/types";

export default function SettingsPage() {
  const toast = useToast();
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [durations, setDurations] = useState<Record<string, string>>({});
  const [buffer, setBuffer] = useState("15");
  const [loading, setLoading] = useState(true);
  const [savingCode, setSavingCode] = useState<string | null>(null);
  const [savingBuffer, setSavingBuffer] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([api.services.list(), api.settings.get()])
      .then(([catalog, settings]) => {
        if (cancelled) return;
        setServices(catalog);
        setDurations(Object.fromEntries(catalog.map((item) => [item.code, String(item.durationMinutes)])));
        setBuffer(String(settings.bufferMinutes));
      })
      .catch((error) => {
        toast.error(error instanceof ApiError ? error.message : "Could not load settings");
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [toast]);

  async function saveDuration(code: string) {
    const minutes = Number(durations[code]);
    if (!Number.isInteger(minutes) || minutes < 1 || minutes > 480) {
      toast.error("Duration must be between 1 and 480 minutes.");
      return;
    }
    setSavingCode(code);
    try {
      const updated = await api.services.updateDuration(code, minutes);
      setServices((current) => current.map((item) => (item.code === code ? updated : item)));
      toast.success(`${updated.nameEn} duration saved.`);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not save duration");
    } finally {
      setSavingCode(null);
    }
  }

  async function saveBuffer(event: FormEvent) {
    event.preventDefault();
    const minutes = Number(buffer);
    if (!Number.isInteger(minutes) || minutes < 0 || minutes > 180) {
      toast.error("Buffer must be between 0 and 180 minutes.");
      return;
    }
    setSavingBuffer(true);
    try {
      const updated = await api.settings.updateBuffer(minutes);
      setBuffer(String(updated.bufferMinutes));
      toast.success("Travel buffer saved.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not save buffer");
    } finally {
      setSavingBuffer(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="field-label mb-1">Catalog</p>
        <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Settings</h1>
        <p className="mt-1 text-sm text-text-secondary">
          Durations and buffer apply to new bookings and availability. Existing appointment end times stay as stored.
        </p>
      </div>

      <AdminInviteCard />

      <form onSubmit={saveBuffer} className="panel p-5">
        <h2 className="text-lg font-semibold">Travel / cleanup buffer</h2>
        <p className="mt-1 text-sm text-text-secondary">
          Extra minutes added after each job so the next public slot cannot start immediately.
        </p>
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <input
            type="number"
            min={0}
            max={180}
            className="field sm:max-w-[10rem]"
            value={buffer}
            onChange={(event) => setBuffer(event.target.value)}
            disabled={loading}
          />
          <button type="submit" className="btn-primary sm:w-auto" disabled={savingBuffer || loading}>
            {savingBuffer ? "Saving…" : "Save buffer"}
          </button>
        </div>
      </form>

      <div className="space-y-2">
        <h2 className="text-lg font-semibold">Service durations</h2>
        {services.map((service) => (
          <div key={service.code} className="panel flex flex-col gap-3 p-4 sm:flex-row sm:items-center">
            <div className="min-w-0 flex-1">
              <div className="font-medium">{service.nameEn}</div>
              <div className="text-xs text-text-muted">
                {service.code} · {service.nameSl} · currently {formatDuration(service.durationMinutes)}
                {service.active ? "" : " · inactive"}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <input
                type="number"
                min={1}
                max={480}
                className="field w-28"
                value={durations[service.code] ?? ""}
                onChange={(event) => setDurations((current) => ({ ...current, [service.code]: event.target.value }))}
                disabled={loading}
              />
              <span className="text-xs text-text-muted">min</span>
              <button
                type="button"
                className="btn-secondary"
                disabled={savingCode === service.code || loading}
                onClick={() => void saveDuration(service.code)}
              >
                {savingCode === service.code ? "Saving…" : "Save"}
              </button>
            </div>
          </div>
        ))}
        {loading && <p className="text-sm text-text-muted">Loading catalog…</p>}
      </div>
    </div>
  );
}
