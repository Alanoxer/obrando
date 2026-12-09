import { auth } from "@clerk/nextjs/server";
import Link from "next/link";
import { ensureProfile } from "@/lib/profiles";
import { ROUTES } from "@/config/site";

export const metadata = { title: "Mi panel", robots: { index: false, follow: false } };

const tabs = [
  { href: ROUTES.dashboard, label: "Resumen" },
  { href: ROUTES.editProfessional, label: "Perfil profesional" },
  { href: ROUTES.editCandidate, label: "Hoja de vida" },
  { href: ROUTES.newJob, label: "Publicar empleo" },
];

export default async function PanelLayout({ children }) {
  const { userId } = await auth();
  await ensureProfile(userId);
  return (
    <div className="container-page py-8">
      <nav className="mb-6 flex gap-1 overflow-x-auto border-b border-stone-200 pb-2">
        {tabs.map((t) => (
          <Link key={t.href} href={t.href} className="whitespace-nowrap rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
            {t.label}
          </Link>
        ))}
      </nav>
      {children}
    </div>
  );
}
