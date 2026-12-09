import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";
import { findCategoryBySlug, resolveZone } from "./catalogs";
import { PAGE_SIZE, LISTING_ORDER } from "@/config/site";

const CARD_SELECT = `
  id, slug, display_name, kind, headline, years_experience, pricing_type, price_from,
  availability, free_quote, emergency_service, verified, avatar_url, created_at,
  main_zone:zones!main_zone_id(slug, name),
  pro_categories(is_primary, categories(slug, name)),
  portfolio_items(images, position)
`;

// Listado con filtros. Todo viene de la URL: ?q=&rubro=&zona=&orden=&page=
export async function listProfessionals({ q, rubro, zona, orden = "recientes", page = 1 } = {}) {
  const supabase = await createServerSupabase();
  const [category, zone] = await Promise.all([findCategoryBySlug(rubro), resolveZone(zona)]);
  if ((rubro && !category) || (zona && !zone)) return { items: [], total: 0, page: 1, pages: 0, category, zone };

  const safePage = Math.max(1, Number(page) || 1);
  const from = (safePage - 1) * PAGE_SIZE;
  const sort = LISTING_ORDER[orden] ?? LISTING_ORDER.recientes;

  let select = CARD_SELECT;
  if (category) select += ", cat_filter:pro_categories!inner(category_id)";

  let query = supabase
    .from("pro_profiles")
    .select(select, { count: "exact" })
    .eq("status", "published")
    .order("verified", { ascending: false })
    .order(sort.column, { ascending: sort.ascending, nullsFirst: false })
    .order("position", { referencedTable: "portfolio_items" })
    .limit(1, { referencedTable: "portfolio_items" })
    .range(from, from + PAGE_SIZE - 1);

  if (category) query = query.eq("cat_filter.category_id", category.id);
  if (q?.trim()) query = query.textSearch("search", q.trim(), { config: "spanish", type: "websearch" });

  if (zone) {
    // Profesionales cuya zona principal está en la zona pedida, o que declaran cubrirla
    const { data: covered } = await supabase.from("pro_zones").select("pro_id").in("zone_id", zone.ids).limit(1000);
    const coveredIds = [...new Set((covered ?? []).map((r) => r.pro_id))];
    const ors = [`main_zone_id.in.(${zone.ids.join(",")})`];
    if (coveredIds.length) ors.push(`id.in.(${coveredIds.join(",")})`);
    query = query.or(ors.join(","));
  }

  const { data, count, error } = await query;
  if (error) throw error;
  return {
    items: data ?? [],
    total: count ?? 0,
    page: safePage,
    pages: Math.ceil((count ?? 0) / PAGE_SIZE),
    category,
    zone,
  };
}

export async function getLatestProfessionals(limit = 6) {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("pro_profiles")
    .select(CARD_SELECT)
    .eq("status", "published")
    .order("verified", { ascending: false })
    .order("created_at", { ascending: false })
    .order("position", { referencedTable: "portfolio_items" })
    .limit(1, { referencedTable: "portfolio_items" })
    .limit(limit);
  return data ?? [];
}

// Ficha completa. El teléfono y los datos de contacto solo llegan si hay sesión (lo decide RLS).
export async function getProfessionalBySlug(slug) {
  const supabase = await createServerSupabase();
  const { data: pro } = await supabase
    .from("pro_profiles")
    .select(
      `*, main_zone:zones!main_zone_id(id, slug, name),
       pro_categories(is_primary, categories(id, slug, name)),
       pro_zones(zones(id, slug, name))`
    )
    .eq("slug", slug)
    .maybeSingle();
  if (!pro) return null;

  const [portfolio, credentials, contact] = await Promise.all([
    supabase.from("portfolio_items").select("*").eq("pro_id", pro.id).order("position").order("created_at", { ascending: false }),
    supabase.from("credentials").select("id, kind, title, issuer, number, issued_year, verified_at").eq("owner_id", pro.owner_id).order("created_at"),
    supabase.from("contact_details").select("phone, whatsapp, email, website").eq("owner_id", pro.owner_id).maybeSingle(),
  ]);

  return {
    ...pro,
    portfolio: portfolio.data ?? [],
    credentials: credentials.data ?? [],
    contact: contact.data ?? null,
  };
}

// Para el panel: el perfil del usuario actual con todo lo editable
export async function getMyProfessional(userId) {
  const supabase = await createServerSupabase();
  const { data: pro } = await supabase
    .from("pro_profiles")
    .select("*, pro_categories(category_id, is_primary), pro_zones(zone_id)")
    .eq("owner_id", userId)
    .maybeSingle();

  const [contact, credentials, portfolio] = await Promise.all([
    supabase.from("contact_details").select("phone, whatsapp, email, website").eq("owner_id", userId).maybeSingle(),
    supabase.from("credentials").select("*").eq("owner_id", userId).order("created_at"),
    pro
      ? supabase.from("portfolio_items").select("*").eq("pro_id", pro.id).order("position").order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
  ]);

  return { pro, contact: contact.data, credentials: credentials.data ?? [], portfolio: portfolio.data ?? [] };
}

export async function getPublishedProfessionalSlugs() {
  const supabase = await createServerSupabase();
  const { data } = await supabase.from("pro_profiles").select("slug, updated_at").eq("status", "published").limit(5000);
  return data ?? [];
}
