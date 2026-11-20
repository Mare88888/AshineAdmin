import { categoryLabel, localeLabel, locationLabel, serviceName, STATUS_LABEL } from "./labels";
import { formatDateTime, todayKey } from "./time";
import type { Appointment, ServiceOffering } from "./types";

const HEADERS = [
  "ID",
  "Status",
  "Starts (Maribor)",
  "Ends (Maribor)",
  "Name",
  "Email",
  "Phone",
  "Package",
  "Service code",
  "Category",
  "Location",
  "Distance (km)",
  "Street address",
  "Car",
  "Language",
  "Message",
] as const;

function csvCell(value: string | number | null | undefined): string {
  const text = value == null ? "" : String(value);
  if (/[",\n\r]/.test(text)) return `"${text.replace(/"/g, '""')}"`;
  return text;
}

export function appointmentsToCsv(rows: Appointment[], services: ServiceOffering[]): string {
  const lines = rows.map((row) =>
    [
      row.id,
      STATUS_LABEL[row.status],
      formatDateTime(row.startsAt),
      formatDateTime(row.endsAt),
      row.name,
      row.email,
      row.phone,
      serviceName(row.serviceCode, services),
      row.serviceCode,
      categoryLabel(row.serviceCategory),
      locationLabel(row.locationType, row.distance, row.streetAddress),
      row.distance,
      row.streetAddress,
      row.carType,
      localeLabel(row.locale),
      row.message,
    ]
      .map(csvCell)
      .join(",")
  );
  return `\uFEFF${[HEADERS.join(","), ...lines].join("\r\n")}`;
}

export function downloadCsv(csv: string, filename = `ashine-booking-history-${todayKey()}.csv`) {
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}
