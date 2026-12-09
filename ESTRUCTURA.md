# Obrando — estructura del proyecto y migración desde Buenos Aires Markets

Stack: **Next.js (App Router) + Clerk + Supabase (Postgres, Realtime, Storage) en Alibaba Cloud ECS**.

## 1. Decisiones de arquitectura

| Tema | Proyecto viejo | Obrando |
|---|---|---|
| Datos en páginas | Cada página servidor llamaba por HTTP (`axios`) a su propia API pública | Las páginas servidor consultan Supabase **directamente** (`lib/queries/*`). Sin saltos HTTP innecesarios |
| API propia | `/api/products`, `/api/jobs`, etc. con SQL a mano | Solo Route Handlers para lo que necesita servidor: procesar imágenes (sharp), webhook de Clerk |
| Seguridad | El cliente mandaba `userEmail` / `userId` y el servidor confiaba | RLS en Supabase con el ID de Clerk (`sub` del JWT). Nadie edita ni borra lo ajeno |
| Chat | `server.js` con Socket.IO + conexión MySQL por evento | **Supabase Realtime** sobre `messages` y `notifications`. Sin servidor de sockets |
| Quién es el otro participante | Lo decidía el cliente | RPC `start_conversation()` valida el dueño en la base |
| Imágenes | Alibaba OSS | Supabase Storage (buckets `portfolio`, `credentials`, `cvs`). Si preferís seguir con OSS, solo cambia `lib/storage` |
| Usuarios | Clerk + tabla `users` inexistente en el código | Clerk + tabla `profiles` sincronizada por webhook |
| Textos / rutas | Repetidos y con nombres de ciudades mezclados | `config/site.js` único |

Con Realtime desaparece `server.js`, así que el deploy en ECS pasa a ser un `next start` normal.

## 2. Árbol de carpetas

```
obrando/
├─ supabase/
│  ├─ schema.sql                 # tablas, RLS, triggers, RPC, storage
│  └─ seed.sql                   # rubros y zonas
├─ src/
│  ├─ config/site.js             # nombre, rutas, etiquetas, límites
│  ├─ middleware.js              # clerkMiddleware (rutas /panel, /mensajes protegidas)
│  ├─ lib/
│  │  ├─ supabase/
│  │  │  ├─ server.js            # cliente con el token de Clerk (Server Components y actions)
│  │  │  ├─ client.js            # cliente para el navegador (Realtime)
│  │  │  └─ admin.js             # service role (solo webhook y tareas de moderación)
│  │  ├─ queries/
│  │  │  ├─ professionals.js     # listar, buscar, detalle por slug
│  │  │  ├─ candidates.js
│  │  │  ├─ jobs.js
│  │  │  ├─ chat.js
│  │  │  └─ catalogs.js          # rubros y zonas (cacheados)
│  │  ├─ slug.js                 # generateSlug / uniqueSlug
│  │  ├─ images.js               # procesamiento con sharp (redimensionar, comprimir)
│  │  └─ validators.js           # zod: perfil, oferta, hoja de vida, mensaje
│  ├─ app/
│  │  ├─ layout.jsx              # lang="es", ClerkProvider, Header, Footer (un solo <main>)
│  │  ├─ page.jsx                # home: buscador por rubro/zona + destacados
│  │  ├─ profesionales/
│  │  │  ├─ page.jsx             # listado + filtros (?rubro=&zona=&orden=&page=)
│  │  │  └─ [rubro]/[[...zona]]/page.jsx   # páginas SEO: "plomeros en Palermo"
│  │  ├─ profesional/[slug]/page.jsx       # portafolio público
│  │  ├─ empleos/page.jsx
│  │  ├─ empleo/[slug]/page.jsx
│  │  ├─ candidatos/page.jsx     # requiere sesión (datos personales)
│  │  ├─ candidato/[slug]/page.jsx
│  │  ├─ panel/
│  │  │  ├─ page.jsx             # resumen: mis publicaciones, mensajes
│  │  │  ├─ perfil-profesional/page.jsx
│  │  │  ├─ hoja-de-vida/page.jsx
│  │  │  └─ empleos/{nuevo,[id]}/page.jsx
│  │  ├─ mensajes/{page.jsx,[id]/page.jsx}
│  │  ├─ notificaciones/page.jsx
│  │  ├─ ayuda/page.jsx
│  │  ├─ sitemap.js, robots.js
│  │  └─ api/
│  │     ├─ webhooks/clerk/route.js  # sincroniza profiles
│  │     └─ upload/route.js          # sube y procesa imágenes
│  └─ components/
│     ├─ layout/        Header, Footer, MobileMenu
│     ├─ listings/      ListingCard, ProCard, JobCard, CandidateCard, Filters, Pagination, ResultsGrid
│     ├─ profile/       PortfolioGallery, CredentialsList, ContactBox, AvailabilityBadge
│     ├─ forms/         InputField, SelectField, TextAreaField, RadioGroup, ZoneSelector, ImageUploader
│     ├─ chat/          ChatWindow, ChatForm, ChatMessage, ChatHeader, SubjectHeader, ConversationList
│     └─ notifications/ NotificationsDropdown
└─ .env.local   # CLERK_*, NEXT_PUBLIC_SUPABASE_URL, NEXT_PUBLIC_SUPABASE_ANON_KEY,
                # SUPABASE_SERVICE_ROLE_KEY, NEXT_PUBLIC_SITE_URL
```

