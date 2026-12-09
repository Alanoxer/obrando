import { auth } from "@clerk/nextjs/server";
import CandidateForm from "@/components/forms/CandidateForm";
import { CredentialsManager } from "@/components/forms/PortfolioManager";
import { getMyCandidate } from "@/lib/queries/candidates";
import { getMyProfessional } from "@/lib/queries/professionals";
import { getCategories, getZoneGroups } from "@/lib/queries/catalogs";

export const metadata = { title: "Mi hoja de vida" };

export default async function Page() {
  const { userId } = await auth();
  // Las credenciales (matrículas, cursos) se comparten con el perfil profesional
  const [candidate, mine, categories, zoneGroups] = await Promise.all([
    getMyCandidate(userId),
    getMyProfessional(userId),
    getCategories(),
    getZoneGroups(),
  ]);

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl">Mi hoja de vida</h1>
        <p className="mt-1 text-stone-600">Presentate a los contratistas: experiencia, estudios y disponibilidad.</p>
      </div>
      <CandidateForm candidate={candidate} contact={mine.contact} categories={categories} zoneGroups={zoneGroups} />
      <CredentialsManager items={mine.credentials} />
    </div>
  );
}
