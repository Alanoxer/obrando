import "server-only";
import { createServerSupabase } from "@/lib/supabase/server";

const SUBJECT_TABLES = {
  professional: { table: "pro_profiles", columns: "id, slug, display_name", title: (r) => r.display_name },
  candidate: { table: "candidate_profiles", columns: "id, slug, display_name", title: (r) => r.display_name },
  job: { table: "job_offers", columns: "id, slug, title", title: (r) => r.title },
};

// Trae título de la publicación y nombre del otro participante para un lote de conversaciones
async function decorate(supabase, conversations, userId) {
  const profileIds = [...new Set(conversations.map((c) => (c.initiator_id === userId ? c.owner_id : c.initiator_id)))];
  const { data: profiles } = profileIds.length
    ? await supabase.from("profiles").select("id, username, first_name, last_name, image_url").in("id", profileIds)
    : { data: [] };
  const profileMap = Object.fromEntries((profiles ?? []).map((p) => [p.id, p]));

  const subjects = {};
  for (const type of Object.keys(SUBJECT_TABLES)) {
    const subjectIds = [...new Set(conversations.filter((c) => c.subject_type === type).map((c) => c.subject_id))];
    if (!subjectIds.length) continue;
    const def = SUBJECT_TABLES[type];
    const { data } = await supabase.from(def.table).select(def.columns).in("id", subjectIds);
    for (const row of data ?? []) subjects[`${type}:${row.id}`] = { slug: row.slug, title: def.title(row) };
  }

  return conversations.map((c) => {
    const otherId = c.initiator_id === userId ? c.owner_id : c.initiator_id;
    const p = profileMap[otherId];
    const name = p ? [p.first_name, p.last_name].filter(Boolean).join(" ") || p.username || "Usuario" : "Usuario";
    return {
      ...c,
      other: { id: otherId, name, image_url: p?.image_url ?? null },
      subject: subjects[`${c.subject_type}:${c.subject_id}`] ?? { title: "Publicación no disponible", slug: null },
    };
  });
}

export async function listConversations(userId) {
  const supabase = await createServerSupabase();
  const { data: convs } = await supabase
    .from("conversations")
    .select("*")
    .order("updated_at", { ascending: false })
    .limit(100);
  if (!convs?.length) return [];

  const ids = convs.map((c) => c.id);
  const [{ data: unread }, { data: lastMessages }] = await Promise.all([
    supabase.from("messages").select("conversation_id").in("conversation_id", ids).neq("sender_id", userId).is("read_at", null),
    supabase.from("messages").select("conversation_id, body, created_at").in("conversation_id", ids).order("created_at", { ascending: false }).limit(300),
  ]);

  const unreadCount = {};
  for (const m of unread ?? []) unreadCount[m.conversation_id] = (unreadCount[m.conversation_id] ?? 0) + 1;
  const last = {};
  for (const m of lastMessages ?? []) last[m.conversation_id] ??= m;

  const decorated = await decorate(supabase, convs, userId);
  return decorated.map((c) => ({ ...c, unread: unreadCount[c.id] ?? 0, last: last[c.id] ?? null }));
}

export async function getConversation(id, userId) {
  const supabase = await createServerSupabase();
  const { data: conv } = await supabase.from("conversations").select("*").eq("id", id).maybeSingle();
  if (!conv) return null;
  const [{ data: messages }, [decorated]] = await Promise.all([
    supabase.from("messages").select("id, sender_id, body, kind, created_at, read_at").eq("conversation_id", id).order("created_at").limit(500),
    decorate(supabase, [conv], userId),
  ]);
  return { ...decorated, messages: messages ?? [] };
}

export async function getUnreadCount(userId) {
  const supabase = await createServerSupabase();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("user_id", userId)
    .is("read_at", null);
  return count ?? 0;
}

export async function listNotifications(userId, limit = 50) {
  const supabase = await createServerSupabase();
  const { data } = await supabase
    .from("notifications")
    .select("*")
    .eq("user_id", userId)
    .order("created_at", { ascending: false })
    .limit(limit);
  return data ?? [];
}
