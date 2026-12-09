import { auth } from "@clerk/nextjs/server";
import { createServerSupabase } from "@/lib/supabase/server";
import { IMAGE_LIMITS } from "@/config/site";

const MAX_BYTES = IMAGE_LIMITS.maxFileSizeMb * 1024 * 1024;

const json = (body, status = 200) => Response.json(body, { status });

// Detecta el tipo real del archivo por sus primeros bytes: no confía en el nombre ni en el Content-Type.
function sniff(b) {
  if (b[0] === 0x25 && b[1] === 0x50 && b[2] === 0x44 && b[3] === 0x46) return { type: "application/pdf", ext: "pdf" };
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return { type: "image/jpeg", ext: "jpg" };
  if (b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47) return { type: "image/png", ext: "png" };
  if (b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46 && b[8] === 0x57 && b[9] === 0x45 && b[10] === 0x42 && b[11] === 0x50)
    return { type: "image/webp", ext: "webp" };
  return null;
}

// POST multipart: file + kind (portfolio | avatar | cv | credential)
//  - portfolio / avatar: imagen (el navegador ya la achicó y la pasó a WebP), bucket público
//  - cv: PDF, bucket privado "cvs"
//  - credential: PDF o imagen, bucket privado "credentials"
export async function POST(req) {
  const { userId } = await auth();
  if (!userId) return json({ error: "Iniciá sesión para subir archivos" }, 401);

  let form;
  try {
    form = await req.formData();
  } catch {
    return json({ error: "Solicitud inválida" }, 400);
  }

  const file = form.get("file");
  const kind = form.get("kind");
  if (!(file instanceof File) || !["portfolio", "avatar", "cv", "credential"].includes(kind)) {
    return json({ error: "Archivo o tipo inválido" }, 400);
  }
  if (file.size > MAX_BYTES) return json({ error: `El archivo supera ${IMAGE_LIMITS.maxFileSizeMb} MB` }, 413);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const detected = sniff(bytes);
  if (!detected) return json({ error: "Formato no permitido. Usá JPG, PNG, WebP o PDF." }, 400);

  const isPdf = detected.ext === "pdf";
  if (isPdf && kind !== "cv" && kind !== "credential") return json({ error: "Acá solo se aceptan imágenes" }, 400);
  if (!isPdf && kind === "cv") return json({ error: "La hoja de vida debe ser un PDF" }, 400);

  const supabase = await createServerSupabase();
  try {
    if (kind === "cv" || kind === "credential") {
      const bucket = kind === "cv" ? "cvs" : "credentials";
      const path = `${userId}/${crypto.randomUUID()}.${detected.ext}`;
      const { error } = await supabase.storage.from(bucket).upload(path, bytes, { contentType: detected.type });
      if (error) throw error;
      return json({ path });
    }

    const path = `${userId}/${kind}/${crypto.randomUUID()}.${detected.ext}`;
    const { error } = await supabase.storage.from("portfolio").upload(path, bytes, { contentType: detected.type });
    if (error) throw error;
    const { data } = supabase.storage.from("portfolio").getPublicUrl(path);
    return json({ url: data.publicUrl });
  } catch (e) {
    console.error("upload:", e);
    return json({ error: "No se pudo subir el archivo. Probá de nuevo." }, 400);
  }
}