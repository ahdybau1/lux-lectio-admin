/**
 * Client Supabase côté serveur, avec la session de l'administrateur connecté (cookies).
 * Les règles d'accès (RLS) de la base décident de ce qu'il peut lire et modifier.
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */
import "server-only";
import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

export function configSupabase() {
  const url = process.env.SUPABASE_URL;
  const cle = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !cle) throw new Error("SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY doivent être définis dans .env.local.");
  return { url, cle };
}

export async function supabase() {
  const { url, cle } = configSupabase();
  const magasin = await cookies();
  return createServerClient(url, cle, {
    cookies: {
      getAll: () => magasin.getAll(),
      setAll: (liste) => {
        try {
          for (const { name, value, options } of liste) magasin.set(name, value, options);
        } catch {
          // Appelé depuis un composant serveur : le proxy rafraîchit la session.
        }
      },
    },
  });
}
