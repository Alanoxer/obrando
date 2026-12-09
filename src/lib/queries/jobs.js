import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { findCategoryBySlug, resolveZone } from "./catalogs";
import { PAGE_SIZE } from "@/config/site";

const JOB_SELECT = `
  id, owner_id, slug, title, description, requirements, job_type, pay_min, pay_max, pay_frequency,
  positions, start_date, duration_text, location_text, status, expires_at, created_at,
  category:categories(slug, name), zone:zones(slug, name)
`;

export async function listJobs({ q, rubro, zona, tipo, page = 1 } = {}) {
  const supabase = await createServerSupabase();
  const [category, zone] = await Promise.all([findCategoryBySlug(rubro), resolveZone(zona)]);
  if ((rubro && !category) || (zona && !zone)) return { items: [], total: 0, page: 1, pages: 0 };

  const safePage = Math.max(1, Number(page) || 1);
  const from = (safePage - 1) * PAGE_SIZE;

  let query = supabase
    .from("job_offers")
    .select(JOB_SELECT, { count: "exact" })
    .eq("status", "open")
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  if (category) query = query.eq("category_id", category.id);
  if (zone) query = query.in("zone_id", zone.ids);
  if (tipo) query = query.eq("job_type", tipo);
  if (q?.trim()) query = query.textSearch("search", q.trim(), { config: "spanish", type: "websearch" });

  const { data, count, error } = await query;
  if (error) throw error;
  return { items: data ?? [], total: count ?? 0, page: safePage, pages: Math.ceil((count ?? 0) / PAGE_SIZE) };
}

export async function getLatestJobs(limit = 6) {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("job_offers")
    .select(JOB_SELECT)
    .eq("status", "open")
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}

export async function getJobBySlug(slug) {
  const supabase = await createServerSupabase();
  const { data: job } = await supabase.from("job_offers").select(JOB_SELECT).eq("slug", slug).maybeSingle();
  if (!job) return null;
  const { data: contact } = await supabase
    .from("contact_details")
    .select("phone, whatsapp, email, website")
    .eq("owner_id", job.owner_id)
    .maybeSingle();
  return { ...job, contact: contact ?? null };
}

export async function getMyJobs(userId) {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("job_offers")
    .select(JOB_SELECT)
    .eq("owner_id", userId)
    .order("created_at", { ascending: false });
  return data ?? [];
}

export async function getMyJob(id, userId) {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("job_offers").select("*").eq("id", id).eq("owner_id", userId).maybeSingle();
  return data;
}

export async function getOpenJobSlugs() {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("job_offers")
    .select("slug, updated_at")
    .eq("status", "open")
    .or(`expires_at.is.null,expires_at.gt.${new Date().toISOString()}`)
    .limit(5000);
  return data ?? [];
}
