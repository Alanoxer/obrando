import Link from "next/link";
import { SITE, ROUTES } from "@/config/site";

export default function Footer() {
  return (
    <footer className="mt-16 border-t border-stone-200 bg-white">
      <div className="container-page grid gap-8 py-10 sm:grid-cols-3">
        <div>
          <p className="text-lg font-extrabold">{SITE.name}</p>
          <p className="mt-2 max-w-xs text-sm text-stone-600">{SITE.description}</p>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Explorar</p>
          <ul className="space-y-1 text-sm text-stone-600">
            <li><Link className="hover:underline" href={ROUTES.professionals}>Profesionales</Link></li>
            <li><Link className="hover:underline" href={ROUTES.jobs}>Empleos</Link></li>
            <li><Link className="hover:underline" href={ROUTES.candidates}>Candidatos</Link></li>
          </ul>
        </div>
        <div>
          <p className="mb-2 text-sm font-semibold">Cuenta</p>
          <ul className="space-y-1 text-sm text-stone-600">
            <li><Link className="hover:underline" href={ROUTES.dashboard}>Mi panel</Link></li>
            <li><Link className="hover:underline" href={ROUTES.help}>Ayuda</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-stone-100 py-4 text-center text-xs text-stone-500">
        © {new Date().getFullYear()} {SITE.name}. Todos los derechos reservados.
      </div>
    </footer>
  );
}
