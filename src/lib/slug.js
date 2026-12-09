export function generateSlug(text) {
  return String(text ?? "")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
}

// Devuelve un slug que no existe todavía en la tabla (agrega un sufijo corto si hace falta).
export async function uniqueSlug(supabase, table, text) {
  const base = generateSlug(text) || "perfil";
  let candidate = base;
  for (let i = 0; i < 5; i++) {
    const { data } = await supabase.from(table).select("id").eq("slug", candidate).maybeSingle();
    if (!data) return candidate;
    candidate = `${base}-${Math.random().toString(36).slice(2, 6)}`;
  }
  return `${base}-${Date.now().toString(36)}`;
}
