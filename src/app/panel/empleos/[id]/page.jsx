import { notFound } from "next/navigation";
import { auth } from "@clerk/nextjs/server";
import JobForm from "@/components/forms/JobForm";
import { getCategories, getZoneGroups } from "@/lib/queries/catalogs";
import { getMyJob } from "@/lib/queries/jobs";
import { getMyProfessional } from "@/lib/queries/professionals";

export const metadata = { title: "Editar oferta" };

export default async function Page({ params }) {
  const { id } = await params;
  const { userId } = await auth();
  const [job, categories, zoneGroups, mine] = await Promise.all([getMyJob(id, userId), getCategories(), getZoneGroups(), getMyProfessional(userId)]);
  if (!job) notFound();
  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <h1 className="text-2xl sm:text-3xl">Editar oferta</h1>
      <JobForm job={job} contact={mine.contact} categories={categories} zoneGroups={zoneGroups} />
    </div>
  );
}
