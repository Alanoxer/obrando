"use server";

import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { createServerSupabase } from "@/lib/supabase/server";
import { ensureProfile } from "@/lib/profiles";
import { createAdminSupabase } from "@/lib/supabase/admin";
import { uniqueSlug } from "@/lib/slug";
import {
  proProfileSchema, candidateSchema, contactSchema, jobSchema,
  portfolioItemSchema, credentialSchema, reportSchema, formToObject, firstError,
} from "@/lib/validators";
import { ROUTES } from "@/config/site";

// undefined -> null, para que al editar un campo vacío se borre de verdad en la base
const nullify = (obj) => Object.fromEntries(Object.entries(obj).map(([k, v]) => [k, v === undefined ? null : v]));

export async function saveProProfile(prev, formData) {
  try {
    return await saveProProfileInner(prev, formData);
  } catch (e) {
    if (e?.digest?.startsWith("NEXT_REDIRECT")) throw e; // deja pasar las redirecciones
    console.error("saveProProfile:", e);
    return fail("DEBUG: " + (e?.message ?? String(e)));
  }
}

async function requireUser() {
  const { userId } = await auth();
  if (!userId) redirect(ROUTES.home + "iniciar-sesion");
  return userId;
}

const fail = (error) => ({ ok: false, error });

// Para comprobar slugs hay que ver también los borradores ajenos (RLS no los muestra)
const slugClient = (supabase) => (process.env.SUPABASE_SERVICE_ROLE_KEY ? createAdminSupabase() : supabase);

// Solo rutas internas ("/algo"), nunca "//otro-sitio" ni URLs completas
const safeBack = (v) => (typeof v === "string" && /^\/(?!\/)/.test(v) ? v.split("?")[0] : ROUTES.home);

// ---------------------------------------------------------------------
// Datos de contacto (compartidos por perfil profesional, candidato y ofertas)
// ---------------------------------------------------------------------
async function saveContact(supabase, userId, formData) {
  const parsed = contactSchema.safeParse(formToObject(formData));
  if (!parsed.success) return firstError(parsed.error);
  const { error } = await supabase.from("contact_details").upsert({ owner_id: userId, ...nullify(parsed.data) });
  return error ? "No se pudieron guardar los datos de contacto" : null;
}

export async function saveContactDetails(_prev, formData) {
  const userId = await requireUser();
  const supabase = await createServerSupabase();
  const err = await saveContact(supabase, userId, formData);
  if (err) return fail(err);
  revalidatePath(ROUTES.dashboard);
  return { ok: true };
}

// ---------------------------------------------------------------------
// Perfil profesional
// ---------------------------------------------------------------------
async function saveProProfileInner(_prev, formData) {
  const userId = await requireUser();
  await ensureProfile(userId);
  const parsed = proProfileSchema.safeParse(formToObject(formData, ["category_ids", "zone_ids"]));
  if (!parsed.success) return fail(firstError(parsed.error));
  const { category_ids, zone_ids, ...fields } = parsed.data;

  const supabase = await createServerSupabase();
  const contactError = await saveContact(supabase, userId, formData);
  if (contactError) return fail(contactError);

  const { data: existing } = await supabase.from("pro_profiles").select("id, slug").eq("owner_id", userId).maybeSingle();
  let proId = existing?.id;
  let slug = existing?.slug;

  if (existing) {
    const { error } = await supabase.from("pro_profiles").update(nullify(fields)).eq("id", existing.id);
    if (error) return fail("No se pudo guardar el perfil");
  } else {
    slug = await uniqueSlug(slugClient(supabase), "pro_profiles", fields.display_name);
    const { data, error } = await supabase
      .from("pro_profiles")
      .insert({ owner_id: userId, slug, ...nullify(fields) })
      .select("id")
      .single();
    if (error) return fail("No se pudo crear el perfil");
    proId = data.id;
  }

  // Rubros y zonas de cobertura: se reemplazan por la selección actual
  await supabase.from("pro_categories").delete().eq("pro_id", proId);
  const { error: catErr } = await supabase
    .from("pro_categories")
    .insert(category_ids.map((category_id, i) => ({ pro_id: proId, category_id, is_primary: i === 0 })));
  if (catErr) return fail("No se pudieron guardar los rubros");

  await supabase.from("pro_zones").delete().eq("pro_id", proId);
  if (zone_ids.length) {
    await supabase.from("pro_zones").insert(zone_ids.map((zone_id) => ({ pro_id: proId, zone_id })));
  }

  revalidatePath(ROUTES.professionals);
  revalidatePath(ROUTES.professional(slug));
  revalidatePath(ROUTES.dashboard);
  return { ok: true, slug, message: fields.status === "published" ? "Perfil publicado" : "Cambios guardados" };
}

