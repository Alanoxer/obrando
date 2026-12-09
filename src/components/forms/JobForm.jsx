"use client";
import { useActionState } from "react";
import { saveJob } from "@/app/actions";
import { InputField, TextAreaField, SelectField, ZoneSelect } from "./Fields";
import { SubmitButton, FormMessage } from "./FormParts";
import { JOB_TYPES, PAY_FREQUENCIES } from "@/config/site";

export default function JobForm({ job, contact, categories, zoneGroups }) {
  const [state, action] = useActionState(saveJob, null);
  const j = job ?? {};
  const k = contact ?? {};
  const typeOptions = Object.entries(JOB_TYPES).filter(([key]) => key !== "default").map(([value, t]) => ({ value, label: t.label }));

  return (
    <form action={action} className="space-y-5">
      {j.id && <input type="hidden" name="id" value={j.id} />}
      <div className="card space-y-4 p-5">
        <InputField label="Título *" name="title" defaultValue={j.title} required minLength={5} maxLength={120} placeholder="Ej: Se necesita oficial albañil para obra en Belgrano" />
        <TextAreaField label="Descripción *" name="description" defaultValue={j.description} required minLength={20} maxLength={5000} rows={6} placeholder="Qué hay que hacer, dónde, horarios, condiciones…" />
        <TextAreaField label="Requisitos" name="requirements" defaultValue={j.requirements ?? ""} rows={3} maxLength={2000} placeholder="Experiencia, herramientas, matrícula, referencias…" />
        <div className="grid gap-4 sm:grid-cols-2">
          <SelectField label="Rubro" name="category_id" options={categories.map((c) => ({ value: c.id, label: c.name }))} placeholder="Elegí un rubro" defaultValue={j.category_id ?? ""} />
          <SelectField label="Tipo de contratación" name="job_type" options={typeOptions} defaultValue={j.job_type ?? "por_obra"} />
          <ZoneSelect groups={zoneGroups} name="zone_id" label="Zona de la obra" defaultValue={j.zone_id} />
          <InputField label="Referencia del lugar" name="location_text" defaultValue={j.location_text ?? ""} maxLength={160} placeholder="Ej: cerca de Av. Cabildo" />
          <InputField label="Pago mínimo (ARS)" name="pay_min" type="number" min={0} defaultValue={j.pay_min ?? ""} />
          <InputField label="Pago máximo (ARS)" name="pay_max" type="number" min={0} defaultValue={j.pay_max ?? ""} />
          <SelectField label="Por" name="pay_frequency" options={PAY_FREQUENCIES} placeholder="—" defaultValue={j.pay_frequency ?? ""} />
          <InputField label="Vacantes" name="positions" type="number" min={1} max={500} defaultValue={j.positions ?? 1} />
          <InputField label="Fecha de inicio" name="start_date" type="date" defaultValue={j.start_date ?? ""} />
          <InputField label="Duración" name="duration_text" defaultValue={j.duration_text ?? ""} maxLength={80} placeholder="Ej: 3 meses, hasta terminar la obra" />
        </div>
      </div>

      <div className="card space-y-3 p-5">
        <h2 className="text-lg">Contacto</h2>
        <p className="text-sm text-stone-600">Lo ven usuarios con sesión iniciada. Si lo dejás vacío igual podrán escribirte por el chat.</p>
        <div className="grid gap-4 sm:grid-cols-2">
          <InputField label="Teléfono" name="phone" type="tel" defaultValue={k.phone ?? ""} placeholder="+5491155551234" />
          <InputField label="WhatsApp" name="whatsapp" type="tel" defaultValue={k.whatsapp ?? ""} placeholder="+5491155551234" />
          <InputField label="Email" name="email" type="email" defaultValue={k.email ?? ""} />
        </div>
      </div>

      <FormMessage state={state} />
      <SubmitButton>{j.id ? "Guardar cambios" : "Publicar oferta"}</SubmitButton>
    </form>
  );
}
