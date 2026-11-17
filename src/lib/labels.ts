import type { Appointment, AppointmentStatus, ServiceOffering } from "./types";

export const STATUS_LABEL: Record<AppointmentStatus, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  CANCELLED: "Cancelled",
  DONE: "Done",
};

export function statusActions(status: AppointmentStatus): AppointmentStatus[] {
  switch (status) {
    case "PENDING":
      return ["CONFIRMED", "DONE", "CANCELLED"];
    case "CONFIRMED":
      return ["DONE", "CANCELLED"];
    default:
      return [];
  }
}

export function canReschedule(status: AppointmentStatus): boolean {
  return status === "PENDING" || status === "CONFIRMED";
}

export function actionLabel(status: AppointmentStatus): string {
  switch (status) {
    case "CONFIRMED":
      return "Confirm";
    case "DONE":
      return "Mark done";
    case "CANCELLED":
      return "Cancel booking";
    default:
      return status;
  }
}

export function locationLabel(type: string, distance: string | null): string {
  if (type === "mobile") {
    return distance ? `Mobile · ${distance} km` : "Mobile";
  }
  if (type === "our-location") return "Studio";
  return type || "—";
}

export function categoryLabel(category: string): string {
  switch (category) {
    case "cleaning":
      return "Cleaning";
    case "detailing":
      return "Detailing";
    case "custom":
      return "Custom";
    default:
      return category;
  }
}

export function localeLabel(locale: string): string {
  return locale === "sl" ? "Slovenian" : locale === "en" ? "English" : locale;
}

export function serviceName(code: string, services: ServiceOffering[]): string {
  const match = services.find((s) => s.code === code);
  return match?.nameEn ?? code;
}

export function customerLine(appointment: Appointment): string {
  const bits = [appointment.name];
  if (appointment.phone) bits.push(appointment.phone);
  return bits.join(" · ");
}