export async function addPortfolioItem(_prev, formData) {
  const userId = await requireUser();
  const parsed = portfolioItemSchema.safeParse({ ...formToObject(formData, ["images"]) });
  if (!parsed.success) return fail(firstError(parsed.error));

  const supabase = await createServerSupabase();
  const { data: pro } = await supabase.from("pro_profiles").select("id, slug").eq("owner_id", userId).maybeSingle();
  if (!pro) return fail("Primero guardá tu perfil profesional");

  const { count } = await supabase.from("portfolio_items").select("id", { count: "exact", head: true }).eq("pro_id", pro.id);
  if ((count ?? 0) >= 40) return fail("Llegaste al máximo de 40 trabajos");

  const { error } = await supabase.from("portfolio_items").insert({ pro_id: pro.id, position: count ?? 0, ...nullify(parsed.data) });
  if (error) return fail("No se pudo guardar el trabajo");

  revalidatePath(ROUTES.professional(pro.slug));
  revalidatePath(ROUTES.editProfessional);
  return { ok: true, message: "Trabajo agregado" };
}

export async function deletePortfolioItem(formData) {
  const userId = await requireUser();
  const id = String(formData.get("id") ?? "");
  const supabase = await createServerSupabase();
  const { data: item } = await supabase.from("portfolio_items").select("id, images").eq("id", id).maybeSingle();
  if (!item) return;
  await supabase.from("portfolio_items").delete().eq("id", id); // RLS: solo el dueño
  // Limpieza de archivos (mejor esfuerzo): solo rutas que empiezan con el ID del usuario
  const paths = (item.images ?? [])
    .map((u) => u.split("/object/public/portfolio/")[1])
    .filter((p) => p && p.startsWith(`${userId}/`));
  if (paths.length) await supabase.storage.from("portfolio").remove(paths);
  revalidatePath(ROUTES.editProfessional);
}

// ---------------------------------------------------------------------
// Credenciales (matrículas, certificados, estudios, seguros)
// ---------------------------------------------------------------------
export async function addCredential(_prev, formData) {
  const userId = await requireUser();
  const parsed = credentialSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(firstError(parsed.error));
  const supabase = await createServerSupabase();
  const { error } = await supabase.from("credentials").insert({ owner_id: userId, ...nullify(parsed.data) });
  if (error) return fail("No se pudo guardar");
  revalidatePath(ROUTES.editProfessional);
  revalidatePath(ROUTES.editCandidate);
  return { ok: true, message: "Agregado" };
}

export async function deleteCredential(formData) {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("credentials").select("document_path").eq("id", id).maybeSingle();
  await supabase.from("credentials").delete().eq("id", id);
  if (data?.document_path) await supabase.storage.from("credentials").remove([data.document_path]);
  revalidatePath(ROUTES.editProfessional);
  revalidatePath(ROUTES.editCandidate);
}

