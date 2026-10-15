"use client";

import { useRef, useState } from "react";

type Photo = { id: string; blob: Blob; url: string };

// Shrink phone photos (often 4-8 MB) to ~1280px JPEG so uploads are fast on mobile data.
async function compress(file: File): Promise<Blob> {
  const bmp = await createImageBitmap(file);
  const scale = Math.min(1, 1280 / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  return new Promise((resolve, reject) =>
    canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("compress failed"))), "image/jpeg", 0.75),
  );
}

export default function RegisterForm() {
  const formRef = useRef<HTMLFormElement>(null);
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [error, setError] = useState("");
  const [done, setDone] = useState("");
  const [busy, setBusy] = useState(false);

  async function addPhotos(files: FileList | null) {
    if (!files) return;
    setError("");
    try {
      const next: Photo[] = [];
      for (const f of Array.from(files)) {
        const blob = await compress(f);
        next.push({ id: crypto.randomUUID(), blob, url: URL.createObjectURL(blob) });
      }
      setPhotos((p) => [...p, ...next].slice(0, 5));
    } catch {
      setError("Could not read that photo. Try another.");
    }
  }

  function removePhoto(id: string) {
    setPhotos((p) => p.filter((x) => x.id !== id));
  }

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setDone("");
    const data = new FormData(e.currentTarget);
    photos.forEach((p, i) => data.append("photos", p.blob, `photo-${i + 1}.jpg`));
    try {
      const res = await fetch("/api/register", { method: "POST", body: data });
      const body = await res.json().catch(() => ({}));
      if (res.status === 401) {
        window.location.href = "/login";
        return;
      }
      if (!res.ok) throw new Error(body.error ?? "Could not save. Please try again.");
      setDone(`Saved: ${data.get("name")}`);
      formRef.current?.reset();
      setPhotos([]);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not save. Check your connection.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <>
      {done && <div className="ok" role="status">{done}. Ready for the next person.</div>}
      <form ref={formRef} className="card" onSubmit={onSubmit}>
        <label htmlFor="name">Name</label>
        <input id="name" name="name" autoComplete="off" required />

        <label htmlFor="phone">Phone number</label>
        <input id="phone" name="phone" type="tel" inputMode="tel" placeholder="024 412 3456" autoComplete="off" required />

        <label htmlFor="helper_name">Contact person <span className="opt">(if they have a helper)</span></label>
        <input id="helper_name" name="helper_name" autoComplete="off" />

        <label htmlFor="helper_phone">Contact person's phone number</label>
        <input id="helper_phone" name="helper_phone" type="tel" inputMode="tel" autoComplete="off" />

        <label htmlFor="disability">Disability <span className="opt">(describe it)</span></label>
        <textarea id="disability" name="disability" required />

        <label htmlFor="workplace">Where they work</label>
        <input id="workplace" name="workplace" autoComplete="off" />

        <label htmlFor="residence">Where they live</label>
        <input id="residence" name="residence" autoComplete="off" />

        <label>Pictures <span className="opt">(up to 5)</span></label>
        <label className="file-btn">
          Take or choose photos
          <input type="file" accept="image/*" multiple onChange={(e) => { addPhotos(e.target.files); e.target.value = ""; }} />
        </label>
        {photos.length > 0 && (
          <div className="thumbs">
            {photos.map((p) => (
              <div className="thumb" key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt="Selected" />
                <button type="button" aria-label="Remove photo" onClick={() => removePhoto(p.id)}>×</button>
              </div>
            ))}
          </div>
        )}

        {error && <p className="err" role="alert">{error}</p>}
        <button className="primary" disabled={busy}>{busy ? "Saving…" : "Save registration"}</button>
      </form>
    </>
  );
}
