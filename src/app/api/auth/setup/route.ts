import { NextResponse } from "next/server";
import { bookingApiUrl, postForSession } from "@/lib/session";

export async function GET() {
  try {
    const upstream = await fetch(`${bookingApiUrl()}/api/admin/auth/setup`, {
      cache: "no-store",
      signal: AbortSignal.timeout(8_000),
    });
    const data = await upstream.json().catch(() => ({}));
    return NextResponse.json(data, { status: upstream.status });
  } catch {
    return NextResponse.json(
      { code: "UPSTREAM", message: "Booking API is unreachable. Is it running?" },
      { status: 502 }
    );
  }
}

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
  if (password.length < 8) {
    return NextResponse.json({ code: "VALIDATION", message: "Password must be at least 8 characters" }, { status: 400 });
  }

  return postForSession("/api/admin/auth/setup", { email, password });
}