## 3. Mapa de reutilización

| Archivo viejo | Qué pasa |
|---|---|
| `ProductCard` + `ProductImage` + `ProductPrice` + `ProductDetails` | Se unifican en `ListingCard` con variantes `ProCard`, `JobCard`, `CandidateCard`. Se corrige el `setIsFavorite` sin declarar |
| `SingleProduct` | Base del detalle de profesional (galería, pestañas móviles, contacto). Se quitan envío, permuta, estado y el botón de borrar en la ficha |
| `SingleProductFacebook` | Se elimina (era para productos importados). También el `aggregateRating` inventado |
| `ProductForm` + `InputField`, `SelectField`, `TextAreaField`, `RadioGroup` | Los campos se conservan. El `CONFIG` por sección se reemplaza por tres formularios con esquema zod |
| `ZoneSelector` (modal por comunas) | Se conserva, leyendo la tabla `zones` y con soporte para zonas de cobertura múltiple |
| `DashBoard` (sidebar de categorías) | Se reescribe como `Filters` basado en `searchParams`, sin rutas de 6 segmentos |
| `Pagination` | Se conserva la idea; deja de recortar el último carácter del pathname y usa `?page=` |
| `Header`, `Footer` | Se conservan con la nueva marca y datos de contacto. Se corrige el `<main>` anidado |
| `NotificationsDropdown`, `Chat*`, `LoadingSpinner` | Se conservan; cambia el origen de datos a Supabase Realtime |
| `app/api/products/route.js` | Se descarta: reemplazado por `lib/queries/*` y RLS |
| `server.js` | Se descarta: reemplazado por Realtime |
| `chat/info`, `chat/conversations`, `chat/messages`, `notifications/*` | Se descartan: reemplazados por RPC, políticas RLS y triggers |
| `sectionConfig.js` | Se reemplaza por `config/site.js` |
| Constantes de zonas en el endpoint | Pasan a la tabla `zones` (una sola fuente de verdad) |

## 4. Rutas y SEO

- Listados filtrables con `searchParams` y páginas indexables por combinación **rubro + zona** (`/profesionales/plomeria/palermo`), que es lo que la gente busca en Google.
- Perfiles de profesionales y empleos: públicos, con JSON-LD (`LocalBusiness`/`Service` y `JobPosting`), sin `aggregateRating` falso y con teléfono visible solo con sesión iniciada.
- Candidatos: solo con sesión (`noindex`), por tratarse de datos personales.
- `sitemap.js` dinámico con perfiles publicados y ofertas abiertas.

## 5. Privacidad y moderación (ya contempladas en el esquema)

- `contact_details` separada: teléfono/WhatsApp visibles solo para usuarios registrados y únicamente de quien tiene algo publicado.
- Candidatos legibles solo con sesión; CV y documentos en buckets privados (acceso por URL firmada generada en el servidor).
- `verified` (perfil) y `verified_at` (credencial) solo los modifica el equipo; el usuario puede *declarar* una matrícula y subir el documento.
- Tabla `reports` para denunciar perfiles, ofertas o mensajes.
- Las hojas de vida contienen datos personales: conviene revisar la Ley 25.326 de protección de datos personales y redactar términos y política de privacidad antes del lanzamiento.

## 6. Fases

1. **MVP**: catálogos, perfil profesional con portafolio, ofertas de empleo, hoja de vida, búsqueda, chat y notificaciones.
2. Reseñas verificadas, favoritos y denuncias en la interfaz, panel de moderación, verificación de matrículas.
3. Solicitudes de presupuesto (el cliente publica lo que necesita y los profesionales responden).
4. Expansión a otras ciudades y países (la tabla `zones` ya admite varios países).
