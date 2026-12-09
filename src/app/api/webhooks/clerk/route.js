import { verifyWebhook } from "@clerk/nextjs/webhooks";
import { createAdminSupabase } from "@/lib/supabase/admin";

export const runtime = "nodejs";

// Sincroniza usuarios de Clerk con la tabla `profiles`.
// Configurar en Clerk > Webhooks con los eventos user.created, user.updated y user.deleted.
export async function POST(req) {
  let evt;
  try {
    evt = await verifyWebhook(req); // usa CLERK_WEBHOOK_SIGNING_SECRET
  } catch {
    return new Response("Firma inválida", { status: 400 });
  }

  const supabase = createAdminSupabase();

  if (evt.type === "user.created" || evt.type === "user.updated") {
    const u = evt.data;
    const { error } = await supabase.from("profiles").upsert({
      id: u.id,
      username: u.username ?? null,
      first_name: u.first_name ?? null,
      last_name: u.last_name ?? null,
      image_url: u.image_url ?? null,
    });
    if (error) return new Response(error.message, { status: 500 });
  }

  if (evt.type === "user.deleted" && evt.data.id) {
    // Derecho de supresión (Ley 25.326): se borra todo lo que el usuario publicó
    const id = evt.data.id;
    await supabase.from("conversations").delete().or(`initiator_id.eq.${id},owner_id.eq.${id}`);
    await supabase.from("notifications").delete().eq("user_id", id);
    await supabase.from("favorites").delete().eq("user_id", id);
    await supabase.from("reports").delete().eq("reporter_id", id);
    await supabase.from("credentials").delete().eq("owner_id", id);
    await supabase.from("job_offers").delete().eq("owner_id", id);
    await supabase.from("pro_profiles").delete().eq("owner_id", id);
    await supabase.from("candidate_profiles").delete().eq("owner_id", id);
    await supabase.from("contact_details").delete().eq("owner_id", id);
    await supabase.from("profiles").delete().eq("id", id);
    for (const bucket of ["portfolio", "credentials", "cvs"]) {
      const { data: files } = await supabase.storage.from(bucket).list(id, { limit: 1000 });
      if (files?.length) {
        // Los archivos están en subcarpetas: se listan un nivel más
        const paths = [];
        for (const f of files) {
          if (f.id) paths.push(`${id}/${f.name}`);
          else {
            const { data: inner } = await supabase.storage.from(bucket).list(`${id}/${f.name}`, { limit: 1000 });
            for (const i of inner ?? []) paths.push(`${id}/${f.name}/${i.name}`);
          }
        }
        if (paths.length) await supabase.storage.from(bucket).remove(paths);
      }
    }
  }

  return new Response("ok");
}
