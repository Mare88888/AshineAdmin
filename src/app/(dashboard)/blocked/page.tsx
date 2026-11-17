"use client";

import { useCallback, useEffect, useState } from "react";
import { BlockSlotModal } from "@/components/BlockSlotModal";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { addDays, addMinutesToIso, formatRange, todayKey, zonedLocalToUtc } from "@/lib/time";
import { ApiError, type BlockedSlot } from "@/lib/types";

type Draft = { id?: number; startsAt: string; endsAt: string; reason: string };

export default function BlockedPage() {
  const toast = useToast();
  const [from, setFrom] = useState(todayKey);
  const [to, setTo] = useState(addDays(todayKey(), 60));
  const [rows, setRows] = useState<BlockedSlot[]>([]);
  const [loading, setLoading] = useState(true);
  const [draft, setDraft] = useState<Draft | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await api.blockedSlots.list(from, to));
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not load blocked time");
    } finally {
      setLoading(false);
    }
  }, [from, to, toast]);

  useEffect(() => {
    void load();
  }, [load]);

  function openCreate() {
    const startsAt = zonedLocalToUtc(todayKey(), "08:00").toISOString();
    setDraft({ startsAt, endsAt: addMinutesToIso(startsAt, 60), reason: "" });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="field-label mb-1">Availability</p>
          <h1 className="text-2xl font-semibold tracking-tight sm:text-3xl">Blocked time</h1>
          <p className="mt-1 text-sm text-text-secondary">Vacation, travel, or shop-closed ranges. These cannot overlap live bookings.</p>
        </div>
        <button type="button" className="btn-primary" onClick={openCreate}>
          Block time
        </button>
      </div>

      <div className="panel grid gap-3 p-4 sm:grid-cols-3">
        <label>
          <span className="field-label">From</span>
          <input type="date" className="field date-picker-dark" value={from} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          <span className="field-label">To</span>
          <input type="date" className="field date-picker-dark" value={to} onChange={(e) => setTo(e.target.value)} />
        </label>
        <div className="flex items-end">
          <button type="button" className="btn-secondary w-full" onClick={() => void load()} disabled={loading}>
            {loading ? "Loading…" : "Refresh"}
          </button>
        </div>
      </div>

      <div className="space-y-2">
        {rows.map((slot) => (
          <button
            key={slot.id}
            type="button"
            className="panel flex w-full items-center justify-between gap-4 px-4 py-3 text-left hover:border-premium-accent/40"
            onClick={() =>
              setDraft({
                id: slot.id,
                startsAt: slot.startsAt,
                endsAt: slot.endsAt,
                reason: slot.reason ?? "",
              })
            }
          >
            <div>
              <div className="text-sm font-medium">{formatRange(slot.startsAt, slot.endsAt)}</div>
              <div className="text-xs text-text-muted">{slot.reason || "No reason"}</div>
            </div>
            <span className="text-xs uppercase tracking-wider text-text-muted">Edit</span>
          </button>
        ))}
        {!loading && rows.length === 0 && (
          <div className="panel px-4 py-8 text-center text-sm text-text-muted">No blocked ranges in this window.</div>
        )}
      </div>

      <BlockSlotModal
        open={draft !== null}
        draft={draft}
        onClose={() => setDraft(null)}
        onSaved={() => void load()}
        onDeleted={() => void load()}
      />
    </div>
  );
}
