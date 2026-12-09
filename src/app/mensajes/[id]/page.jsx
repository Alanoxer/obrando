import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@clerk/nextjs/server";
import { ArrowLeft } from "lucide-react";
import { getConversation } from "@/lib/queries/chat";
import ChatWindow from "@/components/chat/ChatWindow";
import { Avatar } from "@/components/listings/Cards";
import { ROUTES } from "@/config/site";

export const metadata = { title: "Conversación", robots: { index: false } };

const SUBJECT_PATH = { professional: ROUTES.professional, candidate: ROUTES.candidate, job: ROUTES.job };

export default async function ConversationPage({ params }) {
  const { id } = await params;
  const { userId } = await auth();
  const conv = await getConversation(id, userId);
  if (!conv) notFound(); // RLS: si no sos participante, no existe para vos

  return (
    <div className="container-page max-w-3xl py-6">
      <Link href={ROUTES.messages} className="mb-3 inline-flex items-center gap-1 text-sm text-stone-600 hover:underline"><ArrowLeft size={15} /> Mensajes</Link>
      <div className="card mb-3 flex items-center gap-3 p-3">
        <Avatar url={conv.other.image_url} name={conv.other.name} size={44} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{conv.other.name}</p>
          {conv.subject.slug ? (
            <Link href={SUBJECT_PATH[conv.subject_type](conv.subject.slug)} className="block truncate text-sm text-brand-700 hover:underline">{conv.subject.title}</Link>
          ) : (
            <p className="truncate text-sm text-stone-500">{conv.subject.title}</p>
          )}
        </div>
      </div>
      <ChatWindow conversationId={conv.id} userId={userId} initialMessages={conv.messages} />
    </div>
  );
}
