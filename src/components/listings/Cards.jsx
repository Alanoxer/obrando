import Link from "next/link";
import Image from "next/image";
import { BadgeCheck, MapPin, Clock, Briefcase, Wrench, Zap, Car, Hammer } from "lucide-react";
import { ROUTES, AVAILABILITY, CANDIDATE_AVAILABILITY, JOB_TYPES } from "@/config/site";
import { formatPrice, formatPayRange, timeAgo, initials } from "@/lib/format";

export function Avatar({ url, name, size = 56 }) {
  return url ? (
    <Image src={url} alt={name ?? ""} width={size} height={size} className="rounded-full object-cover" style={{ width: size, height: size }} />
  ) : (
    <span className="grid shrink-0 place-items-center rounded-full bg-brand-100 font-bold text-brand-700" style={{ width: size, height: size }}>
      {initials(name)}
    </span>
  );
}

const primaryCategory = (list, key) => {
  const rows = list ?? [];
  const row = rows.find((r) => r.is_primary) ?? rows[0];
  return row?.[key]?.name ?? null;
};

export function ProCard({ pro }) {
  const cover = pro.portfolio_items?.[0]?.images?.[0];
  const category = primaryCategory(pro.pro_categories, "categories");
  return (
    <Link href={ROUTES.professional(pro.slug)} className="card group flex flex-col overflow-hidden transition hover:shadow-md">
      <div className="relative aspect-[16/10] bg-stone-100">
        {cover ? (
          <Image src={cover} alt={`Trabajo de ${pro.display_name}`} fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover transition group-hover:scale-105" />
        ) : (
          <div className="grid h-full place-items-center text-stone-300"><Hammer size={40} /></div>
        )}
        {pro.emergency_service && (
          <span className="badge absolute left-2 top-2 bg-red-600 text-white"><Zap size={12} /> Urgencias 24 h</span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-center gap-3">
          <Avatar url={pro.avatar_url} name={pro.display_name} size={44} />
          <div className="min-w-0">
            <p className="flex items-center gap-1 truncate font-semibold">
              {pro.display_name}
              {pro.verified && <BadgeCheck size={16} className="shrink-0 text-blue-600" aria-label="Verificado" />}
            </p>
            {category && <p className="truncate text-sm text-stone-500">{category}</p>}
          </div>
        </div>
        {pro.headline && <p className="line-clamp-2 text-sm text-stone-700">{pro.headline}</p>}
        <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-2 text-xs text-stone-600">
          {pro.main_zone && <span className="inline-flex items-center gap-1"><MapPin size={13} />{pro.main_zone.name}</span>}
          {pro.years_experience != null && <span className="inline-flex items-center gap-1"><Wrench size={13} />{pro.years_experience} años</span>}
          <span className="inline-flex items-center gap-1"><Clock size={13} />{AVAILABILITY[pro.availability]}</span>
        </div>
        <div className="flex items-center justify-between border-t border-stone-100 pt-2">
          <span className="text-sm font-semibold text-brand-700">{formatPrice(pro.pricing_type, pro.price_from)}</span>
          {pro.free_quote && <span className="badge bg-green-100 text-green-800">Presupuesto sin cargo</span>}
        </div>
      </div>
    </Link>
  );
}

export function JobCard({ job }) {
  const type = JOB_TYPES[job.job_type] ?? JOB_TYPES.default;
  return (
    <Link href={ROUTES.job(job.slug)} className="card flex flex-col gap-2 p-4 transition hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-base font-semibold leading-snug">{job.title}</h3>
        <span className={`badge shrink-0 ${type.style}`}>{type.label}</span>
      </div>
      <p className="line-clamp-2 text-sm text-stone-600">{job.description}</p>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-stone-600">
        {job.category && <span className="inline-flex items-center gap-1"><Briefcase size={13} />{job.category.name}</span>}
        {(job.zone || job.location_text) && <span className="inline-flex items-center gap-1"><MapPin size={13} />{job.zone?.name ?? job.location_text}</span>}
        <span className="inline-flex items-center gap-1"><Clock size={13} />{timeAgo(job.created_at)}</span>
      </div>
      <p className="border-t border-stone-100 pt-2 text-sm font-semibold text-brand-700">{formatPayRange(job.pay_min, job.pay_max, job.pay_frequency)}</p>
    </Link>
  );
}

export function CandidateCard({ candidate }) {
  const category = primaryCategory(candidate.candidate_categories, "categories");
  return (
    <Link href={ROUTES.candidate(candidate.slug)} className="card flex flex-col gap-3 p-4 transition hover:shadow-md">
      <div className="flex items-center gap-3">
        <Avatar url={candidate.avatar_url} name={candidate.display_name} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{candidate.display_name}</p>
          {category && <p className="truncate text-sm text-stone-500">{category}</p>}
        </div>
      </div>
      {candidate.headline && <p className="line-clamp-2 text-sm text-stone-700">{candidate.headline}</p>}
      {candidate.skills?.length > 0 && (
        <div className="flex flex-wrap gap-1.5">
          {candidate.skills.slice(0, 4).map((s) => <span key={s} className="badge bg-stone-100 text-stone-700">{s}</span>)}
        </div>
      )}
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 border-t border-stone-100 pt-2 text-xs text-stone-600">
        {candidate.main_zone && <span className="inline-flex items-center gap-1"><MapPin size={13} />{candidate.main_zone.name}</span>}
        {candidate.years_experience != null && <span>{candidate.years_experience} años de experiencia</span>}
        {candidate.has_vehicle && <span className="inline-flex items-center gap-1"><Car size={13} />Vehículo</span>}
        <span className="inline-flex items-center gap-1"><Clock size={13} />{CANDIDATE_AVAILABILITY[candidate.availability]}</span>
      </div>
    </Link>
  );
}
