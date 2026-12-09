# Obrando

Plataforma para que profesionales de la construcción publiquen su portafolio, para que quienes buscan reparar o construir los contacten, y para que contratistas y candidatos se encuentren (empleos y hojas de vida).

Stack: Next.js 15 (App Router) · Clerk · Supabase (Postgres + RLS + Realtime + Storage) · Tailwind · Alibaba Cloud ECS.

## 1. Base de datos (Supabase)
1. Creá un proyecto en supabase.com.
2. SQL Editor → pegá y ejecutá `supabase/schema.sql`, y después `supabase/seed.sql`.
3. Project Settings → API: copiá la URL, la `anon key` y la `service_role key`.

## 2. Autenticación (Clerk)
1. Creá la aplicación en dashboard.clerk.com (idioma español).
2. Activá la integración con Supabase: Clerk Dashboard → *Integrations → Supabase*, y en Supabase → *Authentication → Third-party → Clerk* con tu dominio de Clerk. Así el `sub` del token es el ID de usuario que usan las políticas RLS.
3. Webhooks → agregá `https://TU-DOMINIO/api/webhooks/clerk` con los eventos `user.created`, `user.updated`, `user.deleted`. Copiá el *Signing secret*.

## 3. Variables de entorno
Copiá `.env.example` a `.env.local` y completá los valores. `SUPABASE_SERVICE_ROLE_KEY` es solo de servidor: nunca la expongas en el navegador ni la subas al repositorio.

## 4. Correr
```bash
npm install
npm run dev      # http://localhost:3000
npm run build && npm start
```

## 5. Deploy en Alibaba Cloud ECS
- Ubuntu + Node 20/22, Nginx como proxy inverso (HTTPS con Let's Encrypt) hacia `localhost:3000`.
- `npm ci && npm run build`, y `pm2 start npm --name obrando -- start`.
- Cargá las variables de entorno en el servidor.
- Con Supabase Realtime no hace falta un servidor de sockets propio.

## Estructura
Ver `ESTRUCTURA.md`. Lo principal:
- `src/config/site.js`: textos, rutas, etiquetas y límites.
- `src/lib/queries/*`: lecturas (con RLS según el usuario).
- `src/app/actions.js`: escrituras (server actions con validación zod).
- `src/app/api/upload`: subida y procesado de imágenes con sharp.
- `supabase/`: esquema y datos iniciales.

## Pendiente antes de lanzar
- Verificar disponibilidad de marca (INPI clases 35/37/42) y de dominio (NIC.ar / .com).
- Términos y política de privacidad (Ley 25.326: las hojas de vida contienen datos personales).
- Probar las políticas de Storage con archivos reales en tu proyecto de Supabase.
