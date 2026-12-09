import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { listConversations } from "@/lib/queries/chat";
import { Avatar } from "@/components/listings/Cards";
import { ROUTES } from "@/config/site";
import { timeAgo } from "@/lib/format";

export const metadata = { title: "Mensajes", robots: { index: false } };

export default async function MessagesPage() {
  const { userId } = await auth();
  const conversations = await listConversations(userId);

  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="mb-5 text-2xl sm:text-3xl">Mensajes</h1>
      {conversations.length === 0 ? (
        <div className="card p-10 text-center">
          <p className="font-semibold">Todavía no tenés conversaciones</p>
          <p className="mt-1 text-sm text-stone-600">Cuando le escribas a un profesional o te escriban a vos, van a aparecer acá.</p>
          <Link href={ROUTES.professionals} className="btn-primary mt-4">Buscar profesionales</Link>
        </div>
      ) : (
        <ul className="card divide-y divide-stone-100 overflow-hidden">
          {conversations.map((c) => (
            <li key={c.id}>
              <Link href={ROUTES.conversation(c.id)} className={`flex items-center gap-3 p-4 hover:bg-stone-50 ${c.unread ? "bg-brand-50" : ""}`}>
                <Avatar url={c.other.image_url} name={c.other.name} size={44} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="truncate font-semibold">{c.other.name}</p>
                    <span className="shrink-0 text-xs text-stone-400">{timeAgo(c.last?.created_at ?? c.created_at)}</span>
                  </div>
                  <p className="truncate text-xs text-stone-500">{c.subject.title}</p>
                  <p className="truncate text-sm text-stone-700">{c.last?.body ?? "Sin mensajes todavía"}</p>
                </div>
                {c.unread > 0 && <span className="grid h-6 min-w-6 place-items-center rounded-full bg-red-600 px-1.5 text-xs font-bold text-white">{c.unread}</span>}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
