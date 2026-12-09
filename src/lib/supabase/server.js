import "server-only";
import { createClient } from "@supabase/supabase-js";
import { auth } from "@clerk/nextjs/server";

// Cliente que actúa "como el usuario": envía el token de Clerk y por lo tanto
// las políticas RLS de la base se aplican con su ID. Si no hay sesión, usa la
// clave anónima (solo ve lo público).
export async function createServerSupabase() {
  const { getToken } = await auth();
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
    {
      accessToken: async () => (await getToken()) ?? null,
      auth: { persistSession: false },
    }
  );
}
