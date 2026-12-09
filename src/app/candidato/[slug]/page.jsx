import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { MapPin, Clock, Car, Wrench, Plane, FileDown, Briefcase } from "lucide-react";
import { getCandidateBySlug } from "@/lib/queries/candidates";
import { Avatar } from "@/components/listings/Cards";
import { ContactBox, CredentialsList, EducationList, PortfolioGallery } from "@/components/profile/ProfileParts";
import ReportButton from "@/components/profile/ReportButton";
import { ROUTES, CANDIDATE_AVAILABILITY, JOB_TYPES } from "@/config/site";
import { formatMoney } from "@/lib/format";
import { PAY_FREQUENCIES } from "@/config/site";

export const metadata = { title: "Hoja de vida", robots: { index: false, follow: false } };

export default async function CandidatePage({ params, searchParams }) {
  const { slug } = await params;
  const { error } = await searchParams;
  const [c, { userId }] = await Promise.all([getCandidateBySlug(slug), auth()]);
  if (!c) notFound();

  const isOwner = userId === c.owner_id;
  const categories = (c.candidate_categories ?? []).map((r) => r.categories).filter(Boolean);

  return (
    <div className="container-page py-8">
      <Link href={ROUTES.candidates} className="text-sm text-stone-600 hover:underline">← Volver a candidatos</Link>
      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <header className="card flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
            <Avatar url={c.avatar_url} name={c.display_name} size={80} />
            <div className="min-w-0 flex-1">
              <h1 className="text-2xl">{c.display_name}</h1>
              {c.headline && <p className="mt-1 text-stone-700">{c.headline}</p>}
              <div className="mt-2 flex flex-wrap gap-2">{categories.map((cat) => <span key={cat.slug} className="badge bg-stone-100 text-stone-700">{cat.name}</span>)}</div>
            </div>
          </header>

          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-stone-700">
            <li className="flex items-center gap-1.5"><Clock size={16} />{CANDIDATE_AVAILABILITY[c.availability]}</li>
            {c.main_zone && <li className="flex items-center gap-1.5"><MapPin size={16} />{c.main_zone.name}</li>}
            {c.years_experience != null && <li className="flex items-center gap-1.5"><Wrench size={16} />{c.years_experience} años de experiencia</li>}
            {c.has_vehicle && <li className="flex items-center gap-1.5"><Car size={16} />Tiene vehículo</li>}
            {c.has_own_tools && <li className="flex items-center gap-1.5"><Wrench size={16} />Herramientas propias</li>}
            {c.can_travel && <li className="flex items-center gap-1.5"><Plane size={16} />Puede viajar</li>}
            {c.desired_pay_min && <li>Pretensión: {formatMoney(c.desired_pay_min)}{c.pay_frequency && c.pay_frequency !== "a_convenir" ? ` / ${PAY_FREQUENCIES[c.pay_frequency]}` : ""}</li>}
          </ul>

          {c.job_types?.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {c.job_types.map((t) => <span key={t} className={`badge ${(JOB_TYPES[t] ?? JOB_TYPES.default).style}`}>{(JOB_TYPES[t] ?? { label: t }).label}</span>)}
            </div>
          )}

          {c.summary && (
            <section>
              <h2 className="mb-3 text-xl">Presentación</h2>
              <p className="whitespace-pre-line text-stone-700">{c.summary}</p>
            </section>
          )}

          {c.skills?.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl">Habilidades</h2>
              <div className="flex flex-wrap gap-2">{c.skills.map((s) => <span key={s} className="badge border border-stone-200 bg-white px-3 py-1 text-sm">{s}</span>)}</div>
            </section>
          )}

          {c.experience?.length > 0 && (
            <section>
              <h2 className="mb-3 text-xl">Experiencia laboral</h2>
              <ul className="space-y-3">
                {c.experience.map((e, i) => (
                  <li key={i} className="card flex gap-3 p-4 text-sm">
                    <Briefcase size={18} className="mt-0.5 shrink-0 text-stone-500" />
                    <div>
                      <p className="font-semibold">{e.puesto || "Trabajo"} — {e.empresa}</p>
                      {(e.desde || e.hasta) && <p className="text-xs text-stone-500">{e.desde} {e.hasta ? `– ${e.hasta}` : "– actualidad"}</p>}
                      {e.descripcion && <p className="mt-1 text-stone-700">{e.descripcion}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <EducationList items={c.education} />
          <CredentialsList items={c.credentials} />
          <PortfolioGallery items={c.portfolio} />

          {c.cvUrl && (
            <a href={c.cvUrl} target="_blank" rel="noopener noreferrer" className="btn-outline"><FileDown size={18} /> Descargar hoja de vida (PDF)</a>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <ContactBox contact={c.contact} subjectType="candidate" subjectId={c.id} backPath={ROUTES.candidate(slug)} ownerIsMe={isOwner} error={error} cta="Contactar" />
          {!isOwner && <ReportButton subjectType="candidate" subjectId={c.id} />}
        </aside>
      </div>
    </div>
  );
}
