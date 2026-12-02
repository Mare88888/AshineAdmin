"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { actionLabel, canReschedule, categoryLabel, locationLabel, serviceName, statusActions } from "@/lib/labels";
import { formatDuration, formatRange, fromDateTimeLocalValue, minutesBetween, toDateTimeLocalValue } from "@/lib/time";
import { ApiError, type Appointment, type AppointmentStatus, type ServiceOffering } from "@/lib/types";
import { ConfirmDialog } from "./ConfirmDialog";
import { MailIcon, PhoneIcon } from "./Icons";
import { StatusBadge } from "./StatusBadge";
import { useToast } from "./Toast";

type Props = {
  appointment: Appointment;
  services: ServiceOffering[];
  onChange: (next: Appointment) => void;
  compact?: boolean;
};

export function AppointmentDetail({ appointment, services, onChange, compact }: Props) {
  const toast = useToast();
  const [busy, setBusy] = useState<AppointmentStatus | "reschedule" | null>(null);
  const [startsLocal, setStartsLocal] = useState(toDateTimeLocalValue(appointment.startsAt));
  const [confirmCancel, setConfirmCancel] = useState(false);

  const duration = minutesBetween(appointment.startsAt, appointment.endsAt);
  const actions = statusActions(appointment.status);
  const service = serviceName(appointment.serviceCode, services);

  async function changeStatus(status: AppointmentStatus) {
    setBusy(status);
    try {
      const next = await api.appointments.updateStatus(appointment.id, status);
      onChange(next);
      toast.success(`Booking ${status.toLowerCase()}.`);
    } catch (error) {
      toast.error(error instanceof ApiError ? error.message : "Could not update status");
    } finally {
      setBusy(null);
      setConfirmCancel(false);
    }
  }

  const earliestStart = toDateTimeLocalValue(new Date().toISOString());
  const startIsPast = startsLocal < earliestStart;

  async function reschedule() {
    if (startsLocal < toDateTimeLocalValue(new Date().toISOString())) {
      toast.error("Choose a start time that has not already passed.");
      return;
    }
    setBusy("reschedule");
    try {
      const next = await api.appointments.reschedule(appointment.id, fromDateTimeLocalValue(startsLocal));
      onChange(next);
      setStartsLocal(toDateTimeLocalValue(next.startsAt));
      toast.success("Appointment rescheduled.");
    } catch (error) {
      const message =
        error instanceof ApiError && error.code === "SLOT_TAKEN"
          ? "That start time overlaps another booking or blocked slot."
          : error instanceof ApiError
            ? error.message
            : "Could not reschedule";
      toast.error(message);
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="field-label mb-1">Appointment</p>
          <h2 className="text-xl font-semibold tracking-tight">{appointment.name}</h2>
          <p className="mt-1 text-sm text-text-secondary">{formatRange(appointment.startsAt, appointment.endsAt)}</p>
        </div>
        <StatusBadge status={appointment.status} />
      </div>

      <dl className="grid gap-4 sm:grid-cols-2">
        <Field label="When" value={`${formatRange(appointment.startsAt, appointment.endsAt)} · ${formatDuration(duration)}`} />
        <Field label="Service" value={`${service} · ${categoryLabel(appointment.serviceCategory)}`} />
        <Field label="Where" value={locationLabel(appointment.locationType, appointment.distance, appointment.streetAddress)} />
        <Field label="Code" value={appointment.serviceCode} />
      </dl>

      <div className="space-y-2">
        <p className="field-label">Customer</p>
        <div className="panel divide-y divide-border-default">
          <a href={`mailto:${appointment.email}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-premium-zinc">
            <MailIcon className="h-4 w-4 text-premium-accent" />
            <span>{appointment.email}</span>
          </a>
          {appointment.phone ? (
            <a href={`tel:${appointment.phone}`} className="flex items-center gap-3 px-4 py-3 text-sm hover:bg-premium-zinc">
              <PhoneIcon className="h-4 w-4 text-premium-accent" />
              <span>{appointment.phone}</span>
            </a>
          ) : (
            <div className="px-4 py-3 text-sm text-text-muted">No phone number</div>
          )}
        </div>
      </div>

      {appointment.message ? (
        <div>
          <p className="field-label">Message</p>
          <p className="panel whitespace-pre-wrap px-4 py-3 text-sm text-text-secondary">{appointment.message}</p>
        </div>
      ) : null}

      {actions.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {actions.map((status) =>
            status === "CANCELLED" ? (
              <button
                key={status}
                type="button"
                className="btn-danger"
                disabled={busy !== null}
                onClick={() => setConfirmCancel(true)}
              >
                {actionLabel(status)}
              </button>
            ) : (
              <button
                key={status}
                type="button"
                className={status === "CONFIRMED" ? "btn-primary" : "btn-secondary"}
                disabled={busy !== null}
                onClick={() => changeStatus(status)}
              >
                {busy === status ? "Saving…" : actionLabel(status)}
              </button>
            )
          )}
        </div>
      )}

      {canReschedule(appointment.status) && (
        <div className="panel p-4">
          <p className="field-label">Reschedule start</p>
          <div className="flex flex-col gap-2 sm:flex-row">
            <input
              type="datetime-local"
              step={1800}
              min={earliestStart}
              className="field date-picker-dark"
              value={startsLocal}
              onChange={(event) => setStartsLocal(event.target.value)}
            />
            <button type="button" className="btn-secondary shrink-0" disabled={busy !== null || startIsPast} onClick={reschedule}>
              {busy === "reschedule" ? "Moving…" : "Move booking"}
            </button>
          </div>
          <p className="mt-2 text-xs text-text-muted">
            {startIsPast
              ? "Choose a start time that has not already passed."
              : "End time is recalculated from the service duration plus travel buffer. Times are Maribor local time."}
          </p>
        </div>
      )}

      {compact && (
        <Link href={`/appointments/${appointment.id}`} className="btn-ghost px-0 text-premium-accent">
          Open full page →
        </Link>
      )}

      <ConfirmDialog
        open={confirmCancel}
        title="Cancel this booking?"
        body="The customer slot will be freed. This cannot be undone from admin - cancelled bookings stay cancelled."
        confirmLabel="Cancel booking"
        danger
        busy={busy === "CANCELLED"}
        onConfirm={() => changeStatus("CANCELLED")}
        onClose={() => setConfirmCancel(false)}
      />
    </div>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="field-label">{label}</dt>
      <dd className="text-sm text-text-primary">{value}</dd>
    </div>
  );
}
