import Link from "next/link";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import { HardHat } from "lucide-react";
import { SITE, ROUTES, NAV_LINKS } from "@/config/site";
import NotificationsBell from "@/components/notifications/NotificationsBell";
import MobileMenu from "./MobileMenu";

export default function Header() {
  return (
    <header className="sticky top-0 z-40 border-b border-stone-200 bg-white/95 backdrop-blur">
      <div className="container-page flex h-16 items-center justify-between gap-4">
        {/* <Link href={ROUTES.home} className="flex items-center gap-2 text-xl font-extrabold">
          <span className="grid h-9 w-9 place-items-center rounded-lg bg-brand-500 text-stone-900">
            <HardHat size={20} />
          </span>
          {SITE.name}
        </Link> */}
        <Link href="/"><img src="/obrando-icono.png" alt="Obrando" className="h-12 w-auto object-contain" /></Link>

        <nav className="hidden items-center gap-1 md:flex">
          {NAV_LINKS.map((l) => (
            <Link key={l.href} href={l.href} className="rounded-lg px-3 py-2 text-sm font-medium text-stone-700 hover:bg-stone-100">
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2">
          <SignedOut>
            <Link href="/iniciar-sesion" className="btn-outline hidden sm:inline-flex">Ingresar</Link>
            <Link href="/registrarse" className="btn-primary">Publicar gratis</Link>
          </SignedOut>
          <SignedIn>
            <Link href={ROUTES.dashboard} className="btn-outline hidden sm:inline-flex">Mi panel</Link>
            <Link href={ROUTES.messages} className="btn-outline hidden sm:inline-flex">Mensajes</Link>
            <NotificationsBell />
            <UserButton />
          </SignedIn>
          <MobileMenu links={NAV_LINKS} />
        </div>
      </div>
    </header>
  );
}
