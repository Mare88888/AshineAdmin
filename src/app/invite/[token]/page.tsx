"use client";

import Image from "next/image";
import { useParams, useRouter } from "next/navigation";
import { FormEvent, useEffect, useState } from "react";
import { acceptInvite, fetchInvite } from "@/lib/api";
import { ApiError } from "@/lib/types";

export default function InvitePage() {
  const router = useRouter();
  const params = useParams<{ token: string }>();
  const token = decodeURIComponent(params.token ?? "");
  const [ready, setReady] = useState(false);
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchInvite(token)
      .then((invite) => {
        if (cancelled) return;
        setExpiresAt(invite.expiresAt);
        setReady(true);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof ApiError ? err.message : "This invite link is not valid");
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }
    setBusy(true);
    try {
      await acceptInvite(token, email, password);
      router.replace("/");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not create the admin account");
      setBusy(false);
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
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/logo.webp" alt="A-Shine" width={72} height={72} className="mb-4 h-16 w-16 rounded-card object-contain" priority />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-premium-accent">A-Shine Mobile Detailing</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Join as an admin</h1>
          <p className="mt-2 text-sm text-text-secondary">
            {expiryLabel ? `This link works once and expires ${expiryLabel}.` : "Choose the email and password you will use to sign in."}
          </p>
        </div>
        <form onSubmit={onSubmit} className="panel space-y-4 p-6">
          {error && (
            <p className="rounded-sharp border border-error/40 bg-error/10 px-3 py-2 text-sm text-error" role="alert">
              {error}
            </p>
          )}
          {!ready && !error && <p className="text-sm text-text-muted">Checking the invite…</p>}
          {ready && (
            <>
              <label className="block">
                <span className="field-label">Email</span>
                <input
                  className="field"
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                />
              </label>
              <label className="block">
                <span className="field-label">Password</span>
                <input
                  className="field"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              <label className="block">
                <span className="field-label">Confirm password</span>
                <input
                  className="field"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={8}
                  value={confirmPassword}
                  onChange={(event) => setConfirmPassword(event.target.value)}
                />
              </label>
              <button type="submit" className="btn-primary w-full" disabled={busy}>
                {busy ? "Creating account…" : "Create admin account"}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}
