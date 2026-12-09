import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { HardHat, UserRound, Megaphone, Pause, Play, XCircle, Trash2, Pencil } from "lucide-react";
import { getMyProfessional } from "@/lib/queries/professionals";
import { getMyCandidate } from "@/lib/queries/candidates";
import { getMyJobs } from "@/lib/queries/jobs";
import { setJobStatus, deleteJob } from "@/app/actions";
import { ROUTES } from "@/config/site";
import { timeAgo, formatDate } from "@/lib/format";

const STATUS = {
  draft: ["Borrador", "bg-stone-100 text-stone-700"],
  published: ["Publicado", "bg-green-100 text-green-800"],
  paused: ["Pausado", "bg-amber-100 text-amber-800"],
  open: ["Abierta", "bg-green-100 text-green-800"],
  closed: ["Cerrada", "bg-stone-200 text-stone-700"],
};

function Status({ value }) {
  const [label, style] = STATUS[value] ?? STATUS.draft;
  return <span className={`badge ${style}`}>{label}</span>;
}

export default async function Dashboard() {
  const { userId } = await auth();
  const [{ pro }, candidate, jobs] = await Promise.all([getMyProfessional(userId), getMyCandidate(userId), getMyJobs(userId)]);

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl sm:text-3xl">Mi panel</h1>
        <p className="mt-1 text-stone-600">Elegí cómo querés usar Obrando. Podés combinar las tres opciones.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <section className="card flex flex-col gap-3 p-5">
          <HardHat className="text-brand-700" />
          <h2 className="text-lg">Soy profesional o empresa</h2>
          <p className="flex-1 text-sm text-stone-600">Armá tu portafolio con fotos de tus trabajos para que te encuentren y te contacten.</p>
          {pro && <div className="flex items-center gap-2 text-sm"><Status value={pro.status} />{pro.status === "published" && <Link className="underline" href={ROUTES.professional(pro.slug)}>Ver perfil</Link>}</div>}
          <Link href={ROUTES.editProfessional} className="btn-primary">{pro ? "Editar perfil y portafolio" : "Crear mi portafolio"}</Link>
        </section>

        <section className="card flex flex-col gap-3 p-5">
          <UserRound className="text-brand-700" />
          <h2 className="text-lg">Busco trabajo</h2>
          <p className="flex-1 text-sm text-stone-600">Publicá tu hoja de vida para que contratistas y empresas te escriban.</p>
          {candidate && <div className="flex items-center gap-2 text-sm"><Status value={candidate.status} />{candidate.status === "published" && <Link className="underline" href={ROUTES.candidate(candidate.slug)}>Ver cómo se ve</Link>}</div>}
          <Link href={ROUTES.editCandidate} className="btn-primary">{candidate ? "Editar hoja de vida" : "Crear mi hoja de vida"}</Link>
        </section>

        <section className="card flex flex-col gap-3 p-5">
          <Megaphone className="text-brand-700" />
          <h2 className="text-lg">Necesito personal</h2>
          <p className="flex-1 text-sm text-stone-600">Publicá una oferta de empleo o buscá entre los candidatos disponibles.</p>
          <Link href={ROUTES.newJob} className="btn-primary">Publicar oferta</Link>
          <Link href={ROUTES.candidates} className="btn-outline">Buscar candidatos</Link>
        </section>
      </div>

      <section>
        <h2 className="mb-3 text-xl">Mis ofertas de empleo</h2>
        {jobs.length === 0 ? (
          <div className="card p-6 text-center text-sm text-stone-600">Todavía no publicaste ofertas.</div>
        ) : (
          <ul className="space-y-3">
            {jobs.map((j) => (
              <li key={j.id} className="card flex flex-wrap items-center justify-between gap-3 p-4">
                <div className="min-w-0">
                  <Link href={ROUTES.job(j.slug)} className="font-semibold hover:underline">{j.title}</Link>
                  <p className="mt-1 flex flex-wrap items-center gap-2 text-xs text-stone-500">
                    <Status value={j.status} /> Publicada {timeAgo(j.created_at)}
                    {j.expires_at && j.status === "open" && <>· vence el {formatDate(j.expires_at)}</>}
                  </p>
                </div>
                <div className="flex flex-wrap gap-2">
                  <Link href={ROUTES.editJob(j.id)} className="btn-outline px-3 py-2"><Pencil size={15} /> Editar</Link>
                  {j.status === "open" ? (
                    <form action={setJobStatus}><input type="hidden" name="id" value={j.id} /><button name="status" value="paused" className="btn-outline px-3 py-2"><Pause size={15} /> Pausar</button></form>
                  ) : (
                    <form action={setJobStatus}><input type="hidden" name="id" value={j.id} /><button name="status" value="open" className="btn-outline px-3 py-2"><Play size={15} /> {j.status === "closed" ? "Reabrir" : "Reactivar"}</button></form>
                  )}
                  {j.status !== "closed" && (
                    <form action={setJobStatus}><input type="hidden" name="id" value={j.id} /><button name="status" value="closed" className="btn-outline px-3 py-2"><XCircle size={15} /> Cubierta</button></form>
                  )}
                  <form action={deleteJob}><input type="hidden" name="id" value={j.id} /><button className="btn-danger px-3 py-2" aria-label="Eliminar"><Trash2 size={15} /></button></form>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
