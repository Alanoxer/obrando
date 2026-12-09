"use client";
import { useRef, useState } from "react";
import { ImagePlus, Loader2, X } from "lucide-react";
import { IMAGE_LIMITS } from "@/config/site";
import { compressImage } from "@/lib/compress-image";

// Sube las imágenes a /api/upload apenas se eligen y guarda las URLs en campos ocultos.
export default function ImageUploader({ name, kind = "portfolio", multiple = false, max = IMAGE_LIMITS.maxPerItem, initial = [], label }) {
  const [urls, setUrls] = useState(initial);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const limit = multiple ? max : 1;

  async function onPick(e) {
    const files = Array.from(e.target.files ?? []).slice(0, limit - urls.length);
    e.target.value = "";
    if (!files.length) return;
    setBusy(true);
    setError("");
    const added = [];
    for (const file of files) {
      if (!IMAGE_LIMITS.types.includes(file.type)) { setError("Solo JPG, PNG o WebP"); continue; }
            if (file.size > 30 * 1024 * 1024) { setError("La imagen original es demasiado pesada"); continue; }
      const body = new FormData();
      try {
        // El navegador achica la imagen y la pasa a WebP antes de enviarla
        const small = await compressImage(file, kind === "avatar" ? { maxSize: 480, square: true, quality: 0.82 } : { maxSize: 1600, quality: 0.8 });
        if (small.size > IMAGE_LIMITS.maxFileSizeMb * 1024 * 1024) { setError(`Cada imagen debe pesar menos de ${IMAGE_LIMITS.maxFileSizeMb} MB`); continue; }
        body.append("file", small, "imagen.webp");
        body.append("kind", kind);
        const res = await fetch("/api/upload", { method: "POST", body });
        const json = await res.json();
        if (!res.ok) throw new Error(json.error);
        added.push(json.url);
      } catch (err) {
        setError(err.message || "No se pudo subir la imagen");
      }
    }
    setUrls((prev) => (multiple ? [...prev, ...added] : added.length ? added : prev));
    setBusy(false);
  }

  return (
    <div>
      {label && <p className="label">{label}</p>}
      <div className="flex flex-wrap gap-3">
        {urls.map((url) => (
          <div key={url} className="relative h-24 w-24 overflow-hidden rounded-lg border border-stone-200">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={url} alt="" className="h-full w-full object-cover" />
            <button type="button" onClick={() => setUrls(urls.filter((u) => u !== url))} aria-label="Quitar" className="absolute right-1 top-1 grid h-5 w-5 place-items-center rounded-full bg-black/70 text-white">
              <X size={12} />
            </button>
            <input type="hidden" name={name} value={url} />
          </div>
        ))}
        {urls.length < limit && (
          <button type="button" onClick={() => inputRef.current?.click()} disabled={busy} className="grid h-24 w-24 place-items-center rounded-lg border-2 border-dashed border-stone-300 text-stone-500 hover:border-brand-500 hover:text-brand-700">
            {busy ? <Loader2 className="animate-spin" /> : <ImagePlus />}
          </button>
        )}
      </div>
      <input ref={inputRef} type="file" accept={IMAGE_LIMITS.types.join(",")} multiple={multiple} onChange={onPick} className="hidden" />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
