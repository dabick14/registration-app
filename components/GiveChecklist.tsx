"use client";

import { useState } from "react";

type Item = { id: string; name: string };
type Given = { given_at: string; given_by: string | null };

const when = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { timeZone: "Africa/Accra", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

// One tick box per item on a person's record.
export default function GiveChecklist({
  registrationId,
  items,
  initial,
}: {
  registrationId: string;
  items: Item[];
  initial: Record<string, Given>;
}) {
  const [given, setGiven] = useState(initial);
  const [pending, setPending] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function toggle(item: Item, on: boolean) {
    if (!on && !confirm(`Untick "${item.name}"? This records it as not given.`)) return;
    setPending(item.id);
    setError("");
    try {
      const res = await fetch("/api/deliveries", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ registration_id: registrationId, item_id: item.id, given: on }),
      });
      if (res.status === 403) {
        window.location.href = "/login";
        return;
      }
      if (!res.ok) throw new Error();
      const body = await res.json();
      setGiven((g) => {
        const next = { ...g };
        if (on) next[item.id] = { given_at: body.given_at, given_by: body.given_by };
        else delete next[item.id];
        return next;
      });
    } catch {
      setError("Could not save. Check your connection and try again.");
    } finally {
      setPending(null);
    }
  }

  if (items.length === 0) return null;
  return (
    <div className="give">
      {items.map((item) => {
        const g = given[item.id];
        return (
          <label key={item.id} className={g ? "on" : ""}>
            <input
              type="checkbox"
              checked={!!g}
              disabled={pending === item.id}
              onChange={(e) => toggle(item, e.target.checked)}
            />
            <span>
              {item.name}
              {g && <small> · given {when(g.given_at)}{g.given_by ? ` by ${g.given_by}` : ""}</small>}
            </span>
          </label>
        );
      })}
      {error && <p className="err" role="alert">{error}</p>}
    </div>
  );
}
