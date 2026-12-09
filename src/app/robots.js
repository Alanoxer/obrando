import { SITE } from "@/config/site";

export default function robots() {
  return {
    rules: [{ userAgent: "*", allow: "/", disallow: ["/panel", "/mensajes", "/notificaciones", "/candidatos", "/candidato/", "/api/"] }],
    sitemap: `${SITE.url}/sitemap.xml`,
  };
}
