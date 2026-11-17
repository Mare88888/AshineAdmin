import { STATUS_LABEL } from "@/lib/labels";
import type { AppointmentStatus } from "@/lib/types";

const TONE: Record<AppointmentStatus, string> = {
  PENDING: "bg-warning/15 text-warning border-warning/30",
  CONFIRMED: "bg-premium-accent-muted text-premium-accent-light border-premium-accent/30",
  CANCELLED: "bg-premium-zinc text-text-muted border-premium-graphite",
  DONE: "bg-success/15 text-success border-success/30",
};

export function StatusBadge({ status, className = "" }: { status: AppointmentStatus; className?: string }) {
  return (
    <span
      className={`inline-flex items-center rounded-sharp border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${TONE[status]} ${className}`}
    >
      {STATUS_LABEL[status]}
    </span>
  );
}
