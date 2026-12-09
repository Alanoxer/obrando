import Image from "next/image";
import Link from "next/link";
import { SignedIn, SignedOut } from "@clerk/nextjs";
import { BadgeCheck, FileCheck2, Phone, Mail, Globe, MessageCircle, Lock, GraduationCap, Shield } from "lucide-react";
import { CREDENTIAL_KINDS } from "@/config/site";
import { formatDate } from "@/lib/format";
import { startConversation } from "@/app/actions";

export function PortfolioGallery({ items }) {
  if (!items?.length) return null;
  return (
    <section>
      <h2 className="mb-4 text-xl">Trabajos realizados</h2>
      <div className="space-y-6">
        {items.map((item) => (
          <article key={item.id} className="card overflow-hidden">
            {item.images?.length > 0 && (
              <div className={`grid gap-1 ${item.images.length === 1 ? "" : "sm:grid-cols-2"}`}>
                {item.images.slice(0, 4).map((src, i) => (
                  <div key={src} className={`relative bg-stone-100 ${item.images.length === 1 ? "aspect-[16/9]" : "aspect-[4/3]"} ${item.images.length === 3 && i === 0 ? "sm:col-span-2" : ""}`}>
                    <Image src={src} alt={`${item.title} — foto ${i + 1}`} fill sizes="(max-width: 768px) 100vw, 50vw" className="object-cover" />
                    {i === 3 && item.images.length > 4 && (
                      <span className="absolute inset-0 grid place-items-center bg-black/55 text-lg font-bold text-white">+{item.images.length - 4}</span>
                    )}
                  </div>
                ))}
              </div>
            )}
            <div className="p-4">
              <h3 className="font-semibold">{item.title}</h3>
              {item.completed_on && <p className="text-xs text-stone-500">Terminado en {formatDate(item.completed_on)}</p>}
              {item.description && <p className="mt-2 whitespace-pre-line text-sm text-stone-700">{item.description}</p>}
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

export function CredentialsList({ items }) {
  if (!items?.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-xl">Matrículas y certificados</h2>
      <ul className="space-y-2">
        {items.map((c) => (
          <li key={c.id} className="card flex items-start gap-3 p-3">
            <span className="mt-0.5 text-brand-700">{c.kind === "seguro" ? <Shield size={20} /> : <FileCheck2 size={20} />}</span>
            <div className="min-w-0 flex-1 text-sm">
              <p className="font-medium">{c.title}</p>
              <p className="text-stone-600">
                {CREDENTIAL_KINDS[c.kind]}
                {c.issuer ? ` · ${c.issuer}` : ""}
                {c.number ? ` · N.º ${c.number}` : ""}
                {c.issued_year ? ` · ${c.issued_year}` : ""}
              </p>
            </div>
            {c.verified_at ? (
              <span className="badge bg-blue-100 text-blue-800"><BadgeCheck size={13} /> Verificada</span>
            ) : (
              <span className="badge bg-stone-100 text-stone-600" title="Declarada por el profesional, todavía no verificada por Obrando">Declarada</span>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}

export function EducationList({ items }) {
  if (!items?.length) return null;
  return (
    <section>
      <h2 className="mb-3 text-xl">Estudios</h2>
      <ul className="space-y-2">
        {items.map((e, i) => (
          <li key={i} className="flex items-start gap-3 text-sm">
            <GraduationCap size={18} className="mt-0.5 text-stone-500" />
            <span><strong>{e.titulo}</strong>{e.institucion ? ` — ${e.institucion}` : ""}{e.anio ? ` (${e.anio})` : ""}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}

const waLink = (n) => `https://wa.me/${String(n).replace(/\D/g, "")}`;

// Teléfono y WhatsApp solo con sesión iniciada (lo exige además la base con RLS)
export function ContactBox({ contact, subjectType, subjectId, backPath, ownerIsMe, error, cta = "Enviar mensaje" }) {
  if (ownerIsMe) return <div className="card p-4 text-sm text-stone-600">Así ven tu publicación los demás usuarios.</div>;
  return (
    <div className="card space-y-3 p-4">
      {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
      <SignedIn>
        <form action={startConversation}>
          <input type="hidden" name="type" value={subjectType} />
          <input type="hidden" name="id" value={subjectId} />
          <input type="hidden" name="back" value={backPath} />
          <button className="btn-primary w-full"><MessageCircle size={18} /> {cta}</button>
        </form>
        {contact?.whatsapp && (
          <a href={waLink(contact.whatsapp)} target="_blank" rel="noopener noreferrer nofollow" className="btn w-full bg-green-600 text-white hover:bg-green-700">
            WhatsApp
          </a>
        )}
        <ul className="space-y-2 text-sm">
          {contact?.phone && <li className="flex items-center gap-2"><Phone size={16} className="text-stone-500" /><a href={`tel:${contact.phone}`} className="hover:underline">{contact.phone}</a></li>}
          {contact?.email && <li className="flex items-center gap-2"><Mail size={16} className="text-stone-500" /><a href={`mailto:${contact.email}`} className="truncate hover:underline">{contact.email}</a></li>}
          {contact?.website && <li className="flex items-center gap-2"><Globe size={16} className="text-stone-500" /><a href={contact.website} target="_blank" rel="noopener noreferrer nofollow" className="truncate hover:underline">{contact.website.replace(/^https?:\/\//, "")}</a></li>}
        </ul>
      </SignedIn>
      <SignedOut>
        <div className="flex items-start gap-3 rounded-lg bg-stone-50 p-3 text-sm text-stone-700">
          <Lock size={18} className="mt-0.5 shrink-0" />
          <p>Creá una cuenta gratis o ingresá para ver el teléfono y enviar un mensaje.</p>
        </div>
        <Link href="/registrarse" className="btn-primary w-full">Crear cuenta gratis</Link>
        <Link href="/iniciar-sesion" className="btn-outline w-full">Ya tengo cuenta</Link>
      </SignedOut>
    </div>
  );
}
