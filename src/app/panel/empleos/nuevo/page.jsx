import { auth } from "@clerk/nextjs/server";
import JobForm from "@/components/forms/JobForm";
import { getCategories, getZoneGroups } from "@/lib/queries/catalogs";
import { getMyProfessional } from "@/lib/queries/professionals";

export const metadata = { title: "Publicar una oferta de empleo" };

export default async function Page() {
  const { userId } = await auth();
  const [categories, zoneGroups, mine] = await Promise.all([getCategories(), getZoneGroups(), getMyProfessional(userId)]);
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-2xl sm:text-3xl">Publicar una oferta</h1>
        <p className="mt-1 text-stone-600">La oferta queda visible 45 días y podés renovarla desde tu panel.</p>
      </div>
      <JobForm contact={mine.contact} categories={categories} zoneGroups={zoneGroups} />
    </div>
  );
}
