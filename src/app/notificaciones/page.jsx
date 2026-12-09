import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { listNotifications } from "@/lib/queries/chat";
import { ROUTES } from "@/config/site";
import { timeAgo } from "@/lib/format";

export const metadata = { title: "Notificaciones", robots: { index: false } };

export default async function NotificationsPage() {
  const { userId } = await auth();
  const items = await listNotifications(userId);
  return (
    <div className="container-page max-w-3xl py-8">
      <h1 className="mb-5 text-2xl sm:text-3xl">Notificaciones</h1>
      {items.length === 0 ? (
        <div className="card p-10 text-center text-stone-600">No tenés notificaciones.</div>
      ) : (
        <ul className="card divide-y divide-stone-100 overflow-hidden">
          {items.map((n) => (
            <li key={n.id}>
              <Link href={n.conversation_id ? ROUTES.conversation(n.conversation_id) : ROUTES.messages} className={`block p-4 hover:bg-stone-50 ${n.read_at ? "" : "bg-brand-50"}`}>
                <p className="font-medium">{n.title}</p>
                {n.body && <p className="truncate text-sm text-stone-600">{n.body}</p>}
                <p className="mt-0.5 text-xs text-stone-400">{timeAgo(n.created_at)}</p>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
