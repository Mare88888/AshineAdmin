"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useEffect, useState } from "react";
import { login, registerOwner } from "@/lib/api";
import { ApiError } from "@/lib/types";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [mode, setMode] = useState<"loading" | "setup" | "login">("loading");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/auth/setup", { cache: "no-store" })
      .then(async (response) => {
        const data = (await response.json().catch(() => ({}))) as { needsSetup?: boolean; message?: string };
        if (!response.ok) {
          throw new Error(data.message || "Could not reach the booking API");
        }
        if (!cancelled) setMode(data.needsSetup ? "setup" : "login");
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        setError(err instanceof Error ? err.message : "Could not reach the booking API");
        setMode("login");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    if (mode === "setup") {
      if (password.length < 8) {
        setError("Password must be at least 8 characters.");
        return;
      }
      if (password !== confirmPassword) {
        setError("Passwords do not match.");
        return;
      }
    }
    setBusy(true);
    try {
      if (mode === "setup") {
        await registerOwner(email, password);
      } else {
        await login(email, password);
      }
      const from = searchParams.get("from");
      router.replace(from && from.startsWith("/") && !from.startsWith("//") ? from : "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  const setup = mode === "setup";

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/logo.webp" alt="A-Shine" width={72} height={72} className="mb-4 h-16 w-16 rounded-card object-contain" priority />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-premium-accent">A-Shine Mobile Detailing</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">{setup ? "Create the owner account" : "Owner dashboard"}</h1>
          <p className="mt-2 text-sm text-text-secondary">
            {setup
              ? "No admin exists yet. This account becomes the first admin. Later admins join with an invite link."
              : "Sign in to manage bookings, blocked time, and service durations."}
          </p>
        </div>
        <form onSubmit={onSubmit} className="panel space-y-4 p-6">
          {error && (
            <p className="rounded-sharp border border-error/40 bg-error/10 px-3 py-2 text-sm text-error" role="alert">
              {error}
            </p>
          )}
          {mode === "loading" ? (
            <p className="text-sm text-text-muted">Checking the admin account…</p>
          ) : (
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
                  autoComplete={setup ? "new-password" : "current-password"}
                  required
                  minLength={setup ? 8 : undefined}
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </label>
              {setup && (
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
              )}
              <button type="submit" className="btn-primary w-full" disabled={busy}>
                {busy ? "Saving…" : setup ? "Create account" : "Sign in"}
              </button>
            </>
          )}
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-full bg-premium-black" />}>
      <LoginForm />
    </Suspense>
  );
}
