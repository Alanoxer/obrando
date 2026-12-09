import { z } from "zod";
import { PRICING_TYPES, AVAILABILITY, CANDIDATE_AVAILABILITY, JOB_TYPES, PAY_FREQUENCIES, CREDENTIAL_KINDS, REPORT_REASONS } from "@/config/site";

const keys = (obj) => Object.keys(obj).filter((k) => k !== "default");
const enumOf = (obj) => z.enum(keys(obj));

// "" -> undefined, para que los campos opcionales de los formularios no fallen
const blank = (v) => (v === "" || v === null ? undefined : v);
const optText = (max) => z.preprocess(blank, z.string().trim().max(max).optional());
const optInt = (min, max) => z.preprocess(blank, z.coerce.number().int().min(min).max(max).optional());
const optMoney = z.preprocess(blank, z.coerce.number().min(0).max(1e10).optional());
const optPhone = z.preprocess(
  (v) => (typeof v === "string" ? blank(v.replace(/[\s()-]/g, "")) : v),
  z.string().regex(/^\+?[0-9]{8,15}$/, "Teléfono inválido (solo números, entre 8 y 15 dígitos)").optional()
);
const checkbox = z.preprocess((v) => v === "on" || v === "true" || v === true, z.boolean());
const ids = z.array(z.coerce.number().int().positive()).default([]);
const jsonList = (schema, max = 20) =>
  z.preprocess((v) => {
    if (typeof v !== "string" || !v) return [];
    try { return JSON.parse(v); } catch { return []; }
  }, z.array(schema).max(max));

const educationItem = z.object({
  titulo: z.string().trim().min(1).max(120),
  institucion: z.string().trim().max(120).optional().default(""),
  anio: z.string().trim().max(10).optional().default(""),
});

const experienceItem = z.object({
  empresa: z.string().trim().min(1).max(120),
  puesto: z.string().trim().max(120).optional().default(""),
  desde: z.string().trim().max(10).optional().default(""),
  hasta: z.string().trim().max(10).optional().default(""),
  descripcion: z.string().trim().max(500).optional().default(""),
});

export const contactSchema = z.object({
  phone: optPhone,
  whatsapp: optPhone,
  email: z.preprocess(blank, z.string().trim().email("Email inválido").max(120).optional()),
  website: z.preprocess(blank, z.string().trim().url("Sitio web inválido (incluí https://)").max(200).optional()),
});

export const proProfileSchema = z.object({
  display_name: z.string().trim().min(2, "Ingresá tu nombre o el de tu empresa").max(100),
  kind: z.enum(["independiente", "empresa"]),
  headline: optText(140),
  description: optText(5000),
  years_experience: optInt(0, 70),
  team_size: optInt(1, 10000),
  pricing_type: enumOf(PRICING_TYPES),
  price_from: optMoney,
  availability: enumOf(AVAILABILITY),
  availability_note: optText(200),
  free_quote: checkbox,
  emergency_service: checkbox,
  main_zone_id: optInt(1, 1e9),
  avatar_url: z.preprocess(blank, z.string().url().optional()),
  category_ids: ids.refine((a) => a.length >= 1, "Elegí al menos un rubro").refine((a) => a.length <= 5, "Máximo 5 rubros"),
  zone_ids: ids,
  education: jsonList(educationItem),
  status: z.enum(["draft", "published", "paused"]),
});

export const candidateSchema = z.object({
  display_name: z.string().trim().min(2, "Ingresá tu nombre").max(100),
  headline: optText(140),
  summary: optText(5000),
  years_experience: optInt(0, 70),
  experience: jsonList(experienceItem),
  education: jsonList(educationItem),
  skills: z.preprocess(
    (v) => (typeof v === "string" ? v.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 30) : []),
    z.array(z.string().max(40))
  ),
  availability: enumOf(CANDIDATE_AVAILABILITY),
  job_types: z.array(enumOf(JOB_TYPES)).default([]),
  desired_pay_min: optMoney,
  pay_frequency: z.preprocess(blank, enumOf(PAY_FREQUENCIES).optional()),
  has_own_tools: checkbox,
  has_vehicle: checkbox,
  can_travel: checkbox,
  main_zone_id: optInt(1, 1e9),
  avatar_url: z.preprocess(blank, z.string().url().optional()),
  cv_path: optText(300),
  category_ids: ids.refine((a) => a.length >= 1, "Elegí al menos un rubro").refine((a) => a.length <= 5, "Máximo 5 rubros"),
  status: z.enum(["draft", "published", "paused"]),
});

export const jobSchema = z
  .object({
    title: z.string().trim().min(5, "El título es muy corto").max(120),
    description: z.string().trim().min(20, "Describí el trabajo con más detalle").max(5000),
    requirements: optText(2000),
    category_id: optInt(1, 32000),
    zone_id: optInt(1, 1e9),
    location_text: optText(160),
    job_type: enumOf(JOB_TYPES),
    pay_min: optMoney,
    pay_max: optMoney,
    pay_frequency: z.preprocess(blank, enumOf(PAY_FREQUENCIES).optional()),
    positions: z.coerce.number().int().min(1).max(500).default(1),
    start_date: z.preprocess(blank, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
    duration_text: optText(80),
  })
  .refine((d) => !d.pay_min || !d.pay_max || d.pay_max >= d.pay_min, {
    message: "El pago máximo no puede ser menor al mínimo",
    path: ["pay_max"],
  });

export const portfolioItemSchema = z.object({
  title: z.string().trim().min(2, "Poné un título").max(120),
  description: optText(2000),
  completed_on: z.preprocess(blank, z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional()),
  zone_id: optInt(1, 1e9),
  images: z.array(z.string().url()).min(1, "Subí al menos una foto").max(8),
});

export const credentialSchema = z.object({
  kind: enumOf(CREDENTIAL_KINDS),
  title: z.string().trim().min(2, "Poné un título").max(120),
  issuer: optText(120),
  number: optText(60),
  issued_year: optInt(1950, 2100),
  document_path: optText(300),
});

export const messageSchema = z.object({
  body: z.string().trim().min(1).max(4000),
});

export const reportSchema = z.object({
  subject_type: z.enum(["professional", "candidate", "job"]),
  subject_id: z.string().uuid(),
  reason: enumOf(REPORT_REASONS),
  details: optText(1000),
});

// Convierte FormData en un objeto plano. Las claves repetidas pasan a arrays.
export function formToObject(formData, arrayKeys = []) {
  const out = {};
  for (const key of new Set(formData.keys())) {
    const all = formData.getAll(key).filter((v) => typeof v === "string");
    out[key] = arrayKeys.includes(key) ? all : all[0];
  }
  for (const k of arrayKeys) out[k] ??= [];
  return out;
}

export function firstError(error) {
  return error.issues?.[0]?.message ?? "Datos inválidos";
}