// ---------------------------------------------------------------------
// Hoja de vida (candidato)
// ---------------------------------------------------------------------
export async function saveCandidate(_prev, formData) {
  const userId = await requireUser();
  await ensureProfile(userId);
  const parsed = candidateSchema.safeParse(formToObject(formData, ["category_ids", "job_types"]));
  if (!parsed.success) return fail(firstError(parsed.error));
  const { category_ids, ...fields } = parsed.data;

  const supabase = await createServerSupabase();
  const contactError = await saveContact(supabase, userId, formData);
  if (contactError) return fail(contactError);

  const { data: existing } = await supabase.from("candidate_profiles").select("id, slug").eq("owner_id", userId).maybeSingle();
  let id = existing?.id;
  let slug = existing?.slug;

  if (existing) {
    const { error } = await supabase.from("candidate_profiles").update(nullify(fields)).eq("id", id);
    if (error) return fail("No se pudo guardar la hoja de vida");
  } else {
    slug = await uniqueSlug(slugClient(supabase), "candidate_profiles", fields.display_name);
    const { data, error } = await supabase
      .from("candidate_profiles")
      .insert({ owner_id: userId, slug, ...nullify(fields) })
      .select("id")
      .single();
    if (error) return fail("No se pudo crear la hoja de vida");
    id = data.id;
  }

  await supabase.from("candidate_categories").delete().eq("candidate_id", id);
  const { error: catErr } = await supabase
    .from("candidate_categories")
    .insert(category_ids.map((category_id, i) => ({ candidate_id: id, category_id, is_primary: i === 0 })));
  if (catErr) return fail("No se pudieron guardar los rubros");

  revalidatePath(ROUTES.candidates);
  revalidatePath(ROUTES.dashboard);
  return { ok: true, slug, message: fields.status === "published" ? "Hoja de vida publicada" : "Cambios guardados" };
}

// ---------------------------------------------------------------------
// Ofertas de empleo
// ---------------------------------------------------------------------
export async function saveJob(_prev, formData) {
  const userId = await requireUser();
  await ensureProfile(userId);
  const parsed = jobSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail(firstError(parsed.error));

  const supabase = await createServerSupabase();
  const contactError = await saveContact(supabase, userId, formData);
  if (contactError) return fail(contactError);

  const id = String(formData.get("id") ?? "");
  if (id) {
    const { error } = await supabase.from("job_offers").update(nullify(parsed.data)).eq("id", id);
    if (error) return fail("No se pudo guardar la oferta");
  } else {
    const slug = await uniqueSlug(slugClient(supabase), "job_offers", parsed.data.title);
    const { error } = await supabase.from("job_offers").insert({ owner_id: userId, slug, ...nullify(parsed.data) });
    if (error) return fail("No se pudo publicar la oferta");
  }
  revalidatePath(ROUTES.jobs);
  revalidatePath(ROUTES.dashboard);
  redirect(ROUTES.dashboard);
}

export async function setJobStatus(formData) {
  await requireUser();
  const id = String(formData.get("id") ?? "");
  const status = String(formData.get("status") ?? "");
  if (!["open", "paused", "closed"].includes(status)) return;
  const supabase = await createServerSupabase();
  const patch = { status };
  if (status === "open") patch.expires_at = new Date(Date.now() + 45 * 864e5).toISOString(); // renueva 45 días
  await supabase.from("job_offers").update(patch).eq("id", id);
  revalidatePath(ROUTES.jobs);
  revalidatePath(ROUTES.dashboard);
}

export async function deleteJob(formData) {
  await requireUser();
  const supabase = await createServerSupabase();
  await supabase.from("job_offers").delete().eq("id", String(formData.get("id") ?? ""));
  revalidatePath(ROUTES.jobs);
  revalidatePath(ROUTES.dashboard);
}

// ---------------------------------------------------------------------
// Chat y denuncias
// ---------------------------------------------------------------------
export async function startConversation(formData) {
  const userId = await requireUser();
  await ensureProfile(userId);
  const supabase = await createServerSupabase();
  const { data, error } = await supabase.rpc("start_conversation", {
    p_subject_type: String(formData.get("type") ?? ""),
    p_subject_id: String(formData.get("id") ?? ""),
  });
  if (error || !data) {
    const back = safeBack(formData.get("back"));
    redirect(`${back}?error=${encodeURIComponent(error?.message === "cannot_message_yourself" ? "No podés escribirte a vos mismo" : "No se pudo iniciar la conversación")}`);
  }
  redirect(ROUTES.conversation(data));
}

export async function reportSubject(_prev, formData) {
  await requireUser();
  const parsed = reportSchema.safeParse(formToObject(formData));
  if (!parsed.success) return fail("Elegí un motivo");
  const supabase = await createServerSupabase();
  const { userId } = await auth();
  const { error } = await supabase.from("reports").insert({ reporter_id: userId, ...nullify(parsed.data) });
  if (error) return fail("No se pudo enviar la denuncia");
  return { ok: true, message: "Gracias, vamos a revisarlo." };
}
