import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";

// Rutas que exigen sesión. Las fichas públicas de profesionales y empleos no.
const isProtected = createRouteMatcher([
  "/panel(.*)",
  "/mensajes(.*)",
  "/notificaciones(.*)",
  "/candidatos(.*)",
  "/candidato(.*)",
]);

export default clerkMiddleware(async (auth, req) => {
  if (isProtected(req)) await auth.protect();
});

export const config = {
  matcher: [
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
