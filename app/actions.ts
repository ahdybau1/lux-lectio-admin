"use server";

import { redirect } from "next/navigation";
import { supabase } from "@/lib/supabase";

export interface Etat {
  ok?: string;
  erreur?: string;
}

export async function connexion(_: Etat, donnees: FormData): Promise<Etat> {
  const email = String(donnees.get("email") ?? "").trim();
  const motdepasse = String(donnees.get("motdepasse") ?? "");
  if (!email || !motdepasse) return { erreur: "E-mail et mot de passe obligatoires." };
  let s;
  try {
    s = await supabase();
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  const { error } = await s.auth.signInWithPassword({ email, password: motdepasse });
  if (error && /fetch failed|network|ENOTFOUND|ETIMEDOUT/i.test(error.message)) return { erreur: "La base de données Supabase ne répond pas. Vérifiez la connexion Internet." };
  if (error) {
    await new Promise((r) => setTimeout(r, 700)); // ralentit les essais en série
    return { erreur: "E-mail ou mot de passe incorrect." };
  }
  const { data: droits } = await s.rpc("mes_droits");
  if (!(droits as { admin?: boolean } | null)?.admin) {
    await s.auth.signOut();
    return { erreur: "Ce compte n'est pas administrateur de Lux Lectio." };
  }
  redirect("/");
}

export async function deconnexion(): Promise<void> {
  const s = await supabase();
  await s.auth.signOut();
  redirect("/connexion");
}
