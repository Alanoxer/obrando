"use client";
import { useActionState } from "react";
import { useUser } from "@clerk/nextjs";
import { Flag } from "lucide-react";
import { reportSubject } from "@/app/actions";
import { REPORT_REASONS } from "@/config/site";
import { SubmitButton, FormMessage } from "@/components/forms/FormParts";

export default function ReportButton({ subjectType, subjectId }) {
  const { isSignedIn } = useUser();
  const [state, action] = useActionState(reportSubject, null);
  if (!isSignedIn) return null;
  return (
    <details className="text-sm">
      <summary className="inline-flex cursor-pointer items-center gap-1 text-stone-500 hover:text-stone-800"><Flag size={14} /> Denunciar</summary>
      <form action={action} className="mt-2 space-y-2 rounded-lg border border-stone-200 bg-white p-3">
        <input type="hidden" name="subject_type" value={subjectType} />
        <input type="hidden" name="subject_id" value={subjectId} />
        <select name="reason" className="input" defaultValue="" required>
          <option value="" disabled>Motivo</option>
          {Object.entries(REPORT_REASONS).map(([k, v]) => <option key={k} value={k}>{v}</option>)}
        </select>
        <textarea name="details" rows={2} maxLength={1000} placeholder="Detalles (opcional)" className="input" />
        <SubmitButton className="btn-dark">Enviar denuncia</SubmitButton>
        <FormMessage state={state} />
      </form>
    </details>
  );
}
