import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { findCategoryBySlug, resolveZone } from "./catalogs";
import { PAGE_SIZE } from "@/config/site";

const CARD_SELECT = `
  id, slug, display_name, headline, years_experience, skills, availability, job_types,
  avatar_url, has_own_tools, has_vehicle, can_travel, created_at,
  main_zone:zones!main_zone_id(slug, name),
  candidate_categories(is_primary, categories(slug, name))
`;

// Solo se llama con sesión iniciada (RLS devuelve vacío para anónimos)
export async function listCandidates({ q, rubro, zona, disponibilidad, page = 1 } = {}) {
  const supabase = await createServerSupabase();
  const [category, zone] = await Promise.all([findCategoryBySlug(rubro), resolveZone(zona)]);
  if ((rubro && !category) || (zona && !zone)) return { items: [], total: 0, page: 1, pages: 0 };

  const safePage = Math.max(1, Number(page) || 1);
  const from = (safePage - 1) * PAGE_SIZE;

  let select = CARD_SELECT;
  if (category) select += ", cat_filter:candidate_categories!inner(category_id)";

  let query = supabase
    .from("candidate_profiles")
    .select(select, { count: "exact" })
    .eq("status", "published")
    .order("created_at", { ascending: false })
    .range(from, from + PAGE_SIZE - 1);

  if (category) query = query.eq("cat_filter.category_id", category.id);
  if (zone) query = query.in("main_zone_id", zone.ids);
  if (disponibilidad) query = query.eq("availability", disponibilidad);
  if (q?.trim()) query = query.textSearch("search", q.trim(), { config: "spanish", type: "websearch" });

  const { data, count, error } = await query;
  if (error) throw error;
  return { items: data ?? [], total: count ?? 0, page: safePage, pages: Math.ceil((count ?? 0) / PAGE_SIZE) };
}

export async function getCandidateBySlug(slug) {
  const supabase = await createServerSupabase();
  const { data: cand } = await supabase
    .from("candidate_profiles")
    .select(
      `*, main_zone:zones!main_zone_id(slug, name),
       candidate_categories(is_primary, categories(slug, name))`
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!cand) return null;

  const [portfolio, credentials, contact] = await Promise.all([
    supabase.from("portfolio_items").select("*").eq("candidate_id", cand.id).order("position"),
    supabase.from("credentials").select("id, kind, title, issuer, number, issued_year, verified_at").eq("owner_id", cand.owner_id),
    supabase.from("contact_details").select("phone, whatsapp, email").eq("owner_id", cand.owner_id).maybeSingle(),
  ]);

  // El CV vive en un bucket privado: se entrega con una URL firmada de corta duración
  let cvUrl = null;
  if (cand.cv_path) {
    const { data } = await supabase.storage.from("cvs").createSignedUrl(cand.cv_path, 600);
    cvUrl = data?.signedUrl ?? null;
  }

  return { ...cand, portfolio: portfolio.data ?? [], credentials: credentials.data ?? [], contact: contact.data ?? null, cvUrl };
}

export async function getMyCandidate(userId) {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("candidate_profiles")
    .select("*, candidate_categories(category_id, is_primary)")
    .eq("owner_id", userId)
    .maybeSingle();
  return data;
}
