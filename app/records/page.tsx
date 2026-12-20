import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";
import LogoutButton from "@/components/LogoutButton";
import ItemsManager from "@/components/ItemsManager";
import GiveChecklist from "@/components/GiveChecklist";

export const dynamic = "force-dynamic";

type Row = {
  id: string;
  created_at: string;
  name: string;
  phone: string;
  helper_name: string | null;
  helper_phone: string | null;
  disability: string;
  workplace: string | null;
  residence: string | null;
  photos: string[];
  registered_by: string | null;
  deliveries: { item_id: string; given_at: string; given_by: string | null }[];
};
type Item = { id: string; name: string };

export default async function Records({ searchParams }: { searchParams: Promise<{ q?: string; give?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/");

  const params = await searchParams;
  const q = (params.q ?? "").trim().replace(/[%,()*]/g, " ").slice(0, 60);
  const db = supabaseAdmin();

  const { data: itemData } = await db.from("items").select("id, name").eq("active", true).order("created_at");
  const items = (itemData ?? []) as Item[];

  // Optional filter: "got:<item id>" or "not:<item id>".
  const [giveMode, giveItem] = (params.give ?? "").split(":");
  const giveFilter =
    (giveMode === "got" || giveMode === "not") && items.some((i) => i.id === giveItem)
      ? { mode: giveMode, item: giveItem }
      : null;

  const cols = "*, deliveries(item_id, given_at, given_by)";
  let query = db
    .from("registrations")
    .select(
      giveFilter?.mode === "got" ? `${cols}, f:deliveries!inner(item_id)` : giveFilter ? `${cols}, f:deliveries(item_id)` : cols,
    )
    .order("created_at", { ascending: false })
    .limit(200);
  if (giveFilter) {
    query = query.eq("f.item_id", giveFilter.item);
    if (giveFilter.mode === "not") query = query.is("f", null);
  }
  if (q) {
    const p = `%${q}%`;
    query = query.or(`name.ilike.${p},phone.ilike.${p},helper_name.ilike.${p},residence.ilike.${p},workplace.ilike.${p}`);
  }
  const { data, error } = await query;
  const rows = (data ?? []) as unknown as Row[];

  // Signed links for photos, valid one hour.
  const allPaths = rows.flatMap((r) => r.photos);
  const urlByPath = new Map<string, string>();
  if (allPaths.length) {
    const { data: signed } = await db.storage.from("photos").createSignedUrls(allPaths, 3600);
    signed?.forEach((s) => s.path && s.signedUrl && urlByPath.set(s.path, s.signedUrl));
  }

  const { count } = await db.from("registrations").select("*", { count: "exact", head: true });

  return (
    <main className="wide">
      <div className="bar">
        <h1>Records ({count ?? 0})</h1>
        <span>
          <a href="/">Register someone</a> · <a href="/api/export">Download CSV</a> · <LogoutButton />
        </span>
      </div>
      <ItemsManager items={items} />
      <form className="search" action="/records">
        <input name="q" defaultValue={q} placeholder="Search name, phone, place…" aria-label="Search" />
        {items.length > 0 && (
          <select name="give" defaultValue={giveFilter ? `${giveFilter.mode}:${giveFilter.item}` : ""} aria-label="Filter by item">
            <option value="">Everyone</option>
            {items.map((i) => (
              <option key={`not:${i.id}`} value={`not:${i.id}`}>Not yet given: {i.name}</option>
            ))}
            {items.map((i) => (
              <option key={`got:${i.id}`} value={`got:${i.id}`}>Given: {i.name}</option>
            ))}
          </select>
        )}
        <button>Search</button>
      </form>
      {(q || giveFilter) && <p className="sub">Showing {rows.length}{rows.length === 200 ? " (first 200)" : ""} · <a href="/records">Clear</a></p>}
      {error && <p className="err">Could not load records.</p>}
      {rows.length === 0 && !error && <p className="sub">Nothing found.</p>}
      {rows.map((r) => (
        <article className="card rec" key={r.id}>
          <h2>{r.name}</h2>
          <dl>
            <dt>Phone</dt><dd><a href={`tel:${r.phone}`}>{r.phone}</a></dd>
            <dt>Contact person</dt><dd>{r.helper_name || "—"}{r.helper_phone ? ` · ${r.helper_phone}` : ""}</dd>
            <dt>Disability</dt><dd>{r.disability}</dd>
            <dt>Works at</dt><dd>{r.workplace || "—"}</dd>
            <dt>Lives at</dt><dd>{r.residence || "—"}</dd>
          </dl>
          {r.photos.length > 0 && (
            <div className="thumbs">
              {r.photos.map((p) => {
                const url = urlByPath.get(p);
                return url ? (
                  <a key={p} href={url} target="_blank" rel="noreferrer">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Photo of ${r.name}`} />
                  </a>
                ) : null;
              })}
            </div>
          )}
          <GiveChecklist
            registrationId={r.id}
            items={items}
            initial={Object.fromEntries(r.deliveries.map((d) => [d.item_id, { given_at: d.given_at, given_by: d.given_by }]))}
          />
          <div className="meta">
            Registered by {r.registered_by ?? "unknown"} · {new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Africa/Accra" })}
          </div>
        </article>
      ))}
    </main>
  );
}
