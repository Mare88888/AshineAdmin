"use client";

import Image from "next/image";
import { useRouter, useSearchParams } from "next/navigation";
import { FormEvent, Suspense, useState } from "react";
import { login } from "@/lib/api";
import { ApiError } from "@/lib/types";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function onSubmit(event: FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    try {
      await login(email, password);
      const from = searchParams.get("from");
      router.replace(from && from.startsWith("/") ? from : "/");
      router.refresh();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Could not sign in");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex min-h-full items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <Image src="/logo.webp" alt="A-Shine" width={72} height={72} className="mb-4 h-16 w-16 rounded-card object-contain" priority />
          <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-premium-accent">A-Shine Mobile Detailing</p>
          <h1 className="mt-2 text-2xl font-semibold tracking-tight">Owner dashboard</h1>
          <p className="mt-2 text-sm text-text-secondary">Sign in to manage bookings, blocked time, and service durations.</p>
        </div>
        <form onSubmit={onSubmit} className="panel space-y-4 p-6">
          {error && (
            <p className="rounded-sharp border border-error/40 bg-error/10 px-3 py-2 text-sm text-error" role="alert">
              {error}
            </p>
          )}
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
              autoComplete="current-password"
              required
              value={password}
              onChange={(event) => setPassword(event.target.value)}
            />
          </label>
          <button type="submit" className="btn-primary w-full" disabled={busy}>
            {busy ? "Signing in…" : "Sign in"}
          </button>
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
