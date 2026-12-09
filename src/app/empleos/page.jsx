import Link from "next/link";
import { listJobs } from "@/lib/queries/jobs";
import Filters from "@/components/listings/Filters";
import Pagination from "@/components/listings/Pagination";
import { JobCard } from "@/components/listings/Cards";
import { SelectField } from "@/components/forms/Fields";
import { ROUTES, JOB_TYPES } from "@/config/site";

export const metadata = {
  title: "Empleos en construcción",
  description: "Ofertas de trabajo de contratistas y empresas: albañiles, electricistas, plomeros, ayudantes de obra y más.",
  alternates: { canonical: "/empleos" },
};

export default async function JobsPage({ searchParams }) {
  const sp = await searchParams;
  const { items, total, page, pages } = await listJobs({ q: sp.q, rubro: sp.rubro, zona: sp.zona, tipo: sp.tipo, page: sp.page });
  const typeOptions = Object.entries(JOB_TYPES).filter(([k]) => k !== "default").map(([value, t]) => ({ value, label: t.label }));

  return (
    <div className="container-page py-8">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl">Empleos en construcción</h1>
          <p className="mt-1 text-stone-600">{total} {total === 1 ? "oferta abierta" : "ofertas abiertas"}</p>
        </div>
        <Link href={ROUTES.newJob} className="btn-primary">Publicar una oferta</Link>
      </div>

      <div className="mt-5">
        <Filters action={ROUTES.jobs} values={sp} extra={<SelectField label="Tipo" name="tipo" options={typeOptions} placeholder="Todos" defaultValue={sp.tipo ?? ""} />} />
      </div>

      {items.length > 0 ? (
        <div className="mt-6 grid gap-4 md:grid-cols-2">{items.map((j) => <JobCard key={j.id} job={j} />)}</div>
      ) : (
        <div className="card mt-6 p-10 text-center">
          <p className="font-semibold">No hay ofertas con esos filtros</p>
          <Link href={ROUTES.jobs} className="btn-outline mt-4">Ver todas</Link>
        </div>
      )}
      <Pagination basePath={ROUTES.jobs} params={sp} page={page} pages={pages} />
    </div>
  );
}
