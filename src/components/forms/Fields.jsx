export function InputField({ label, name, hint, className = "", ...props }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="label">{label}</label>
      <input id={name} name={name} className="input" {...props} />
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export function TextAreaField({ label, name, hint, rows = 5, className = "", ...props }) {
  return (
    <div className={className}>
      <label htmlFor={name} className="label">{label}</label>
      <textarea id={name} name={name} rows={rows} className="input" {...props} />
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

// options: { valor: "Etiqueta" } o [{ value, label }]
export function SelectField({ label, name, options, placeholder, hint, className = "", ...props }) {
  const list = Array.isArray(options) ? options : Object.entries(options).map(([value, label]) => ({ value, label: typeof label === "string" ? label : label.label }));
  return (
    <div className={className}>
      <label htmlFor={name} className="label">{label}</label>
      <select id={name} name={name} className="input" {...props}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {list.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      {hint && <p className="mt-1 text-xs text-stone-500">{hint}</p>}
    </div>
  );
}

export function CheckboxField({ label, name, defaultChecked, hint }) {
  return (
    <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-stone-200 bg-white p-3 hover:bg-stone-50">
      <input type="checkbox" name={name} defaultChecked={defaultChecked} className="mt-0.5 h-4 w-4 accent-amber-600" />
      <span className="text-sm">
        <span className="font-medium">{label}</span>
        {hint && <span className="block text-xs text-stone-500">{hint}</span>}
      </span>
    </label>
  );
}

// Select de zona agrupado por provincia (barrios de CABA, partidos del GBA…)
export function ZoneSelect({ label = "Zona principal", name = "main_zone_id", groups, defaultValue, placeholder = "Elegí una zona", ...props }) {
  return (
    <div>
      <label htmlFor={name} className="label">{label}</label>
      <select id={name} name={name} defaultValue={defaultValue ?? ""} className="input" {...props}>
        <option value="">{placeholder}</option>
        {groups.map((g) => (
          <optgroup key={g.province.id} label={g.province.name}>
            {g.areas.map((z) => <option key={z.id} value={z.id}>{z.name}</option>)}
          </optgroup>
        ))}
      </select>
    </div>
  );
}

// Zonas donde acepta trabajar (casillas, plegable)
export function ZoneChecklist({ groups, name = "zone_ids", selected = [] }) {
  const set = new Set(selected);
  return (
    <div className="space-y-2">
      {groups.map((g) => (
        <details key={g.province.id} className="rounded-lg border border-stone-200 bg-white" open={g.areas.some((z) => set.has(z.id))}>
          <summary className="cursor-pointer px-3 py-2 text-sm font-medium">{g.province.name}</summary>
          <div className="grid max-h-56 grid-cols-2 gap-x-3 gap-y-1 overflow-y-auto px-3 pb-3 sm:grid-cols-3">
            {g.areas.map((z) => (
              <label key={z.id} className="flex items-center gap-2 text-sm">
                <input type="checkbox" name={name} value={z.id} defaultChecked={set.has(z.id)} className="accent-amber-600" />
                {z.name}
              </label>
            ))}
          </div>
        </details>
      ))}
    </div>
  );
}
