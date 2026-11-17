"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { BUSINESS_CLOSE_HOUR, BUSINESS_OPEN_HOUR, clockFromMinutes, fromDateTimeLocalValue, toDateTimeLocalValue } from "@/lib/time";
import { ApiError, type BlockedSlot } from "@/lib/types";
import { CloseIcon } from "./Icons";
import { useToast } from "./Toast";

type Draft = {
  id?: number;
  startsAt: string;
  endsAt: string;
  reason: string;
};

type Props = {
  open: boolean;
  draft: Draft | null;
  onClose: () => void;
  onSaved: (slot: BlockedSlot) => void;
  onDeleted?: (id: number) => void;
};

export function BlockSlotModal({ open, draft, onClose, onSaved, onDeleted }: Props) {
  const toast = useToast();
  const [startsLocal, setStartsLocal] = useState("");
  const [endsLocal, setEndsLocal] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    if (!open || !draft) return;
    setStartsLocal(toDateTimeLocalValue(draft.startsAt));
    setEndsLocal(toDateTimeLocalValue(draft.endsAt));
    setReason(draft.reason ?? "");
  }, [open, draft]);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy && !deleting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, deleting, onClose]);

  if (!open || !draft) return null;
  const current = draft;

  function applyAllDay() {
    const date = startsLocal.slice(0, 10);
    if (!date) return;
    setStartsLocal(`${date}T${clockFromMinutes(BUSINESS_OPEN_HOUR * 60)}`);
    setEndsLocal(`${date}T${clockFromMinutes(BUSINESS_CLOSE_HOUR * 60)}`);
  }

  async function save() {
    setBusy(true);
    try {
      const payload = {
        startsAt: fromDateTimeLocalValue(startsLocal),
        endsAt: fromDateTimeLocalValue(endsLocal),
        reason: reason.trim() || undefined,
      };
      const saved = current.id
        ? await api.blockedSlots.update(current.id, payload)
        : await api.blockedSlots.create(payload);
      onSaved(saved);
      toast.success(current.id ? "Blocked time updated." : "Time blocked.");
      onClose();
    } catch (error) {
      const message =
        error instanceof ApiError && error.code === "SLOT_TAKEN"
          ? "That range overlaps an existing appointment."
          : error instanceof ApiError
            ? error.message
            : "Could not save blocked time";
      toast.error(message);
    } finally {
      setBusy(false);
    }
  }

  async function remove() {
    if (!current.id || !onDeleted) return;
    setDeleting(true);
    try {
      await api.blockedSlots.remove(current.id);
      onDeleted(current.id);
      toast.success("Blocked time removed.");
      onClose();
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not delete blocked time");
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center p-4">
      <button type="button" className="absolute inset-0 bg-black/70" onClick={onClose} aria-label="Close" />
      <div role="dialog" aria-modal="true" aria-labelledby="block-title" className="panel relative z-10 w-full max-w-lg p-5">
        <div className="mb-4 flex items-start justify-between gap-3">
          <div>
            <p className="field-label mb-1">Calendar</p>
            <h2 id="block-title" className="text-lg font-semibold">
              {current.id ? "Edit blocked time" : "Block time"}
            </h2>
          </div>
          <button type="button" className="btn-ghost px-2 py-1" onClick={onClose} aria-label="Close">
            <CloseIcon />
          </button>
        </div>

        <div className="space-y-4">
          <label className="block">
            <span className="field-label">Starts</span>
            <input type="datetime-local" step={1800} className="field date-picker-dark" value={startsLocal} onChange={(e) => setStartsLocal(e.target.value)} />
          </label>
          <label className="block">
            <span className="field-label">Ends</span>
            <input type="datetime-local" step={1800} className="field date-picker-dark" value={endsLocal} onChange={(e) => setEndsLocal(e.target.value)} />
          </label>
          <label className="block">
            <span className="field-label">Reason (optional)</span>
            <input
              className="field"
              maxLength={255}
              placeholder="Travel, vacation, shop closed…"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
            />
          </label>
          <button type="button" className="btn-ghost px-0" onClick={applyAllDay}>
            Block business hours (08:00–18:00)
          </button>
        </div>

        <div className="mt-6 flex flex-wrap justify-end gap-2">
          {current.id && onDeleted && (
            <button type="button" className="btn-danger mr-auto" onClick={remove} disabled={busy || deleting}>
              {deleting ? "Removing…" : "Remove block"}
            </button>
          )}
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy || deleting}>
            Close
          </button>
          <button type="button" className="btn-primary" onClick={save} disabled={busy || deleting}>
            {busy ? "Saving…" : current.id ? "Save block" : "Block time"}
          </button>
        </div>
      </div>
    </div>
  );
}
