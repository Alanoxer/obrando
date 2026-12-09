"use client";
import { useEffect, useRef, useState } from "react";
import { Send } from "lucide-react";
import { useSupabaseClient } from "@/lib/supabase/client";

const timeFmt = new Intl.DateTimeFormat("es-AR", { hour: "2-digit", minute: "2-digit", day: "2-digit", month: "short" });

// Chat en vivo con Supabase Realtime. Los permisos los define RLS en `messages`.
export default function ChatWindow({ conversationId, userId, initialMessages }) {
  const supabase = useSupabaseClient();
  const [messages, setMessages] = useState(initialMessages);
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const bottomRef = useRef(null);

  const add = (msg) => setMessages((prev) => (prev.some((m) => m.id === msg.id) ? prev : [...prev, msg]));
  const markRead = () => supabase.rpc("mark_conversation_read", { p_conversation_id: conversationId });

  useEffect(() => {
    markRead();
    const channel = supabase
      .channel(`chat:${conversationId}`)
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages", filter: `conversation_id=eq.${conversationId}` },
        (payload) => {
          add(payload.new);
          if (payload.new.sender_id !== userId) markRead();
        }
      )
      .subscribe();
    return () => { supabase.removeChannel(channel); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [conversationId]);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: "smooth" }); }, [messages.length]);

  async function send(e) {
    e.preventDefault();
    const body = text.trim();
    if (!body || sending) return;
    setSending(true);
    setError("");
    const { data, error } = await supabase
      .from("messages")
      .insert({ conversation_id: conversationId, sender_id: userId, body })
      .select("id, sender_id, body, kind, created_at, read_at")
      .single();
    setSending(false);
    if (error) return setError("No se pudo enviar el mensaje. Probá de nuevo.");
    add(data);
    setText("");
  }

  return (
    <div className="card flex h-[70vh] flex-col overflow-hidden">
      <div className="flex-1 space-y-2 overflow-y-auto bg-stone-50 p-4">
        {messages.length === 0 && <p className="py-10 text-center text-sm text-stone-500">Escribí el primer mensaje. Contá qué necesitás y en qué zona.</p>}
        {messages.map((m) => {
          const mine = m.sender_id === userId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div className={`max-w-[80%] rounded-2xl px-3.5 py-2 text-sm ${mine ? "bg-brand-500 text-stone-900" : "border border-stone-200 bg-white"}`}>
                <p className="whitespace-pre-wrap break-words">{m.body}</p>
                <p className={`mt-1 text-[11px] ${mine ? "text-stone-800/70" : "text-stone-400"}`}>{timeFmt.format(new Date(m.created_at))}</p>
              </div>
            </div>
          );
        })}
        <div ref={bottomRef} />
      </div>
      <form onSubmit={send} className="border-t border-stone-200 bg-white p-3">
        {error && <p className="mb-2 text-xs text-red-600">{error}</p>}
        <div className="flex items-end gap-2">
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) send(e); }}
            rows={1}
            maxLength={4000}
            placeholder="Escribí un mensaje…"
            className="input max-h-32 resize-none"
          />
          <button type="submit" disabled={sending || !text.trim()} className="btn-primary h-[42px] px-3" aria-label="Enviar"><Send size={18} /></button>
        </div>
      </form>
    </div>
  );
}
