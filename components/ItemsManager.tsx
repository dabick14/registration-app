"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type Item = { id: string; name: string };

// The list of things being handed out. Adding or removing refreshes the records below.
export default function ItemsManager({ items }: { items: Item[] }) {
  const router = useRouter();
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    const res = await fetch("/api/items", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    }).catch(() => null);
    setBusy(false);
    if (!res?.ok) {
      const body = await res?.json().catch(() => ({}));
      setError(body?.error ?? "Could not add item.");
      return;
    }
    setName("");
    router.refresh();
  }

  async function remove(item: Item) {
    if (!confirm(`Remove "${item.name}" from the list? Ticks already made are kept in the CSV.`)) return;
    const res = await fetch(`/api/items?id=${encodeURIComponent(item.id)}`, { method: "DELETE" }).catch(() => null);
    if (!res?.ok) setError("Could not remove item.");
    else router.refresh();
  }

  return (
    <details className="card items" open={items.length === 0}>
      <summary>Items to give out ({items.length})</summary>
      {items.length > 0 && (
        <ul className="chips">
          {items.map((i) => (
            <li key={i.id}>
              {i.name}
              <button type="button" aria-label={`Remove ${i.name}`} onClick={() => remove(i)}>×</button>
            </li>
          ))}
        </ul>
      )}
      <form className="search" onSubmit={add}>
        <input value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Food pack, Wheelchair" aria-label="New item" maxLength={80} />
        <button disabled={busy || !name.trim()}>Add</button>
      </form>
      {error && <p className="err" role="alert">{error}</p>}
    </details>
  );
}
