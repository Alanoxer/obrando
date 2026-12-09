import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { BadgeCheck, MapPin, Clock, Wrench, Users, Zap, Receipt } from "lucide-react";
import { getProfessionalBySlug } from "@/lib/queries/professionals";
import { Avatar } from "@/components/listings/Cards";
import { PortfolioGallery, CredentialsList, EducationList, ContactBox } from "@/components/profile/ProfileParts";
import ReportButton from "@/components/profile/ReportButton";
import { ROUTES, SITE, AVAILABILITY } from "@/config/site";
import { formatPrice } from "@/lib/format";

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const pro = await getProfessionalBySlug(slug);
  if (!pro || pro.status !== "published") return { title: "Perfil no disponible", robots: { index: false } };
  const category = pro.pro_categories?.[0]?.categories?.name;
  const title = `${pro.display_name}${category ? ` — ${category}` : ""}${pro.main_zone ? ` en ${pro.main_zone.name}` : ""}`;
  const description = pro.headline || pro.description?.slice(0, 160) || `Portafolio de ${pro.display_name} en ${SITE.name}`;
  const cover = pro.portfolio?.[0]?.images?.[0];
  return {
    title,
    description,
    alternates: { canonical: ROUTES.professional(slug) },
    openGraph: { title, description, images: cover ? [cover] : undefined },
  };
}

export default async function ProfessionalPage({ params, searchParams }) {
  const { slug } = await params;
  const { error } = await searchParams;
  const [pro, { userId }] = await Promise.all([getProfessionalBySlug(slug), auth()]);
  if (!pro) notFound();

  const isOwner = userId === pro.owner_id;
  const categories = (pro.pro_categories ?? []).map((r) => r.categories).filter(Boolean);
  const coverage = (pro.pro_zones ?? []).map((r) => r.zones).filter(Boolean);

  // Datos estructurados para Google. Sin calificaciones inventadas y sin teléfono (solo para usuarios registrados).
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": pro.kind === "empresa" ? "HomeAndConstructionBusiness" : "ProfessionalService",
    name: pro.display_name,
    description: pro.headline || pro.description?.slice(0, 300),
    url: `${SITE.url}${ROUTES.professional(slug)}`,
    image: pro.portfolio?.[0]?.images?.[0] ?? pro.avatar_url ?? undefined,
    areaServed: [pro.main_zone?.name, ...coverage.map((z) => z.name)].filter(Boolean),
    knowsAbout: categories.map((c) => c.name),
  };

  return (
    <div className="container-page py-8">
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }} />

      {pro.status !== "published" && isOwner && (
        <p className="mb-4 rounded-lg bg-amber-50 px-4 py-3 text-sm text-amber-900">
          Este perfil está en estado <strong>{pro.status === "draft" ? "borrador" : "pausado"}</strong>: solo vos lo ves.{" "}
          <Link href={ROUTES.editProfessional} className="font-semibold underline">Publicarlo</Link>
        </p>
      )}

      <div className="grid gap-8 lg:grid-cols-[1fr_340px]">
        <div className="space-y-8">
          <header className="card overflow-hidden">
            {pro.cover_url && <div className="relative aspect-[3/1] bg-stone-100"><Image src={pro.cover_url} alt="" fill className="object-cover" priority /></div>}
            <div className="flex flex-col gap-4 p-5 sm:flex-row sm:items-center">
              <Avatar url={pro.avatar_url} name={pro.display_name} size={80} />
              <div className="min-w-0 flex-1">
                <h1 className="flex flex-wrap items-center gap-2 text-2xl">
                  {pro.display_name}
                  {pro.verified && <span className="badge bg-blue-100 text-blue-800"><BadgeCheck size={14} /> Verificado</span>}
                </h1>
                {pro.headline && <p className="mt-1 text-stone-700">{pro.headline}</p>}
                <div className="mt-2 flex flex-wrap gap-2">
                  {categories.map((c) => (
                    <Link key={c.id} href={ROUTES.professionalsByCategory(c.slug)} className="badge bg-stone-100 text-stone-700 hover:bg-stone-200">{c.name}</Link>
                  ))}
                </div>
              </div>
            </div>
            <dl className="grid grid-cols-2 gap-px border-t border-stone-200 bg-stone-200 text-sm sm:grid-cols-4">
              {[
                [Receipt, "Precio", formatPrice(pro.pricing_type, pro.price_from)],
                [Clock, "Disponibilidad", AVAILABILITY[pro.availability]],
                [Wrench, "Experiencia", pro.years_experience != null ? `${pro.years_experience} años` : "—"],
                [Users, pro.kind === "empresa" ? "Equipo" : "Tipo", pro.kind === "empresa" ? `${pro.team_size ?? "—"} personas` : "Independiente"],
              ].map(([Icon, label, value]) => (
                <div key={label} className="bg-white p-3">
                  <dt className="flex items-center gap-1 text-xs text-stone-500"><Icon size={13} /> {label}</dt>
                  <dd className="mt-0.5 font-semibold">{value}</dd>
                </div>
              ))}
            </dl>
          </header>

          <div className="flex flex-wrap gap-2 text-sm">
            {pro.free_quote && <span className="badge bg-green-100 px-3 py-1 text-green-800">Presupuesto sin cargo</span>}
            {pro.emergency_service && <span className="badge bg-red-100 px-3 py-1 text-red-800"><Zap size={13} /> Urgencias 24 h</span>}
            {pro.availability_note && <span className="badge bg-stone-100 px-3 py-1 text-stone-700">{pro.availability_note}</span>}
          </div>

          {pro.description && (
            <section>
              <h2 className="mb-3 text-xl">Sobre mí</h2>
              <p className="whitespace-pre-line text-stone-700">{pro.description}</p>
            </section>
          )}

          <PortfolioGallery items={pro.portfolio} />
          <CredentialsList items={pro.credentials} />
          <EducationList items={pro.education} />

          {(pro.main_zone || coverage.length > 0) && (
            <section>
              <h2 className="mb-3 text-xl">Zonas de trabajo</h2>
              <div className="flex flex-wrap gap-2">
                {[pro.main_zone, ...coverage.filter((z) => z.id !== pro.main_zone?.id)].filter(Boolean).map((z) => (
                  <Link key={z.slug} href={categories[0] ? ROUTES.professionalsByCategoryZone(categories[0].slug, z.slug) : ROUTES.professionals} className="badge border border-stone-200 bg-white px-3 py-1 text-sm hover:bg-stone-100">
                    <MapPin size={13} /> {z.name}
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24 lg:self-start">
          <ContactBox
            contact={pro.contact}
            subjectType="professional"
            subjectId={pro.id}
            backPath={ROUTES.professional(slug)}
            ownerIsMe={isOwner}
            error={error}
            cta="Pedir presupuesto"
          />
          {!isOwner && <ReportButton subjectType="professional" subjectId={pro.id} />}
        </aside>
      </div>
    </div>
  );
}
