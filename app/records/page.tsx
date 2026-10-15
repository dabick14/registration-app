import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { supabaseAdmin } from "@/lib/supabase";
import LogoutButton from "@/components/LogoutButton";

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
};

export default async function Records({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const session = await getSession();
  if (!session) redirect("/login");
  if (session.role !== "admin") redirect("/");

  const q = ((await searchParams).q ?? "").trim().replace(/[%,()*]/g, " ").slice(0, 60);
  const db = supabaseAdmin();

  let query = db.from("registrations").select("*").order("created_at", { ascending: false }).limit(200);
  if (q) {
    const p = `%${q}%`;
    query = query.or(`name.ilike.${p},phone.ilike.${p},helper_name.ilike.${p},residence.ilike.${p},workplace.ilike.${p}`);
  }
  const { data, error } = await query;
  const rows = (data ?? []) as Row[];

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
      <form className="search" action="/records">
        <input name="q" defaultValue={q} placeholder="Search name, phone, place…" aria-label="Search" />
        <button>Search</button>
      </form>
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
          <div className="meta">
            Registered by {r.registered_by ?? "unknown"} · {new Date(r.created_at).toLocaleString("en-GB", { timeZone: "Africa/Accra" })}
          </div>
        </article>
      ))}
    </main>
  );
}
