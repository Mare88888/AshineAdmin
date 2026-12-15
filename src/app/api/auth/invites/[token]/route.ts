import { NextResponse } from "next/server";
import { bookingApiUrl, postForSession } from "@/lib/session";

type RouteContext = { params: Promise<{ token: string }> };

export async function GET(_request: Request, context: RouteContext) {
  const { token } = await context.params;
  try {
    const upstream = await fetch(`${bookingApiUrl()}/api/admin/auth/invites/${encodeURIComponent(token)}`, {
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

export async function POST(request: Request, context: RouteContext) {
  const { token } = await context.params;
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

  return postForSession(`/api/admin/auth/invites/${encodeURIComponent(token)}`, { email, password });
}
