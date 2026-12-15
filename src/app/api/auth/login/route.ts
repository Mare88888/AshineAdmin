import { NextResponse } from "next/server";
import { postForSession } from "@/lib/session";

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

  return postForSession("/api/admin/auth/login", { email, password });
}
