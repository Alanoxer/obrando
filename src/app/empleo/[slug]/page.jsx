import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { MapPin, Briefcase, Calendar, Users, Timer } from "lucide-react";
import { getJobBySlug } from "@/lib/queries/jobs";
import { ContactBox } from "@/components/profile/ProfileParts";
import ReportButton from "@/components/profile/ReportButton";
import { ROUTES, SITE, JOB_TYPES } from "@/config/site";
import { formatPayRange, formatDate } from "@/lib/format";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const job = await getJobBySlug(slug);
  if (!job || job.status !== "open") return { title: "Oferta no disponible", robots: { index: false } };
  return {
    title: `${job.title}${job.zone ? ` en ${job.zone.name}` : ""}`,
    description: job.description.slice(0, 160),
    alternates: { canonical: ROUTES.job(slug) },
  };
}

export default async function JobPage({ params, searchParams }) {
  const { slug } = await params;
  const { error } = await searchParams;
  const [job, { userId }] = await Promise.all([getJobBySlug(slug), auth()]);
  if (!job) notFound();

  const isOwner = userId === job.owner_id;
  const type = JOB_TYPES[job.job_type] ?? JOB_TYPES.default;

  // JobPosting para Google for Jobs (sin datos de contacto personales)
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "JobPosting",
    title: job.title,
    description: job.description,
    datePosted: job.created_at,
    validThrough: job.expires_at ?? undefined,
    employmentType: { "full-time": "FULL_TIME", "part-time": "PART_TIME", por_obra: "CONTRACTOR", freelance: "CONTRACTOR" }[job.job_type],
    hiringOrganization: { "@type": "Organization", name: SITE.name, sameAs: SITE.url },
    jobLocation: {
      "@type": "Place",
      address: { "@type": "PostalAddress", addressLocality: job.zone?.name ?? job.location_text ?? "Buenos Aires", addressCountry: SITE.country },
    },
    ...(job.pay_min || job.pay_max
      ? {
          baseSalary: {
            "@type": "MonetaryAmount",
            currency: SITE.currency,
            value: {
              "@type": "QuantitativeValue",
              minValue: job.pay_min ?? undefined,
              maxValue: job.pay_max ?? undefined,
              unitText: { hora: "HOUR", dia: "DAY", semana: "WEEK", quincena: "WEEK", mes: "MONTH" }[job.pay_frequency] ?? "MONTH",
            },
          },
        }
      : {}),
  };

  return (
    <div className="container-page py-8">
      {job.status === "open" && <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />}
      <Link href={ROUTES.jobs} className="text-sm text-stone-600 hover:underline">← Volver a empleos</Link>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_340px]">
        <article className="space-y-6">
          <header className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="text-2xl">{job.title}</h1>
              <span className={`badge ${type.style}`}>{type.label}</span>
            </div>
            <p className="mt-2 text-xl font-bold text-brand-700">{formatPayRange(job.pay_min, job.pay_max, job.pay_frequency)}</p>
            <ul className="mt-4 grid gap-2 text-sm text-stone-700 sm:grid-cols-2">
              {job.category && <li className="flex items-center gap-2"><Briefcase size={16} className="text-stone-500" />{job.category.name}</li>}
              {(job.zone || job.location_text) && <li className="flex items-center gap-2"><MapPin size={16} className="text-stone-500" />{[job.zone?.name, job.location_text].filter(Boolean).join(" · ")}</li>}
              <li className="flex items-center gap-2"><Users size={16} className="text-stone-500" />{job.positions} {job.positions === 1 ? "vacante" : "vacantes"}</li>
              {job.start_date && <li className="flex items-center gap-2"><Calendar size={16} className="text-stone-500" />Inicio: {formatDate(job.start_date)}</li>}
              {job.duration_text && <li className="flex items-center gap-2"><Timer size={16} className="text-stone-500" />{job.duration_text}</li>}
            </ul>
          </header>

          {job.status !== "open" && isOwner && (
            <p className="rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">Esta oferta está {job.status === "paused" ? "pausada" : "cerrada"}: solo vos la ves.</p>
          )}

          <section>
            <h2 className="mb-2 text-xl">Descripción</h2>
            <p className="whitespace-pre-line text-stone-700">{job.description}</p>
          </section>
          {job.requirements && (
            <section>
              <h2 className="mb-2 text-xl">Requisitos</h2>
              <p className="whitespace-pre-line text-stone-700">{job.requirements}</p>
            </section>
          )}
        </article>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <ContactBox contact={job.contact} subjectType="job" subjectId={job.id} backPath={ROUTES.job(slug)} ownerIsMe={isOwner} error={error} cta="Postularme" />
          {!isOwner && <ReportButton subjectType="job" subjectId={job.id} />}
        </aside>
      </div>
    </div>
  );
}
