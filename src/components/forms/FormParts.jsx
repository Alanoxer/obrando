"use client";
import { useFormStatus } from "react-dom";
import { useState } from "react";
import { Loader2 } from "lucide-react";

export function SubmitButton({ children, className = "btn-primary", name, value }) {
  const { pending } = useFormStatus();
  return (
    <button type="submit" name={name} value={value} disabled={pending} className={className}>
      {pending && <Loader2 size={16} className="animate-spin" />}
      {children}
    </button>
  );
}

export function FormMessage({ state }) {
  if (!state) return null;
  if (state.error) return <p role="alert" className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{state.error}</p>;
  if (state.ok && state.message) return <p role="status" className="rounded-lg bg-green-50 px-3 py-2 text-sm text-green-700">{state.message}</p>;
  return null;
}

// Elegir hasta `max` rubros agrupados
export function CategoryPicker({ categories, selected = [], name = "category_ids", max = 5 }) {
  const [chosen, setChosen] = useState(new Set(selected));
  const groups = [
    ["oficios", "Oficios"],
    ["profesionales", "Profesionales"],
    ["empresas", "Empresas y servicios"],
  ];
  const toggle = (id) => {
    const next = new Set(chosen);
    next.has(id) ? next.delete(id) : next.size < max && next.add(id);
    setChosen(next);
  };
  return (
    <div className="space-y-3">
      <p className="text-xs text-stone-500">Elegí hasta {max}. El primero que marques será tu rubro principal. ({chosen.size}/{max})</p>
      {groups.map(([key, title]) => (
        <div key={key}>
          <p className="mb-1 text-xs font-semibold uppercase tracking-wide text-stone-500">{title}</p>
          <div className="flex flex-wrap gap-2">
            {categories.filter((c) => c.group_name === key).map((c) => {
              const on = chosen.has(c.id);
              return (
                <label
                  key={c.id}
                  className={`cursor-pointer rounded-full border px-3 py-1.5 text-sm transition ${
                    on ? "border-brand-500 bg-brand-100 font-medium" : "border-stone-300 bg-white hover:bg-stone-50"
                  } ${!on && chosen.size >= max ? "opacity-40" : ""}`}
                >
                  <input type="checkbox" className="sr-only" name={name} value={c.id} checked={on} onChange={() => toggle(c.id)} />
                  {c.name}
                </label>
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
}
