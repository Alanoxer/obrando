import Link from "next/link";
import { listProfessionals } from "@/lib/queries/professionals";
import { getCategories } from "@/lib/queries/catalogs";
import { SelectField } from "@/components/forms/Fields";
import { ROUTES, LISTING_ORDER } from "@/config/site";
import Filters from "./Filters";
import Pagination from "./Pagination";
import { ProCard } from "./Cards";

// Usado por /profesionales y por las páginas SEO /profesionales/[rubro]/[zona]
export default async function ProfessionalsListing({ rubro, zona, searchParams = {}, basePath = ROUTES.professionals }) {
  const filters = {
    q: searchParams.q,
    rubro: rubro ?? searchParams.rubro,
    zona: zona ?? searchParams.zona,
    orden: searchParams.orden,
    page: searchParams.page,
  };
  const { items, total, page, pages, category, zone } = await listProfessionals(filters);
  const categories = await getCategories();

  const orderOptions = Object.entries(LISTING_ORDER).map(([value, o]) => ({ value, label: o.label }));
  const title = [category?.name ?? "Profesionales de la construcción", zone ? `en ${zone.name}` : null].filter(Boolean).join(" ");

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl sm:text-3xl">{title}</h1>
      <p className="mt-1 text-stone-600">
        {total === 0 ? "Todavía no hay resultados." : `${total} ${total === 1 ? "profesional" : "profesionales"} con portafolio publicado`}
      </p>

      <div className="mt-5">
        <Filters
          action={ROUTES.professionals}
          values={filters}
          extra={<SelectField label="Ordenar por" name="orden" options={orderOptions} defaultValue={filters.orden ?? "recientes"} />}
        />
      </div>

      {items.length > 0 ? (
        <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {items.map((p) => <ProCard key={p.id} pro={p} />)}
        </div>
      ) : (
        <div className="card mt-6 p-10 text-center">
          <p className="font-semibold">No encontramos profesionales con esos filtros</p>
          <p className="mt-1 text-sm text-stone-600">Probá con otra zona o rubro, o sacá algún filtro.</p>
          <Link href={ROUTES.professionals} className="btn-outline mt-4">Ver todos</Link>
        </div>
      )}

      <Pagination basePath={basePath} params={{ q: filters.q, orden: filters.orden, ...(basePath === ROUTES.professionals ? { rubro: filters.rubro, zona: filters.zona } : {}) }} page={page} pages={pages} />

      {/* Enlaces internos a otros rubros: ayudan a navegar y al SEO */}
      {category && (
        <section className="mt-12">
          <h2 className="mb-3 text-lg">Otros rubros</h2>
          <div className="flex flex-wrap gap-2">
            {categories.filter((c) => c.id !== category.id).slice(0, 14).map((c) => (
              <Link key={c.id} href={zone ? ROUTES.professionalsByCategoryZone(c.slug, zone.slug) : ROUTES.professionalsByCategory(c.slug)} className="badge border border-stone-200 bg-white px-3 py-1 text-sm hover:bg-stone-100">
                {c.name}
              </Link>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
