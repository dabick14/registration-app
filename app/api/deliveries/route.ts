import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";

// Tick (given: true) or untick (given: false) an item for one registered person.
export async function POST(req: Request) {
  const session = await getSession();
  if (session?.role !== "admin") return NextResponse.json({ error: "Forbidden" }, { status: 403 });

  const { registration_id, item_id, given } = (await req.json().catch(() => ({}))) as {
    registration_id?: string;
    item_id?: string;
    given?: boolean;
  };
  if (!registration_id || !item_id || typeof given !== "boolean") {
    return NextResponse.json({ error: "Bad request." }, { status: 400 });
  }

  const db = supabaseAdmin();
  if (given) {
    const { data, error } = await db
      .from("deliveries")
      .upsert({ registration_id, item_id, given_by: session.name }, { onConflict: "registration_id,item_id", ignoreDuplicates: true })
      .select("given_at, given_by")
      .maybeSingle();
    if (error) return NextResponse.json({ error: "Could not save." }, { status: 500 });
    // ignoreDuplicates returns nothing when it was already ticked; read back what's stored.
    if (data) return NextResponse.json(data);
    const { data: existing } = await db
      .from("deliveries")
      .select("given_at, given_by")
      .eq("registration_id", registration_id)
      .eq("item_id", item_id)
      .maybeSingle();
    return NextResponse.json(existing ?? { given_at: new Date().toISOString(), given_by: session.name });
  }

  const { error } = await db.from("deliveries").delete().eq("registration_id", registration_id).eq("item_id", item_id);
  if (error) return NextResponse.json({ error: "Could not save." }, { status: 500 });
  return NextResponse.json({ ok: true });
}
