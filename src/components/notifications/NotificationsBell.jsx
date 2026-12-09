"use client";
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useUser } from "@clerk/nextjs";
import { Bell } from "lucide-react";
import { useSupabaseClient } from "@/lib/supabase/client";
import { ROUTES } from "@/config/site";
import { timeAgo } from "@/lib/format";

// Campana con contador en vivo (Supabase Realtime sobre `notifications`)
export default function NotificationsBell() {
  const { user } = useUser();
  const supabase = useSupabaseClient();
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const boxRef = useRef(null);

  const load = useCallback(async () => {
    const { data } = await supabase
      .from("notifications")
      .select("id, title, body, conversation_id, created_at, read_at")
      .order("created_at", { ascending: false })
      .limit(8);
    setItems(data ?? []);
  }, [supabase]);

  useEffect(() => {
    if (!user?.id) return;
    load();
    const channel = supabase
      .channel(`notifications:${user.id}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: `user_id=eq.${user.id}` }, load)
      .subscribe();
    return () => { supabase.removeChannel(channel); };
  }, [user?.id, supabase, load]);

  useEffect(() => {
    const close = (e) => { if (boxRef.current && !boxRef.current.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const unread = items.filter((n) => !n.read_at).length;

  async function markAll() {
    await supabase.from("notifications").update({ read_at: new Date().toISOString() }).is("read_at", null);
    load();
  }

  return (
    <div className="relative" ref={boxRef}>
      <button onClick={() => setOpen(!open)} aria-label="Notificaciones" className="relative grid h-10 w-10 place-items-center rounded-lg hover:bg-stone-100">
        <Bell size={20} />
        {unread > 0 && (
          <span className="absolute right-1 top-1 grid h-4 min-w-4 place-items-center rounded-full bg-red-600 px-1 text-[10px] font-bold text-white">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 mt-2 w-80 overflow-hidden rounded-xl border border-stone-200 bg-white shadow-xl">
          <div className="flex items-center justify-between border-b border-stone-100 px-4 py-3">
            <p className="text-sm font-semibold">Notificaciones</p>
            {unread > 0 && <button onClick={markAll} className="text-xs text-brand-700 hover:underline">Marcar todas como leídas</button>}
          </div>
          <ul className="max-h-80 divide-y divide-stone-100 overflow-y-auto">
            {items.length === 0 && <li className="px-4 py-6 text-center text-sm text-stone-500">No tenés notificaciones</li>}
            {items.map((n) => (
              <li key={n.id}>
                <Link
                  href={n.conversation_id ? ROUTES.conversation(n.conversation_id) : ROUTES.notifications}
                  onClick={() => setOpen(false)}
                  className={`block px-4 py-3 text-sm hover:bg-stone-50 ${n.read_at ? "" : "bg-brand-50"}`}
                >
                  <p className="font-medium">{n.title}</p>
                  {n.body && <p className="truncate text-stone-600">{n.body}</p>}
                  <p className="mt-0.5 text-xs text-stone-400">{timeAgo(n.created_at)}</p>
                </Link>
              </li>
            ))}
          </ul>
          <Link href={ROUTES.notifications} onClick={() => setOpen(false)} className="block border-t border-stone-100 px-4 py-2.5 text-center text-sm font-medium text-brand-700 hover:bg-stone-50">
            Ver todas
          </Link>
        </div>
      )}
    </div>
  );
}
