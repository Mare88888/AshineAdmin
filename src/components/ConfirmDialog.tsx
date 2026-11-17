"use client";

import { useEffect } from "react";
import { CloseIcon } from "./Icons";

type Props = {
  open: boolean;
  title: string;
  body: string;
  confirmLabel: string;
  danger?: boolean;
  busy?: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  danger,
  busy,
  onConfirm,
  onClose,
}: Props) {
  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !busy) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, busy, onClose]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <button type="button" className="absolute inset-0 bg-black/70" onClick={busy ? undefined : onClose} aria-label="Close dialog" />
      <div role="dialog" aria-modal="true" aria-labelledby="confirm-title" className="panel relative z-10 w-full max-w-md p-5">
        <div className="mb-3 flex items-start justify-between gap-3">
          <h2 id="confirm-title" className="text-lg font-semibold">
            {title}
          </h2>
          <button type="button" className="btn-ghost px-2 py-1" onClick={onClose} disabled={busy} aria-label="Close">
            <CloseIcon />
          </button>
        </div>
        <p className="text-sm text-text-secondary">{body}</p>
        <div className="mt-5 flex justify-end gap-2">
          <button type="button" className="btn-secondary" onClick={onClose} disabled={busy}>
            Keep
          </button>
          <button type="button" className={danger ? "btn-danger" : "btn-primary"} onClick={onConfirm} disabled={busy}>
            {busy ? "Working…" : confirmLabel}
          </button>
        </div>
      </div>
    </div>
  );
}
