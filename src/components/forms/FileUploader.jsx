"use client";
import { useState } from "react";
import { FileText, Loader2, X } from "lucide-react";
import { compressImage } from "@/lib/compress-image";

// Sube un PDF (o imagen, para credenciales) a un bucket privado y guarda la ruta en un campo oculto.
export default function FileUploader({ name, kind, accept = "application/pdf", label, initialPath = "" }) {
  const [path, setPath] = useState(initialPath);
  const [fileName, setFileName] = useState(initialPath ? "Archivo cargado" : "");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function onPick(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    setBusy(true);
    setError("");
        const body = new FormData();
    try {
      // Si es una imagen (credenciales), se achica en el navegador; los PDF se envían tal cual
      const toSend = file.type.startsWith("image/") ? await compressImage(file) : file;
      body.append("file", toSend, file.type.startsWith("image/") ? "imagen.webp" : file.name);
      body.append("kind", kind);
      const res = await fetch("/api/upload", { method: "POST", body });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error);
      setPath(json.path);
      setFileName(file.name);
    } catch (err) {
      setError(err.message || "No se pudo subir el archivo");
    }
    setBusy(false);
  }

  return (
    <div>
      {label && <p className="label">{label}</p>}
      {path ? (
        <div className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white px-3 py-2 text-sm">
          <FileText size={16} className="text-brand-700" />
          <span className="flex-1 truncate">{fileName}</span>
          <button type="button" onClick={() => { setPath(""); setFileName(""); }} aria-label="Quitar"><X size={16} /></button>
        </div>
      ) : (
        <label className="btn-outline cursor-pointer">
          {busy ? <Loader2 size={16} className="animate-spin" /> : <FileText size={16} />}
          Elegir archivo
          <input type="file" accept={accept} onChange={onPick} className="hidden" disabled={busy} />
        </label>
      )}
      <input type="hidden" name={name} value={path} />
      {error && <p className="mt-1 text-xs text-red-600">{error}</p>}
    </div>
  );
}
