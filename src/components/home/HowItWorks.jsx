import Link from "next/link";
import { Home as HomeIcon, HardHat, Users, Check, ArrowRight } from "lucide-react";
import { ROUTES } from "@/config/site";

// Explica en la portada de qué trata Obrando y qué hace cada tipo de usuario.
const AUDIENCES = [
  {
    id: "propietarios",
    icon: HomeIcon,
    who: "Propietarios",
    title: "Necesito arreglar o construir",
    access: "Buscás sin registrarte",
    accessStyle: "bg-green-100 text-green-800",
    intro:
      "Encontrá al contratista, albañil, electricista, plomero o profesional que necesitás, ya sea particular o empresa.",
    points: [
      "Mirá su presentación: nombre, fotos de trabajos reales, experiencia, estudios y matrículas.",
      "Compará perfiles y elegí el que más te guste.",
      "Con una cuenta gratis ves su teléfono y le escribís para consultar y pedir presupuesto.",
    ],
    cta: { href: ROUTES.professionals, label: "Buscar profesionales", style: "btn-dark" },
  },
  {
    id: "profesionales",
    icon: HardHat,
    who: "Contratistas y profesionales",
    title: "Quiero conseguir clientes y personal",
    access: "Con registro gratis",
    accessStyle: "bg-brand-100 text-brand-700",
    intro:
      "Contratistas, electricistas, plomeros, albañiles, empresas y más: armá tu presentación y que los propietarios te encuentren.",
    points: [
      "Publicá fotos de tus obras, experiencia, estudios, matrículas y zonas donde trabajás.",
      "Recibí consultas directas de propietarios que buscan tus servicios.",
      "Publicá ofertas de empleo y buscá trabajadores para sumar a tu cuadrilla.",
    ],
    cta: { href: ROUTES.editProfessional, label: "Crear mi presentación", style: "btn-primary" },
  },
  {
    id: "trabajadores",
    icon: Users,
    who: "Trabajadores",
    title: "Busco trabajo en obra",
    access: "Con registro gratis",
    accessStyle: "bg-brand-100 text-brand-700",
    intro:
      "Albañiles, electricistas, ayudantes y otros oficios: publicá tu hoja de vida y que los contratistas te contacten.",
    points: [
      "Contá tu experiencia, estudios y disponibilidad.",
      "Los contratistas buscan, eligen y se comunican con vos para sumarte a su cuadrilla.",
      "Tu hoja de vida solo la ven usuarios registrados.",
    ],
    cta: { href: ROUTES.editCandidate, label: "Publicar mi hoja de vida", style: "btn-outline" },
  },
];

export default function HowItWorks() {
  return (
    <section aria-labelledby="como-funciona" className="border-b border-brand-100 bg-brand-50">
      <div className="container-page py-12 sm:py-16">
        <div className="max-w-3xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand-700">Bienvenido a Obrando</p>
          <h2 id="como-funciona" className="mt-2 text-3xl leading-tight sm:text-4xl">
            ¿Cómo funciona Obrando?
          </h2>
          <p className="mt-3 text-lg text-stone-700">
            Es el lugar donde se encuentran quienes necesitan una obra, quienes la hacen y quienes trabajan en ella.
            Elegí tu caso:
          </p>
        </div>

        <div className="mt-8 grid gap-5 lg:grid-cols-3">
          {AUDIENCES.map(({ id, icon: Icon, who, title, access, accessStyle, intro, points, cta }, i) => (
            <article key={id} className="card flex flex-col p-6">
              <div className="flex items-start justify-between gap-3">
                <span className="grid h-12 w-12 place-items-center rounded-xl bg-stone-900 text-brand-400">
                  <Icon size={24} aria-hidden="true" />
                </span>
                <span className={`badge ${accessStyle}`}>{access}</span>
              </div>

              <p className="mt-4 text-sm font-semibold text-stone-500">
                {i + 1}. {who}
              </p>
              <h3 className="mt-1 text-xl">{title}</h3>
              <p className="mt-2 text-stone-700">{intro}</p>

              <ul className="mt-4 space-y-2.5 text-sm text-stone-700">
                {points.map((p) => (
                  <li key={p} className="flex gap-2">
                    <Check size={16} className="mt-0.5 shrink-0 text-brand-600" aria-hidden="true" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>

              <div className="mt-auto pt-6">
                <Link href={cta.href} className={`${cta.style} w-full`}>
                  {cta.label} <ArrowRight size={16} aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>

        <p className="mt-6 text-sm text-stone-600">
          Crear una cuenta es gratis. Los precios y las condiciones los acordás directamente con la otra parte.
        </p>
      </div>
    </section>
  );
}