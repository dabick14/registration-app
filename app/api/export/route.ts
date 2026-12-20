import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";

const esc = (v: unknown) => {
  const s = v == null ? "" : String(v);
  // Neutralise spreadsheet formulas, then quote.
  const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
  return `"${safe.replace(/"/g, '""')}"`;
};

export async function GET() {
  const session = await getSession();
  if (session?.role !== "admin") return new NextResponse("Forbidden", { status: 403 });

  const db = supabaseAdmin();
  const [{ data, error }, { data: items }] = await Promise.all([
    db.from("registrations").select("*, deliveries(item_id, given_at)").order("created_at", { ascending: false }),
    db.from("items").select("id, name").order("created_at"),
  ]);
  if (error) return new NextResponse("Failed to load", { status: 500 });

  // One column per item ever handed out (removed items too, so past ticks aren't lost): date given, or blank.
  const itemCols = (items ?? []) as { id: string; name: string }[];
  const head = ["Name", "Phone", "Contact person", "Contact phone", "Disability", "Workplace", "Residence", "Photos", "Registered by", "Registered at", ...itemCols.map((i) => `Given: ${i.name}`)];
  const rows = (data ?? []).map((r) => {
    const given = new Map<string, string>((r.deliveries ?? []).map((d: { item_id: string; given_at: string }) => [d.item_id, d.given_at]));
    return [r.name, r.phone, r.helper_name, r.helper_phone, r.disability, r.workplace, r.residence, r.photos.length, r.registered_by, r.created_at, ...itemCols.map((i) => given.get(i.id) ?? "")].map(esc).join(",");
  });
  // BOM so Excel reads UTF-8 correctly.
  const csv = "﻿" + [head.map(esc).join(","), ...rows].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
