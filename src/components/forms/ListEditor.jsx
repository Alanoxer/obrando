"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

// Lista editable de filas (estudios, experiencia laboral). Se envía como JSON en un campo oculto.
export default function ListEditor({ name, fields, initial = [], addLabel = "Agregar", max = 20 }) {
  const empty = Object.fromEntries(fields.map((f) => [f.key, ""]));
  const [rows, setRows] = useState(initial);

  const update = (i, key, value) => setRows(rows.map((r, idx) => (idx === i ? { ...r, [key]: value } : r)));
  const clean = rows.filter((r) => fields.some((f) => f.required && r[f.key]?.trim()));

  return (
    <div className="space-y-3">
      {rows.map((row, i) => (
        <div key={i} className="rounded-lg border border-stone-200 bg-white p-3">
          <div className="grid gap-3 sm:grid-cols-2">
            {fields.map((f) => (
              <div key={f.key} className={f.wide ? "sm:col-span-2" : ""}>
                <label className="label">{f.label}</label>
                {f.multiline ? (
                  <textarea rows={2} className="input" value={row[f.key] ?? ""} maxLength={f.max ?? 500} onChange={(e) => update(i, f.key, e.target.value)} />
                ) : (
                  <input className="input" value={row[f.key] ?? ""} placeholder={f.placeholder} maxLength={f.max ?? 120} onChange={(e) => update(i, f.key, e.target.value)} />
                )}
              </div>
            ))}
          </div>
          <button type="button" onClick={() => setRows(rows.filter((_, idx) => idx !== i))} className="mt-2 inline-flex items-center gap-1 text-xs text-red-700 hover:underline">
            <Trash2 size={14} /> Quitar
          </button>
        </div>
      ))}
      {rows.length < max && (
        <button type="button" onClick={() => setRows([...rows, { ...empty }])} className="btn-outline">
          <Plus size={16} /> {addLabel}
        </button>
      )}
      <input type="hidden" name={name} value={JSON.stringify(clean)} />
    </div>
  );
}
