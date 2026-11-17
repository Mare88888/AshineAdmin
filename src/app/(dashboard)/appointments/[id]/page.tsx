"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { AppointmentDetail } from "@/components/AppointmentDetail";
import { useToast } from "@/components/Toast";
import { api } from "@/lib/api";
import { ApiError, type Appointment, type ServiceOffering } from "@/lib/types";

export default function AppointmentPage() {
  const params = useParams<{ id: string }>();
  const toast = useToast();
  const id = Number(params.id);
  const [appointment, setAppointment] = useState<Appointment | null>(null);
  const [services, setServices] = useState<ServiceOffering[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!Number.isFinite(id)) {
      setError("Invalid appointment");
      return;
    }
    let cancelled = false;
    Promise.all([api.appointments.get(id), api.services.list()])
      .then(([next, catalog]) => {
        if (cancelled) return;
        setAppointment(next);
        setServices(catalog);
      })
      .catch((err) => {
        if (cancelled) return;
        const message = err instanceof ApiError ? err.message : "Could not load appointment";
        setError(message);
        toast.error(message);
      });
    return () => {
      cancelled = true;
    };
  }, [id, toast]);

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <Link href="/appointments" className="text-sm text-text-muted hover:text-premium-accent">
        ← Appointments
      </Link>
      {error && <p className="rounded-card border border-error/40 bg-error/10 px-4 py-3 text-sm text-error">{error}</p>}
      {!appointment && !error && <p className="text-sm text-text-muted">Loading appointment…</p>}
      {appointment && (
        <div className="panel p-5 sm:p-6">
          <AppointmentDetail appointment={appointment} services={services} onChange={setAppointment} />
        </div>
      )}
    </div>
  );
}
