"use client";
import { useActionState } from "react";
import Link from "next/link";
import { saveCandidate } from "@/app/actions";
import { InputField, TextAreaField, SelectField, CheckboxField, ZoneSelect } from "./Fields";
import { SubmitButton, FormMessage, CategoryPicker } from "./FormParts";
import ImageUploader from "./ImageUploader";
import FileUploader from "./FileUploader";
import ListEditor from "./ListEditor";
import { CANDIDATE_AVAILABILITY, JOB_TYPES, PAY_FREQUENCIES, ROUTES } from "@/config/site";

const Section = ({ title, children }) => (
  <section className="card space-y-4 p-5">
    <h2 className="text-lg">{title}</h2>
    {children}
  </section>
);

export default function CandidateForm({ candidate, contact, categories, zoneGroups }) {
  const [state, action] = useActionState(saveCandidate, null);
  const c = candidate ?? {};
  const k = contact ?? {};

  return (
    <form action={action} className="space-y-6">
      <p className="rounded-lg bg-blue-50 px-4 py-3 text-sm text-blue-900">
        Tu hoja de vida solo la ven contratistas y empresas con sesión iniciada. Nunca aparece en Google.
      </p>

      <Section title="Sobre vos">
        <ImageUploader name="avatar_url" kind="avatar" label="Foto (opcional)" initial={c.avatar_url ? [c.avatar_url] : []} />
        <InputField label="Nombre *" name="display_name" defaultValue={c.display_name} required minLength={2} maxLength={100} />
        <InputField label="Título corto" name="headline" defaultValue={c.headline ?? ""} maxLength={140} placeholder="Ej: Oficial albañil con 8 años de experiencia en obra nueva" />
        <TextAreaField label="Presentación" name="summary" defaultValue={c.summary ?? ""} rows={5} maxLength={5000} placeholder="Contá qué sabés hacer, en qué tipo de obras trabajaste…" />
        <InputField label="Años de experiencia" name="years_experience" type="number" min={0} max={70} defaultValue={c.years_experience ?? ""} />
      </Section>

      <Section title="Rubros *">
        <CategoryPicker categories={categories} selected={(c.candidate_categories ?? []).sort((a, b) => b.is_primary - a.is_primary).map((r) => r.category_id)} />
      </Section>

      <Section title="Experiencia laboral">
        <ListEditor
          name="experience"
          initial={c.experience ?? []}
          addLabel="Agregar trabajo"
          fields={[
            { key: "empresa", label: "Empresa o contratista", required: true },
            { key: "puesto", label: "Puesto" },
            { key: "desde", label: "Desde (año)", max: 10 },
            { key: "hasta", label: "Hasta (vacío si sigue)", max: 10 },
            { key: "descripcion", label: "Qué hacías", multiline: true, wide: true },
          ]}
        />
      </Section>

      <Section title="Estudios y cursos">
        <ListEditor
          name="education"
          initial={c.education ?? []}
          addLabel="Agregar estudio"
          fields={[
            { key: "titulo", label: "Título o curso", required: true, wide: true },
            { key: "institucion", label: "Institución" },
            { key: "anio", label: "Año", max: 10 },
          ]}
        />
        <InputField label="Habilidades (separadas por coma)" name="skills" defaultValue={(c.skills ?? []).join(", ")} placeholder="Ej: mampostería, revoque, lectura de planos, andamios" />
      </Section>

      <Section title="Qué buscás">
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Disponibilidad" name="availability" options={CANDIDATE_AVAILABILITY} defaultValue={c.availability ?? "inmediata"} />
          <ZoneSelect groups={zoneGroups} defaultValue={c.main_zone_id} label="Zona donde vivís" />
          <InputField label="Pretensión mínima (ARS)" name="desired_pay_min" type="number" min={0} defaultValue={c.desired_pay_min ?? ""} />
          <SelectField label="Por" name="pay_frequency" options={PAY_FREQUENCIES} placeholder="—" defaultValue={c.pay_frequency ?? ""} />
        </div>
        <div>
          <p className="label">Tipo de trabajo</p>
          <div className="grid gap-2 sm:grid-cols-2">
            {Object.entries(JOB_TYPES).filter(([key]) => key !== "default").map(([key, t]) => (
              <label key={key} className="flex items-center gap-2 rounded-lg border border-stone-200 bg-white p-3 text-sm">
                <input type="checkbox" name="job_types" value={key} defaultChecked={(c.job_types ?? []).includes(key)} className="accent-amber-600" />
                {t.label}
              </label>
            ))}
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          <CheckboxField name="has_own_tools" label="Herramientas propias" defaultChecked={c.has_own_tools} />
          <CheckboxField name="has_vehicle" label="Tengo vehículo" defaultChecked={c.has_vehicle} />
          <CheckboxField name="can_travel" label="Puedo viajar" defaultChecked={c.can_travel} />
        </div>
      </Section>

      <Section title="Hoja de vida en PDF (opcional)">
        <FileUploader name="cv_path" kind="cv" label="Archivo" initialPath={c.cv_path ?? ""} />
      </Section>

      <Section title="Contacto">
        <p className="text-sm text-stone-600">Solo lo ven usuarios con sesión iniciada.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Teléfono" name="phone" type="tel" defaultValue={k.phone ?? ""} placeholder="+5491155551234" />
          <InputField label="WhatsApp" name="whatsapp" type="tel" defaultValue={k.whatsapp ?? ""} placeholder="+5491155551234" />
          <InputField label="Email" name="email" type="email" defaultValue={k.email ?? ""} />
        </div>
      </Section>

      <Section title="Visibilidad">
        <SelectField label="Estado" name="status" options={{ draft: "Borrador (nadie la ve)", published: "Publicada", paused: "Pausada (ya conseguí trabajo)" }} defaultValue={c.status ?? "published"} />
      </Section>

      <div className="sticky bottom-0 -mx-4 space-y-2 border-t border-stone-200 bg-stone-50/95 px-4 py-3 backdrop-blur sm:mx-0">
        <FormMessage state={state} />
        <div className="flex flex-wrap items-center gap-3">
          <SubmitButton>Guardar hoja de vida</SubmitButton>
          {(state?.slug || c.slug) && <Link href={ROUTES.candidate(state?.slug ?? c.slug)} className="btn-outline">Ver cómo se ve</Link>}
        </div>
      </div>
    </form>
  );
}
