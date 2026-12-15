import { NextResponse } from "next/server";
import { COOKIE_NAME } from "./auth";

export function bookingApiUrl(): string {
  return (process.env.BOOKING_API_URL || "http://localhost:8080").replace(/\/+$/, "");
}

export async function postForSession(path: string, body: unknown): Promise<NextResponse> {
  let upstream: Response;
  try {
    upstream = await fetch(`${bookingApiUrl()}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify(body),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    return NextResponse.json(
      { code: "UPSTREAM", message: "Booking API is unreachable. Is it running?" },
      { status: 502 }
    );
  }

  const data = (await upstream.json().catch(() => ({}))) as {
    token?: string;
    expiresInSeconds?: number;
    code?: string;
    message?: string;
  };
  if (!upstream.ok) {
    return NextResponse.json(
      { code: data.code || "ERROR", message: data.message || "Request failed" },
      { status: upstream.status }
    );
  }

  const token = data.token;
  const expiresInSeconds = Number(data.expiresInSeconds ?? 8 * 60 * 60);
  if (!token) {
    return NextResponse.json({ code: "UPSTREAM", message: "Login response missing token" }, { status: 502 });
  }

  const response = NextResponse.json({ ok: true, expiresInSeconds });
  response.cookies.set({
    name: COOKIE_NAME,
    value: token,
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: expiresInSeconds,
  });
  return response;
}
