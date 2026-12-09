import { auth } from "@clerk/nextjs/server";
import ProProfileForm from "@/components/forms/ProProfileForm";
import { PortfolioManager, CredentialsManager } from "@/components/forms/PortfolioManager";
import { getMyProfessional } from "@/lib/queries/professionals";
import { getCategories, getZoneGroups } from "@/lib/queries/catalogs";

export const metadata = { title: "Mi perfil profesional" };

export default async function Page() {
  const { userId } = await auth();
  const [{ pro, contact, credentials, portfolio }, categories, zoneGroups] = await Promise.all([
    getMyProfessional(userId),
    getCategories(),
    getZoneGroups(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl">Perfil profesional</h1>
        <p className="mt-1 text-stone-600">Completá tu perfil, sumá fotos de tus trabajos y tus matrículas.</p>
      </div>
      <ProProfileForm pro={pro} contact={contact} categories={categories} zoneGroups={zoneGroups} />
      <PortfolioManager items={portfolio} zoneGroups={zoneGroups} hasProfile={!!pro} />
      <CredentialsManager items={credentials} />
    </div>
  );
}
