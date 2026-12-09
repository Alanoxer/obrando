"use client";
import { useActionState } from "react";
import Link from "next/link";
import { saveProProfile } from "@/app/actions";
import { InputField, TextAreaField, SelectField, CheckboxField, ZoneSelect, ZoneChecklist } from "./Fields";
import { SubmitButton, FormMessage, CategoryPicker } from "./FormParts";
import ImageUploader from "./ImageUploader";
import ListEditor from "./ListEditor";
import { PRICING_TYPES, AVAILABILITY, ROUTES } from "@/config/site";

const Section = ({ title, children }) => (
  <section className="card space-y-4 p-5">
    <h2 className="text-lg">{title}</h2>
    {children}
  </section>
);

export default function ProProfileForm({ pro, contact, categories, zoneGroups }) {
  const [state, action] = useActionState(saveProProfile, null);
  const p = pro ?? {};
  const c = contact ?? {};

  return (
    <form action={action} className="space-y-6">
      <Section title="Datos básicos">
        <ImageUploader name="avatar_url" kind="avatar" label="Foto de perfil o logo" initial={p.avatar_url ? [p.avatar_url] : []} />
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Nombre tuyo o de la empresa *" name="display_name" defaultValue={p.display_name} required minLength={2} maxLength={100} />
          <SelectField label="Soy" name="kind" options={{ independiente: "Profesional independiente", empresa: "Empresa / cuadrilla" }} defaultValue={p.kind ?? "independiente"} />
        </div>
        <InputField label="Título corto" name="headline" defaultValue={p.headline ?? ""} maxLength={140} placeholder="Ej: Plomero matriculado, instalaciones y reparaciones en CABA" hint="Es lo primero que ve la gente en los resultados." />
        <TextAreaField label="Presentación" name="description" defaultValue={p.description ?? ""} maxLength={5000} rows={6} placeholder="Contá qué trabajos hacés, cómo trabajás, materiales, garantía…" />
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Años de experiencia" name="years_experience" type="number" min={0} max={70} defaultValue={p.years_experience ?? ""} />
          <InputField label="Tamaño del equipo" name="team_size" type="number" min={1} defaultValue={p.team_size ?? ""} hint="Solo si sos empresa o cuadrilla." />
        </div>
      </Section>

      <Section title="Rubros *">
        <CategoryPicker categories={categories} selected={(p.pro_categories ?? []).sort((a, b) => b.is_primary - a.is_primary).map((r) => r.category_id)} />
      </Section>

      <Section title="Precio y disponibilidad">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Cómo cobrás" name="pricing_type" options={PRICING_TYPES} defaultValue={p.pricing_type ?? "a_convenir"} />
          <InputField label="Precio (ARS)" name="price_from" type="number" min={0} step="1" defaultValue={p.price_from ?? ""} hint="Dejalo vacío si es a convenir." />
          <SelectField label="Disponibilidad" name="availability" options={AVAILABILITY} defaultValue={p.availability ?? "consultar"} />
          <InputField label="Aclaración" name="availability_note" maxLength={200} defaultValue={p.availability_note ?? ""} placeholder="Ej: Lunes a sábado de 8 a 18" />
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          <CheckboxField name="free_quote" label="Presupuesto sin cargo" defaultChecked={p.free_quote} />
          <CheckboxField name="emergency_service" label="Atiendo urgencias 24 h" defaultChecked={p.emergency_service} />
        </div>
      </Section>

      <Section title="Dónde trabajás">
        <ZoneSelect groups={zoneGroups} defaultValue={p.main_zone_id} label="Zona principal" />
        <div>
          <p className="label">Otras zonas donde también trabajás</p>
          <ZoneChecklist groups={zoneGroups} selected={(p.pro_zones ?? []).map((r) => r.zone_id)} />
        </div>
      </Section>

      <Section title="Contacto">
        <p className="text-sm text-stone-600">Solo lo ven los usuarios con sesión iniciada.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Teléfono" name="phone" type="tel" defaultValue={c.phone ?? ""} placeholder="+5491155551234" />
          <InputField label="WhatsApp" name="whatsapp" type="tel" defaultValue={c.whatsapp ?? ""} placeholder="+5491155551234" />
          <InputField label="Email de contacto" name="email" type="email" defaultValue={c.email ?? ""} />
          <InputField label="Sitio web o Instagram" name="website" type="url" defaultValue={c.website ?? ""} placeholder="https://" />
        </div>
      </Section>

      <Section title="Estudios y formación">
        <ListEditor
          name="education"
          initial={p.education ?? []}
          addLabel="Agregar estudio"
          fields={[
            { key: "titulo", label: "Título o curso", required: true, wide: true },
            { key: "institucion", label: "Institución" },
            { key: "anio", label: "Año", max: 10 },
          ]}
        />
      </Section>

      <Section title="Estado de la publicación">
        <SelectField
          label="Visibilidad"
          name="status"
          options={{ draft: "Borrador (no se muestra)", published: "Publicado", paused: "Pausado" }}
          defaultValue={p.status ?? "published"}
        />
      </Section>

      <div className="sticky bottom-0 -mx-4 space-y-2 border-t border-stone-200 bg-stone-50/95 px-4 py-3 backdrop-blur sm:mx-0">
        <FormMessage state={state} />
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>Guardar perfil</SubmitButton>
          {(state?.slug || p.slug) && <Link href={ROUTES.professional(state?.slug ?? p.slug)} className="btn-outline">Ver mi perfil público</Link>}
        </div>
      </div>
    </form>
  );
}
