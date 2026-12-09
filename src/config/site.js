// src/config/site.js
// Configuración central de Obrando. Todo texto o valor que antes estaba
// repetido por el proyecto viejo (nombre, rutas, etiquetas) vive acá.

export const SITE = {
  name: "Obrando",
  tagline: "Encontrá al profesional indicado para tu obra, o a quien te contrate",
  description:
    "Obrando conecta a quienes necesitan construir o reparar con contratistas, plomeros, electricistas y más profesionales de la construcción. También es el lugar donde los contratistas encuentran personal.",
  // Definir NEXT_PUBLIC_SITE_URL en el entorno; este valor es solo para desarrollo.
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  locale: "es_AR",
  lang: "es",
  country: "AR",
  currency: "ARS",
  defaultZone: "caba",
};

export const PAGE_SIZE = 12;

// ---------------------------------------------------------------------
// Rutas (en un solo lugar: si cambia una URL se cambia acá)
// ---------------------------------------------------------------------
export const ROUTES = {
  home: "/",

  professionals: "/profesionales",
  professionalsByCategory: (rubro) => `/profesionales/${rubro}`,
  professionalsByCategoryZone: (rubro, zona) => `/profesionales/${rubro}/${zona}`,
  professional: (slug) => `/profesional/${slug}`,

  candidates: "/candidatos",
  candidate: (slug) => `/candidato/${slug}`,

  jobs: "/empleos",
  job: (slug) => `/empleo/${slug}`,

  // Panel del usuario
  dashboard: "/panel",
  editProfessional: "/panel/perfil-profesional",
  editCandidate: "/panel/hoja-de-vida",
  newJob: "/panel/empleos/nuevo",
  editJob: (id) => `/panel/empleos/${id}`,

  messages: "/mensajes",
  conversation: (id) => `/mensajes/${id}`,
  notifications: "/notificaciones",
  favorites: "/favoritos",
  help: "/ayuda",
};

export const NAV_LINKS = [
  { href: ROUTES.professionals, label: "Profesionales", icon: "🛠️" },
  { href: ROUTES.jobs, label: "Empleos", icon: "💼" },
  { href: ROUTES.candidates, label: "Candidatos", icon: "👷" },
];

// Cada tipo de publicación con su color y etiqueta (reemplaza a SECTION_CONFIGS)
export const LISTING_TYPES = {
  professional: {
    label: "Profesional",
    badgeColor: "bg-blue-600",
    accent: "text-blue-600",
    path: ROUTES.professional,
  },
  job: {
    label: "Empleo",
    badgeColor: "bg-orange-500",
    accent: "text-orange-600",
    path: ROUTES.job,
  },
  candidate: {
    label: "Candidato",
    badgeColor: "bg-emerald-600",
    accent: "text-emerald-600",
    path: ROUTES.candidate,
  },
};

// ---------------------------------------------------------------------
// Valores de los selects / etiquetas (deben coincidir con los CHECK de schema.sql)
// ---------------------------------------------------------------------
export const PRICING_TYPES = {
  a_convenir: "A convenir",
  por_hora: "Por hora",
  por_dia: "Por día",
  por_m2: "Por m²",
  por_obra: "Por obra",
  desde: "Desde",
};

export const PRICING_SUFFIX = {
  a_convenir: "",
  por_hora: "/hora",
  por_dia: "/día",
  por_m2: "/m²",
  por_obra: "",
  desde: "",
};

export const AVAILABILITY = {
  inmediata: "Disponible ya",
  esta_semana: "Esta semana",
  este_mes: "Este mes",
  consultar: "Consultar",
};

export const CANDIDATE_AVAILABILITY = {
  inmediata: "Disponible ya",
  "2_semanas": "En 2 semanas",
  "1_mes": "En 1 mes",
  empleado: "Empleado actualmente",
};

export const JOB_TYPES = {
  "full-time": { label: "Tiempo completo", style: "bg-green-100 text-green-800" },
  "part-time": { label: "Medio tiempo", style: "bg-blue-100 text-blue-800" },
  por_obra: { label: "Por obra", style: "bg-orange-100 text-orange-800" },
  freelance: { label: "Freelance", style: "bg-purple-100 text-purple-800" },
  default: { label: "", style: "bg-gray-100 text-gray-800" },
};

export const PAY_FREQUENCIES = {
  hora: "hora",
  dia: "día",
  semana: "semana",
  quincena: "quincena",
  mes: "mes",
  a_convenir: "a convenir",
};

export const CREDENTIAL_KINDS = {
  matricula: "Matrícula",
  certificado: "Certificado",
  estudio: "Estudio",
  seguro: "Seguro",
};

export const LISTING_ORDER = {
  recientes: { label: "Más recientes", column: "created_at", ascending: false },
  precio: { label: "Menor precio", column: "price_from", ascending: true },
};

export const REPORT_REASONS = {
  spam: "Spam",
  estafa: "Posible estafa",
  contenido_inapropiado: "Contenido inapropiado",
  datos_falsos: "Datos falsos",
  otro: "Otro",
};

export const IMAGE_LIMITS = {
  maxPerItem: 8,
  maxFileSizeMb: 5,
  types: ["image/jpeg", "image/png", "image/webp"],
};
