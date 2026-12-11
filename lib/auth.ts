/**
 * Connexion à la console : compte Supabase inscrit dans la table « administrateurs ».
 * L'administrateur suprême a accès à tout ; les autres administrateurs, aux modules qu'il leur accorde.
 * Chaque page et chaque action vérifient le droit ; la base le vérifie aussi (règles par module).
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */
import "server-only";
import { redirect } from "next/navigation";
import { supabase } from "./supabase";
import type { Module } from "./modules";

export interface Admin {
  id: string;
  email: string;
  nom: string;
  supreme: boolean;
  permissions: string[];
}

/** Administrateur connecté, ou null. */
export async function adminConnecte(): Promise<Admin | null> {
  const s = await supabase();
  const { data } = await s.auth.getUser();
  if (!data.user) return null;
  const { data: droits } = await s.rpc("mes_droits");
  const d = droits as { admin: boolean; supreme: boolean; permissions: string[] } | null;
  if (!d?.admin) return null;
  const nom = (data.user.user_metadata?.nom as string | undefined) || process.env.ADMIN_NOM || data.user.email || "Administrateur";
  return { id: data.user.id, email: data.user.email ?? "", nom, supreme: d.supreme, permissions: d.permissions ?? [] };
}

export const peut = (a: Admin, module: Module) => a.supreme || a.permissions.includes(module);

export async function requireAdmin(): Promise<Admin> {
  const a = await adminConnecte();
  if (!a) redirect("/connexion");
  return a;
}

/** Page ou action réservée à un module : sinon, page « accès refusé ». */
export async function requireDroit(module: Module): Promise<Admin> {
  const a = await requireAdmin();
  if (!peut(a, module)) redirect(`/interdit?module=${module}`);
  return a;
}

export async function requireSupreme(): Promise<Admin> {
  const a = await requireAdmin();
  if (!a.supreme) redirect("/interdit?module=administrateurs");
  return a;
}

export async function isAdmin(): Promise<boolean> {
  return (await adminConnecte().catch(() => null)) !== null;
}
