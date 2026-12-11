/**
 * Connexion à la console : compte Supabase (e-mail et mot de passe) inscrit dans la table
 * « administrateurs ». Tout autre compte est refusé.
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */
import "server-only";
import { redirect } from "next/navigation";
import { supabase } from "./supabase";

export interface Admin {
  id: string;
  email: string;
  nom: string;
}

/** Administrateur connecté, ou null. */
export async function adminConnecte(): Promise<Admin | null> {
  const s = await supabase();
  const { data } = await s.auth.getUser();
  if (!data.user) return null;
  const { data: ok } = await s.rpc("suis_je_admin");
  if (ok !== true) return null;
  const nom = (data.user.user_metadata?.nom as string | undefined) || process.env.ADMIN_NOM || data.user.email || "Administrateur";
  return { id: data.user.id, email: data.user.email ?? "", nom };
}

export async function requireAdmin(): Promise<Admin> {
  const a = await adminConnecte();
  if (!a) redirect("/connexion");
  return a;
}

export async function isAdmin(): Promise<boolean> {
  return (await adminConnecte()) !== null;
}
