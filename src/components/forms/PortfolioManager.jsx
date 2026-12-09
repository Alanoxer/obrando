"use client";
import { useActionState } from "react";
import Image from "next/image";
import { Trash2 } from "lucide-react";
import { addPortfolioItem, deletePortfolioItem, addCredential, deleteCredential } from "@/app/actions";
import { InputField, TextAreaField, SelectField, ZoneSelect } from "./Fields";
import { SubmitButton, FormMessage } from "./FormParts";
import ImageUploader from "./ImageUploader";
import FileUploader from "./FileUploader";
import { CREDENTIAL_KINDS } from "@/config/site";
import { formatDate } from "@/lib/format";

// Alta y baja de trabajos del portafolio (fotos de obras terminadas)
export function PortfolioManager({ items, zoneGroups, hasProfile }) {
  const [state, action] = useActionState(addPortfolioItem, null);

  return (
    <section className="card space-y-5 p-5">
      <div>
        <h2 className="text-lg">Portafolio de trabajos</h2>
        <p className="text-sm text-stone-600">Las fotos de obras terminadas son lo que más convence. Subí hasta 8 por trabajo.</p>
      </div>

      {!hasProfile && <p className="rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">Guardá primero tu perfil para poder agregar trabajos.</p>}

      {items.length > 0 && (
        <ul className="grid gap-3 sm:grid-cols-2">
          {items.map((it) => (
            <li key={it.id} className="flex gap-3 rounded-lg border border-stone-200 p-2">
              <div className="relative h-20 w-20 shrink-0 overflow-hidden rounded bg-stone-100">
                {it.images?.[0] && <Image src={it.images[0]} alt="" fill sizes="80px" className="object-cover" />}
              </div>
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-medium">{it.title}</p>
                <p className="text-xs text-stone-500">{it.images?.length ?? 0} fotos{it.completed_on ? ` · ${formatDate(it.completed_on)}` : ""}</p>
                <form action={deletePortfolioItem} className="mt-1">
                  <input type="hidden" name="id" value={it.id} />
                  <button className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline"><Trash2 size={13} /> Eliminar</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      )}

      {hasProfile && (
        <form action={action} key={items.length} className="space-y-4 rounded-lg bg-stone-50 p-4">
          <p className="font-medium">Agregar un trabajo</p>
          <ImageUploader name="images" kind="portfolio" multiple label="Fotos *" />
          <InputField label="Título *" name="title" maxLength={120} required placeholder="Ej: Cambio de cañerías en cocina" />
          <TextAreaField label="Descripción" name="description" rows={3} maxLength={2000} />
          <div className="grid gap-4 sm:grid-cols-2">
            <InputField label="Fecha de finalización" name="completed_on" type="date" />
            <ZoneSelect groups={zoneGroups} name="zone_id" label="Zona" />
          </div>
          <FormMessage state={state} />
          <SubmitButton className="btn-dark">Agregar al portafolio</SubmitButton>
        </form>
      )}
    </section>
  );
}

// Matrículas, certificados, estudios y seguros
export function CredentialsManager({ items }) {
  const [state, action] = useActionState(addCredential, null);

  return (
    <section className="card space-y-5 p-5">
      <div>
        <h2 className="text-lg">Matrículas y certificados</h2>
        <p className="text-sm text-stone-600">Se muestran como “declaradas”. El archivo que subas es privado: lo usa el equipo de Obrando para verificarlas y no se publica.</p>
      </div>

      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((c) => (
            <li key={c.id} className="flex items-center justify-between gap-3 rounded-lg border border-stone-200 p-3 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{c.title}</p>
                <p className="text-xs text-stone-500">{CREDENTIAL_KINDS[c.kind]}{c.number ? ` · N.º ${c.number}` : ""}{c.verified_at ? " · Verificada" : ""}</p>
              </div>
              <form action={deleteCredential}>
                <input type="hidden" name="id" value={c.id} />
                <button aria-label="Eliminar" className="text-red-700"><Trash2 size={16} /></button>
              </form>
            </li>
          ))}
        </ul>
      )}

      <form action={action} key={items.length} className="space-y-4 rounded-lg bg-stone-50 p-4">
        <p className="font-medium">Agregar</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Tipo" name="kind" options={CREDENTIAL_KINDS} defaultValue="matricula" />
          <InputField label="Título *" name="title" required maxLength={120} placeholder="Ej: Matrícula de gasista 2.ª categoría" />
          <InputField label="Entidad emisora" name="issuer" maxLength={120} placeholder="Ej: ENARGAS, COPIME…" />
          <InputField label="Número" name="number" maxLength={60} />
          <InputField label="Año" name="issued_year" type="number" min={1950} max={2100} />
        </div>
        <FileUploader name="document_path" kind="credential" accept="application/pdf,image/jpeg,image/png,image/webp" label="Comprobante (opcional, PDF o foto)" />
        <FormMessage state={state} />
        <SubmitButton className="btn-dark">Agregar</SubmitButton>
      </form>
    </section>
  );
}
