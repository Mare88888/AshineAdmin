import { NextResponse } from "next/server";
import { COOKIE_NAME } from "@/lib/auth";

const API_URL = process.env.BOOKING_API_URL?.replace(/\/+$/, "") || "http://localhost:8080";

export async function POST(request: Request) {
  let body: { email?: string; password?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ code: "VALIDATION", message: "Invalid JSON" }, { status: 400 });
  }

  const email = body.email?.trim();
  const password = body.password;
  if (!email || !password) {
    return NextResponse.json({ code: "VALIDATION", message: "Email and password are required" }, { status: 400 });
  }

  let upstream: Response;
  try {
    upstream = await fetch(`${API_URL}/api/admin/auth/login`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ email, password }),
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
  } catch {
    return NextResponse.json(
      { code: "UPSTREAM", message: "Booking API is unreachable. Is it running?" },
      { status: 502 }
    );
  }

  const data = await upstream.json().catch(() => ({}));
  if (!upstream.ok) {
    return NextResponse.json(data, { status: upstream.status });
  }

  const token = data.token as string | undefined;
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
