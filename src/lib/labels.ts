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

export const STUDIO_ADDRESS = "Celestrina 19, 2229 Malečnik";

const STUDIO_MAPS =
  "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Celestrina 19, Malečnik, Slovenia");

export function locationLabel(type: string, distance: string | null, streetAddress?: string | null): string {
  if (type === "mobile") {
    const address = streetAddress?.trim() ?? "";
    const km = distance ? `${distance} km` : "";
    if (address && km) return `Mobile · ${address} · ${km}`;
    if (address) return `Mobile · ${address}`;
    return km ? `Mobile · ${km}` : "Mobile";
  }
  if (type === "our-location") return "Studio";
  return type || "-";
}

export function placeFor(appointment: {
  locationType: string;
  distance: string | null;
  streetAddress: string | null;
}): { heading: string; detail: string; mapsUrl: string | null } {
  if (appointment.locationType === "our-location") {
    return { heading: "At the studio", detail: STUDIO_ADDRESS, mapsUrl: STUDIO_MAPS };
  }
  if (appointment.locationType === "mobile") {
    const address = appointment.streetAddress?.trim() ?? "";
    const km = appointment.distance ? `${appointment.distance} km from Malečnik` : "Distance not set";
    return {
      heading: "We come to you",
      detail: address ? `${address} · ${km}` : km,
      mapsUrl: address
        ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(address)}`
        : null,
    };
  }
  return { heading: appointment.locationType || "Location", detail: "", mapsUrl: null };
}

export function phoneHref(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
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
