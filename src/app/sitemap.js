import { SITE, ROUTES } from "@/config/site";
import { getCategories, getZones } from "@/lib/queries/catalogs";
import { getPublishedProfessionalSlugs } from "@/lib/queries/professionals";
import { getOpenJobSlugs } from "@/lib/queries/jobs";

export const dynamic = "force-dynamic";

export default async function sitemap() {
  const [categories, zones, pros, jobs] = await Promise.all([getCategories(), getZones(), getPublishedProfessionalSlugs(), getOpenJobSlugs()]);
  const url = (path) => `${SITE.url}${path}`;
  // Páginas rubro + zona más buscadas: se limitan a CABA y sus barrios
  const caba = zones.find((z) => z.slug === "caba");
  const barrios = zones.filter((z) => z.parent_id === caba?.id);

  return [
    { url: url("/"), changeFrequency: "daily", priority: 1 },
    { url: url(ROUTES.professionals), changeFrequency: "daily", priority: 0.9 },
    { url: url(ROUTES.jobs), changeFrequency: "daily", priority: 0.8 },
    ...categories.map((c) => ({ url: url(ROUTES.professionalsByCategory(c.slug)), changeFrequency: "weekly", priority: 0.7 })),
    ...categories.flatMap((c) => barrios.map((z) => ({ url: url(ROUTES.professionalsByCategoryZone(c.slug, z.slug)), changeFrequency: "weekly", priority: 0.5 }))),
    ...pros.map((p) => ({ url: url(ROUTES.professional(p.slug)), lastModified: p.updated_at, priority: 0.6 })),
    ...jobs.map((j) => ({ url: url(ROUTES.job(j.slug)), lastModified: j.updated_at, priority: 0.6 })),
  ];
}
