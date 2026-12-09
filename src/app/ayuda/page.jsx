import { SITE } from "@/config/site";

export const metadata = { title: "Ayuda", description: `Preguntas frecuentes sobre ${SITE.name}.` };

const FAQ = [
  ["¿Cuesta algo publicar?", "Crear tu portafolio, tu hoja de vida o una oferta de empleo es gratis."],
  ["¿Quién puede ver mi teléfono?", "Solo los usuarios con sesión iniciada. Nunca se muestra a visitantes anónimos ni a buscadores."],
  ["¿Quién puede ver mi hoja de vida?", "Solo usuarios registrados (contratistas, empresas y profesionales). No aparece en Google. Podés pausarla o borrarla cuando quieras."],
  ["¿Qué significa “Declarada” y “Verificada” en una matrícula?", "“Declarada” es lo que el profesional informa. “Verificada” significa que el equipo de Obrando revisó el comprobante."],
  ["¿Cómo contacto a un profesional?", "Ingresá a su perfil y usá “Pedir presupuesto” para abrir un chat, o llamalo si dejó su teléfono."],
  ["¿Cómo denuncio un perfil o una oferta sospechosa?", "Usá el botón “Denunciar” al pie del panel de contacto. Nunca pagues por adelantado a alguien que no conocés."],
  ["¿Cómo elimino mi cuenta y mis datos?", "Eliminá tu cuenta desde el menú de tu usuario. Se borran tus publicaciones, mensajes y archivos."],
];

export default function HelpPage() {
  return (
    <div className="container-page max-w-3xl py-10">
      <h1 className="mb-6 text-3xl">Ayuda</h1>
      <div className="space-y-3">
        {FAQ.map(([q, a]) => (
          <details key={q} className="card p-4">
            <summary className="cursor-pointer font-semibold">{q}</summary>
            <p className="mt-2 text-sm text-stone-700">{a}</p>
          </details>
        ))}
      </div>
    </div>
  );
}
