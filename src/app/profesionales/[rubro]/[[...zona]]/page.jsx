import { notFound } from "next/navigation";
import ProfessionalsListing from "@/components/listings/ProfessionalsListing";
import { findCategoryBySlug, resolveZone } from "@/lib/queries/catalogs";
import { ROUTES } from "@/config/site";

// /profesionales/plomeria            -> plomeros de toda la zona de cobertura
// /profesionales/plomeria/palermo    -> plomeros en Palermo (lo que la gente busca en Google)
export async function generateMetadata({ params }) {
  const { rubro, zona } = await params;
  const [category, zone] = await Promise.all([findCategoryBySlug(rubro), resolveZone(zona?.[0])]);
  if (!category) return {};
  const place = zone ? ` en ${zone.name}` : "";
  const path = zone ? ROUTES.professionalsByCategoryZone(rubro, zone.slug) : ROUTES.professionalsByCategory(rubro);
  return {
    title: `${category.name}${place}: profesionales con portafolio`,
    description: `Encontrá profesionales de ${category.name.toLowerCase()}${place}. Mirá fotos de sus trabajos, matrículas, disponibilidad y contactalos directo.`,
    alternates: { canonical: path },
  };
}

export default async function Page({ params, searchParams }) {
  const { rubro, zona } = await params;
  if (zona && zona.length > 1) notFound();
  const [category, zone] = await Promise.all([findCategoryBySlug(rubro), resolveZone(zona?.[0])]);
  if (!category || (zona?.length && !zone)) notFound();
  const path = zone ? ROUTES.professionalsByCategoryZone(rubro, zone.slug) : ROUTES.professionalsByCategory(rubro);
  return <ProfessionalsListing rubro={rubro} zona={zone?.slug} searchParams={await searchParams} basePath={path} />;
}
