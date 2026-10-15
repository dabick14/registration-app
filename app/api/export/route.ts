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

  const { data, error } = await supabaseAdmin()
    .from("registrations")
    .select("*")
    .order("created_at", { ascending: false });
  if (error) return new NextResponse("Failed to load", { status: 500 });

  const head = ["Name", "Phone", "Contact person", "Contact phone", "Disability", "Workplace", "Residence", "Photos", "Registered by", "Registered at"];
  const rows = (data ?? []).map((r) =>
    [r.name, r.phone, r.helper_name, r.helper_phone, r.disability, r.workplace, r.residence, r.photos.length, r.registered_by, r.created_at].map(esc).join(","),
  );
  // BOM so Excel reads UTF-8 correctly.
  const csv = "﻿" + [head.map(esc).join(","), ...rows].join("\r\n");
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="registrations-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
