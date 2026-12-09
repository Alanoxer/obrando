import "server-only";
import { currentUser } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { createAdminSupabase } from "@/lib/supabase/admin";

// Garantiza que exista la fila del usuario en `profiles` (nombre para el chat).
// Normalmente la crea el webhook de Clerk; esto cubre desarrollo local o webhooks demorados.
export async function ensureProfile(userId) {
  if (!userId || !process.env.SUPABASE_SERVICE_ROLE_KEY) return;
  try {
    const supabase = await createServerSupabase();
    const { data } = await supabase.from("profiles").select("id").eq("id", userId).maybeSingle();
    if (data) return;
    const user = await currentUser();
    if (!user) return;
    await createAdminSupabase().from("profiles").upsert({
      id: user.id,
      username: user.username,
      first_name: user.firstName,
      last_name: user.lastName,
      image_url: user.imageUrl,
    });
  } catch (e) {
    console.error("ensureProfile:", e);
  }
}
