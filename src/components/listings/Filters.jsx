import { Search } from "lucide-react";
import { SelectField, ZoneSelect } from "@/components/forms/Fields";
import { getCategories, getZoneGroups } from "@/lib/queries/catalogs";

// Filtros por GET: la URL es la fuente de verdad (se puede compartir y la indexa Google)
export default async function Filters({ action, values = {}, extra, showCategory = true }) {
  const [categories, groups] = await Promise.all([getCategories(), getZoneGroups()]);
  const catOptions = categories.map((c) => ({ value: c.slug, label: c.name }));
  const zoneGroups = groups.map((g) => ({
    province: g.province,
    areas: g.areas.map((z) => ({ ...z, id: z.slug })), // el filtro usa el slug en la URL
  }));

  return (
    <form action={action} className="card grid gap-3 p-4 sm:grid-cols-2 lg:grid-cols-5">
      <div className="sm:col-span-2 lg:col-span-1">
        <label htmlFor="q" className="label">Buscar</label>
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-stone-400" />
          <input id="q" name="q" defaultValue={values.q ?? ""} placeholder="Ej: pérdida de agua" className="input pl-9" />
        </div>
      </div>
      {showCategory && <SelectField label="Rubro" name="rubro" options={catOptions} placeholder="Todos" defaultValue={values.rubro ?? ""} />}
      <ZoneSelect label="Zona" name="zona" groups={zoneGroups} defaultValue={values.zona} placeholder="Todas" />
      {extra}
      <div className="flex items-end">
        <button className="btn-dark w-full" type="submit">Buscar</button>
      </div>
    </form>
  );
}
