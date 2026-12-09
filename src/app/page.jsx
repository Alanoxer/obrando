import Link from "next/link";
import { Search, Hammer, Zap, Wrench, PaintRoller, Home as HomeIcon, Flame, HardHat, Ruler, ArrowRight, Camera, ShieldCheck, MessageCircle } from "lucide-react";
import { getCategories, getZoneGroups } from "@/lib/queries/catalogs";
import { getLatestProfessionals } from "@/lib/queries/professionals";
import { getLatestJobs } from "@/lib/queries/jobs";
import { ProCard, JobCard } from "@/components/listings/Cards";
import { SelectField, ZoneSelect } from "@/components/forms/Fields";
import { SITE, ROUTES } from "@/config/site";
import HowItWorks from "@/components/home/HowItWorks";

const ICONS = { plomeria: Wrench, electricidad: Zap, albanileria: Hammer, pintura: PaintRoller, techos: HomeIcon, gasista: Flame, arquitectura: Ruler };

export default async function HomePage() {
  const [categories, groups, pros, jobs] = await Promise.all([getCategories(), getZoneGroups(), getLatestProfessionals(6), getLatestJobs(4)]);
  const zoneGroups = groups.map((g) => ({ province: g.province, areas: g.areas.map((z) => ({ ...z, id: z.slug })) }));
  const popular = ["plomeria", "electricidad", "albanileria", "pintura", "gasista", "techos", "climatizacion", "arquitectura"]
    .map((slug) => categories.find((c) => c.slug === slug))
    .filter(Boolean);

  return (
    <>
          <HowItWorks />

      <section className="bg-stone-900 text-white">
        <div className="container-page py-14 sm:py-20">
          <h1 className="max-w-2xl text-3xl leading-tight sm:text-5xl">{SITE.tagline}</h1>
          <p className="mt-4 max-w-xl text-stone-300">Mirá fotos de trabajos reales, matrículas y disponibilidad, y contactá directo. Sin intermediarios.</p>

          <form action={ROUTES.professionals} className="mt-8 grid gap-3 rounded-xl bg-white p-4 text-stone-900 sm:grid-cols-[1fr_1fr_1fr_auto]">
            <SelectField label="¿Qué necesitás?" name="rubro" options={categories.map((c) => ({ value: c.slug, label: c.name }))} placeholder="Todos los rubros" />
            <ZoneSelect label="¿Dónde?" name="zona" groups={zoneGroups} placeholder="Toda la zona" />
            <div>
              <label htmlFor="q" className="label">Palabra clave</label>
              <input id="q" name="q" className="input" placeholder="Ej: pérdida, tablero" />
            </div>
            <button className="btn-primary self-end py-2.5"><Search size={18} /> Buscar</button>
          </form>

          <div className="mt-5 flex flex-wrap gap-2">
            {popular.map((c) => {
              const Icon = ICONS[c.slug] ?? HardHat;
              return (
                <Link key={c.id} href={ROUTES.professionalsByCategory(c.slug)} className="inline-flex items-center gap-1.5 rounded-full border border-white/20 px-3 py-1.5 text-sm hover:bg-white/10">
                  <Icon size={15} /> {c.name}
                </Link>
              );
            })}
          </div>
        </div>
      </section>

      <section className="container-page grid gap-6 py-12 sm:grid-cols-3">
        {[
          [Camera, "Mirá el trabajo antes de contratar", "Cada profesional muestra fotos de obras terminadas, su experiencia y estudios."],
          [ShieldCheck, "Matrículas a la vista", "Los profesionales declaran sus matrículas y seguros; las verificadas llevan una insignia."],
          [MessageCircle, "Hablá directo", "Escribile por el chat o llamalo. Pedí presupuesto sin pasar por intermediarios."],
        ].map(([Icon, title, text]) => (
          <div key={title} className="flex gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-lg bg-brand-100 text-brand-700"><Icon size={22} /></span>
            <div>
              <h2 className="text-base">{title}</h2>
              <p className="mt-1 text-sm text-stone-600">{text}</p>
            </div>
          </div>
        ))}
      </section>

      {pros.length > 0 && (
        <section className="container-page pb-12">
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-2xl">Profesionales destacados</h2>
            <Link href={ROUTES.professionals} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">Ver todos <ArrowRight size={15} /></Link>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">{pros.map((p) => <ProCard key={p.id} pro={p} />)}</div>
        </section>
      )}

      {jobs.length > 0 && (
        <section className="container-page pb-12">
          <div className="mb-5 flex items-end justify-between">
            <h2 className="text-2xl">Últimas ofertas de empleo</h2>
            <Link href={ROUTES.jobs} className="inline-flex items-center gap-1 text-sm font-medium text-brand-700 hover:underline">Ver todas <ArrowRight size={15} /></Link>
          </div>
          <div className="grid gap-4 md:grid-cols-2">{jobs.map((j) => <JobCard key={j.id} job={j} />)}</div>
        </section>
      )}

      <section className="container-page pb-4">
        <div className="grid gap-4 md:grid-cols-2">
          <div className="rounded-2xl bg-brand-500 p-8 text-stone-900">
            <h2 className="text-2xl">¿Sos contratista o profesional?</h2>
            <p className="mt-2 max-w-md text-stone-800">Armá tu portafolio gratis con las fotos de tus mejores trabajos y que te encuentren los clientes de tu zona.</p>
            <Link href={ROUTES.editProfessional} className="btn-dark mt-5">Crear mi portafolio</Link>
          </div>
          <div className="rounded-2xl bg-stone-900 p-8 text-white">
            <h2 className="text-2xl">¿Buscás trabajo en obra?</h2>
            <p className="mt-2 max-w-md text-stone-300">Publicá tu hoja de vida y que los contratistas te escriban. Solo la ven usuarios registrados.</p>
            <Link href={ROUTES.editCandidate} className="btn-primary mt-5">Publicar mi hoja de vida</Link>
          </div>
        </div>
      </section>
    </>
  );
}
