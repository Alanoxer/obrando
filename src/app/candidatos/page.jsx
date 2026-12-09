import { listCandidates } from "@/lib/queries/candidates";
import Filters from "@/components/listings/Filters";
import Pagination from "@/components/listings/Pagination";
import { CandidateCard } from "@/components/listings/Cards";
import { SelectField } from "@/components/forms/Fields";
import { ROUTES, CANDIDATE_AVAILABILITY } from "@/config/site";

// Contiene datos personales: solo con sesión (lo exige el middleware y RLS) y sin indexar
export const metadata = {
  title: "Candidatos",
  description: "Personas del rubro de la construcción que buscan trabajo.",
  robots: { index: false, follow: false },
};

export default async function CandidatesPage({ searchParams }) {
  const sp = await searchParams;
  const { items, total, page, pages } = await listCandidates({ q: sp.q, rubro: sp.rubro, zona: sp.zona, disponibilidad: sp.disponibilidad, page: sp.page });
  const options = Object.entries(CANDIDATE_AVAILABILITY).map(([value, label]) => ({ value, label }));

  return (
    <div className="container-page py-8">
      <h1 className="text-2xl sm:text-3xl">Candidatos</h1>
      <p className="mt-1 text-stone-600">{total} {total === 1 ? "persona busca" : "personas buscan"} trabajo</p>

      <div className="mt-5">
        <Filters action={ROUTES.candidates} values={sp} extra={<SelectField label="Disponibilidad" name="disponibilidad" options={options} placeholder="Cualquiera" defaultValue={sp.disponibilidad ?? ""} />} />
      </div>

      {items.length > 0 ? (
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.map((c) => <CandidateCard key={c.id} candidate={c} />)}</div>
      ) : (
        <div className="card mt-6 p-10 text-center text-stone-600">No hay candidatos con esos filtros.</div>
      )}
      <Pagination basePath={ROUTES.candidates} params={sp} page={page} pages={pages} />
    </div>
  );
}
