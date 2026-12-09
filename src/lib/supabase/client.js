"use client";
import { useMemo, useRef } from "react";
import { createClient } from "@supabase/supabase-js";
import { useAuth } from "@clerk/nextjs";

// Cliente para el navegador (Realtime del chat y de las notificaciones).
export function useSupabaseClient() {
  const { getToken } = useAuth();
  const getTokenRef = useRef(getToken);
  getTokenRef.current = getToken;

  return useMemo(
    () =>
      createClient(
        process.env.NEXT_PUBLIC_SUPABASE_URL,
        process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
        {
          accessToken: async () => (await getTokenRef.current()) ?? null,
          auth: { persistSession: false },
        }
      ),
    []
  );
}
