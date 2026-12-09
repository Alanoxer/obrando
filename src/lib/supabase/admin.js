import "server-only";
import { createClient } from "@supabase/supabase-js";

// Service role: se saltea RLS. Usar solo en el servidor y para tareas
// del sistema (webhook de Clerk, sincronizar el perfil del usuario).
export function createAdminSupabase() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("Falta SUPABASE_SERVICE_ROLE_KEY");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
