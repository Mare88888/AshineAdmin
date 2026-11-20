export type AppointmentStatus = "PENDING" | "CONFIRMED" | "CANCELLED" | "DONE";

export type Appointment = {
  id: number;
  name: string;
  email: string;
  phone: string | null;
  carType: string | null;
  serviceCategory: string;
  serviceCode: string;
  locationType: string;
  distance: string | null;
  streetAddress: string | null;
  startsAt: string;
  endsAt: string;
  status: AppointmentStatus;
  locale: string;
  message: string | null;
};

export type BlockedSlot = {
  id: number;
  startsAt: string;
  endsAt: string;
  reason: string | null;
};

export type ServiceOffering = {
  code: string;
  nameSl: string;
  nameEn: string;
  durationMinutes: number;
  active: boolean;
};

export type CalendarSettings = {
  bufferMinutes: number;
};

export type ApiErrorBody = {
  code?: string;
  message?: string;
};

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(code: string, message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.code = code;
    this.status = status;
  }
}
