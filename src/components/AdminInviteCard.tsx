"use client";

import { useState } from "react";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { ApiError } from "@/lib/types";

export function AdminInviteCard() {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);

  async function createInvite() {
    setBusy(true);
    try {
      const created = await api.invites.create();
      setLink(`${window.location.origin}/invite/${created.token}`);
      setExpiresAt(created.expiresAt);
      toast.success("Invite link created.");
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not create an invite");
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      toast.success("Link copied.");
    } catch {
      toast.error("Select the link and copy it.");
    }
  }

  const expiryLabel = expiresAt
    ? new Date(expiresAt).toLocaleString("en-GB", {
        timeZone: "Europe/Ljubljana",
        dateStyle: "medium",
        timeStyle: "short",
      })
    : null;

  return (
    <section className="panel p-5">
      <h2 className="text-lg font-semibold">Invite an admin</h2>
      <p className="mt-1 text-sm text-text-secondary">
        Create a one-time link. The person opens it, chooses an email and password, and becomes an admin. The link works once and expires after 7 days.
      </p>
      <button type="button" className="btn-primary mt-4" onClick={() => void createInvite()} disabled={busy}>
        {busy ? "Creating…" : "Create invite link"}
      </button>
      {link && (
        <div className="mt-4 space-y-2">
          <input className="field" readOnly value={link} onFocus={(event) => event.currentTarget.select()} />
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <button type="button" className="btn-secondary" onClick={() => void copyLink()}>
              Copy link
            </button>
            {expiryLabel && <p className="text-xs text-text-muted">Expires {expiryLabel}</p>}
          </div>
        </div>
      )}
    </section>
  );
}
