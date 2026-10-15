import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";
import { normalizeGhPhone } from "@/lib/phone";

const MAX_PHOTOS = 5;
const MAX_PHOTO_BYTES = 2 * 1024 * 1024;

export async function POST(req: Request) {
  const session = await getSession();
  if (!session) return NextResponse.json({ error: "Please sign in again." }, { status: 401 });

  const form = await req.formData();
  const text = (k: string) => String(form.get(k) ?? "").trim();

  const name = text("name");
  const disability = text("disability");
  const phone = normalizeGhPhone(text("phone"));
  const helperPhoneRaw = text("helper_phone");
  const helperPhone = helperPhoneRaw ? normalizeGhPhone(helperPhoneRaw) : "";

  if (!name) return NextResponse.json({ error: "Name is required." }, { status: 400 });
  if (!phone) return NextResponse.json({ error: "Enter a valid Ghana phone number, e.g. 0244123456." }, { status: 400 });
  if (helperPhone === null) return NextResponse.json({ error: "Contact person's phone number is not valid." }, { status: 400 });
  if (!disability) return NextResponse.json({ error: "Describe the disability." }, { status: 400 });

  const files = form.getAll("photos").filter((f): f is File => f instanceof File && f.size > 0);
  if (files.length > MAX_PHOTOS) return NextResponse.json({ error: `At most ${MAX_PHOTOS} photos.` }, { status: 400 });
  for (const f of files) {
    if (!f.type.startsWith("image/")) return NextResponse.json({ error: "Only image files are allowed." }, { status: 400 });
    if (f.size > MAX_PHOTO_BYTES) return NextResponse.json({ error: "A photo is too large. Try again." }, { status: 400 });
  }

  const db = supabaseAdmin();
  const id = randomUUID();
  const paths: string[] = [];

  for (const [i, f] of files.entries()) {
    const path = `${id}/${i + 1}.jpg`;
    const { error } = await db.storage.from("photos").upload(path, await f.arrayBuffer(), {
      contentType: f.type,
      upsert: true,
    });
    if (error) {
      if (paths.length) await db.storage.from("photos").remove(paths);
      return NextResponse.json({ error: "Photo upload failed. Please try again." }, { status: 500 });
    }
    paths.push(path);
  }

  const { error } = await db.from("registrations").insert({
    id,
    name,
    phone,
    helper_name: text("helper_name") || null,
    helper_phone: helperPhone || null,
    disability,
    workplace: text("workplace") || null,
    residence: text("residence") || null,
    photos: paths,
    registered_by: session.name,
  });
  if (error) {
    if (paths.length) await db.storage.from("photos").remove(paths);
    return NextResponse.json({ error: "Could not save. Please try again." }, { status: 500 });
  }
  return NextResponse.json({ ok: true });
}
