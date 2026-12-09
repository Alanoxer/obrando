import ProfessionalsListing from "@/components/listings/ProfessionalsListing";

export const metadata = {
  title: "Profesionales de la construcción",
  description: "Plomeros, electricistas, albañiles, gasistas, pintores y más, con fotos de sus trabajos, matrículas y datos de contacto.",
  alternates: { canonical: "/profesionales" },
};

export default async function Page({ searchParams }) {
  return <ProfessionalsListing searchParams={await searchParams} />;
}
