import { ApiError, type Appointment, type AppointmentStatus, type BlockedSlot, type CalendarSettings, type ServiceOffering } from "./types";

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  if (init?.body && !headers.has("Content-Type")) {
    headers.set("Content-Type", "application/json");
  }

  const response = await fetch(`/api/backend${path}`, {
    ...init,
    headers,
    cache: "no-store",
  });

  if (response.status === 204) {
    return undefined as T;
  }

  const data = (await response.json().catch(() => ({}))) as {
    code?: string;
    message?: string;
  };

  if (response.status === 401 && typeof window !== "undefined") {
    const next = encodeURIComponent(window.location.pathname + window.location.search);
    window.location.href = `/login?from=${next}`;
    throw new ApiError("UNAUTHORIZED", data.message || "Session expired", 401);
  }

  if (!response.ok) {
    throw new ApiError(
      data.code || "ERROR",
      data.message || "Request failed",
      response.status
    );
  }

  return data as T;
}

export const api = {
  appointments: {
    list: (from?: string, to?: string, status?: AppointmentStatus | "") => {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      if (status) params.set("status", status);
      const query = params.toString();
      return request<Appointment[]>(`/admin/appointments${query ? `?${query}` : ""}`);
    },
    get: (id: number) => request<Appointment>(`/admin/appointments/${id}`),
    updateStatus: (id: number, status: AppointmentStatus) =>
      request<Appointment>(`/admin/appointments/${id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    reschedule: (id: number, startsAt: string) =>
      request<Appointment>(`/admin/appointments/${id}/schedule`, {
        method: "PATCH",
        body: JSON.stringify({ startsAt }),
      }),
  },
  blockedSlots: {
    list: (from?: string, to?: string) => {
      const params = new URLSearchParams();
      if (from) params.set("from", from);
      if (to) params.set("to", to);
      const query = params.toString();
      return request<BlockedSlot[]>(`/admin/blocked-slots${query ? `?${query}` : ""}`);
    },
    create: (payload: { startsAt: string; endsAt: string; reason?: string }) =>
      request<BlockedSlot>("/admin/blocked-slots", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    update: (id: number, payload: { startsAt: string; endsAt: string; reason?: string }) =>
      request<BlockedSlot>(`/admin/blocked-slots/${id}`, {
        method: "PATCH",
        body: JSON.stringify(payload),
      }),
    remove: (id: number) =>
      request<void>(`/admin/blocked-slots/${id}`, { method: "DELETE" }),
  },
  services: {
    list: () => request<ServiceOffering[]>("/admin/services"),
    updateDuration: (code: string, durationMinutes: number) =>
      request<ServiceOffering>(`/admin/services/${encodeURIComponent(code)}`, {
        method: "PATCH",
        body: JSON.stringify({ durationMinutes }),
      }),
  },
  settings: {
    get: () => request<CalendarSettings>("/admin/settings"),
    updateBuffer: (bufferMinutes: number) =>
      request<CalendarSettings>("/admin/settings", {
        method: "PATCH",
        body: JSON.stringify({ bufferMinutes }),
      }),
  },
  invites: {
    create: () =>
      request<{ token: string; expiresAt: string }>("/admin/invites", { method: "POST" }),
  },
};

export async function login(email: string, password: string): Promise<void> {
  const response = await fetch("/api/auth/login", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  const data = (await response.json().catch(() => ({}))) as { message?: string; code?: string };
  if (!response.ok) {
    throw new ApiError(data.code || "UNAUTHORIZED", data.message || "Invalid email or password", response.status);
  }
}

export async function logout(): Promise<void> {
  await fetch("/api/auth/logout", { method: "POST" });
}

async function readError(response: Response, fallback: string): Promise<never> {
  const data = (await response.json().catch(() => ({}))) as { message?: string; code?: string };
  throw new ApiError(data.code || "ERROR", data.message || fallback, response.status);
}

export async function registerOwner(email: string, password: string): Promise<void> {
  const response = await fetch("/api/auth/setup", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    await readError(response, "Could not create the admin account");
  }
}

export async function fetchInvite(token: string): Promise<{ expiresAt: string }> {
  const response = await fetch(`/api/auth/invites/${encodeURIComponent(token)}`, { cache: "no-store" });
  if (!response.ok) {
    await readError(response, "This invite link is not valid");
  }
  return response.json() as Promise<{ expiresAt: string }>;
}

export async function acceptInvite(token: string, email: string, password: string): Promise<void> {
  const response = await fetch(`/api/auth/invites/${encodeURIComponent(token)}`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ email, password }),
  });
  if (!response.ok) {
    await readError(response, "Could not create the admin account");
  }
}
