import "server-only";
import { unstable_cache } from "next/cache";
import { createClient } from "@supabase/supabase-js";

// Los catálogos son públicos y casi no cambian: cliente anónimo + caché de 1 hora.
function anon() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY, {
    auth: { persistSession: false },
  });
}

export const getCategories = unstable_cache(
  async () => {
    const { data, error } = await anon()
      .from("categories")
      .select("id, slug, name, group_name, sort_order")
      .order("sort_order");
    if (error) throw error;
    return data ?? [];
  },
  ["categories"],
  { revalidate: 3600 }
);

export const getZones = unstable_cache(
  async () => {
    const { data, error } = await anon()
      .from("zones")
      .select("id, slug, name, level, parent_id")
      .order("name");
    if (error) throw error;
    return data ?? [];
  },
  ["zones"],
  { revalidate: 3600 }
);

// Zonas donde se puede elegir (barrios/partidos), agrupadas por su provincia
export async function getZoneGroups() {
  const zones = await getZones();
  const provinces = zones.filter((z) => z.level === "province");
  return provinces
    .map((p) => ({ province: p, areas: zones.filter((z) => z.parent_id === p.id) }))
    .filter((g) => g.areas.length > 0);
}

export async function findCategoryBySlug(slug) {
  if (!slug) return null;
  return (await getCategories()).find((c) => c.slug === slug) ?? null;
}

// Devuelve la zona y todos los IDs que cubre (si es una provincia, incluye sus barrios)
export async function resolveZone(slug) {
  if (!slug) return null;
  const zones = await getZones();
  const zone = zones.find((z) => z.slug === slug);
  if (!zone) return null;
  const ids = [zone.id, ...zones.filter((z) => z.parent_id === zone.id).map((z) => z.id)];
  return { ...zone, ids };
}
