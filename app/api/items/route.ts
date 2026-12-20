import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";

// Add an item to the list of things handed out.
export async function POST(req: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { name } = (await req.json().catch(() => ({}))) as { name?: string };
  const clean = (name ?? "").trim().slice(0, 80);
  if (!clean) return NextResponse.json({ error: "Enter a name for the item." }, { status: 400 });

  const { error } = await supabaseAdmin().from("items").insert({ name: clean });
  if (error) return NextResponse.json({ error: "Could not add item." }, { status: 500 });
  return NextResponse.json({ ok: true });
}

// Remove an item from the list. It is hidden, not deleted, so past ticks stay in the records.
export async function DELETE(req: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing item." }, { status: 400 });

  const { error } = await supabaseAdmin().from("items").update({ active: false }).eq("id", id);
  if (error) return NextResponse.json({ error: "Could not remove item." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
