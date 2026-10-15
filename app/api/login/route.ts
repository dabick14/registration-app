import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { createSession } from "@/lib/session";

function same(a: string, b: string | undefined) {
  if (!b) return false;
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

export async function POST(req: Request) {
  const { name, pin } = (await req.json()) as { name?: string; pin?: string };
  const cleanName = (name ?? "").trim().slice(0, 80);
  if (!cleanName || !pin) {
    return NextResponse.json({ error: "Enter your name and PIN." }, { status: 400 });
  }
  if (same(pin, process.env.ADMIN_PIN)) {
    await createSession("admin", cleanName);
    return NextResponse.json({ role: "admin" });
  }
  if (same(pin, process.env.VOLUNTEER_PIN)) {
    await createSession("volunteer", cleanName);
    return NextResponse.json({ role: "volunteer" });
  }
  return NextResponse.json({ error: "Wrong PIN." }, { status: 401 });
}
