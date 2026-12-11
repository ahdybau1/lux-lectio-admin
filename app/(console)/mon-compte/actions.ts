"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import type { Resultat } from "@/components/FormulaireFiche";

export async function changerNom(_: Resultat, d: FormData): Promise<Resultat> {
  const moi = await requireAdmin();
  const nom = String(d.get("nom") ?? "").trim().slice(0, 120);
  const s = await supabase();
  const { error } = await s.auth.updateUser({ data: { nom } });
  if (error) return { erreur: error.message };
  await s.from("profils").update({ nom }).eq("id", moi.id);
  revalidatePath("/", "layout");
  return { ok: "Nom enregistré." };
}

export async function changerMotDePasse(_: Resultat, d: FormData): Promise<Resultat> {
  await requireAdmin();
  const actuel = String(d.get("actuel") ?? "");
  const nouveau = String(d.get("nouveau") ?? "");
  if (nouveau !== String(d.get("confirmation") ?? "")) return { erreur: "Les deux nouveaux mots de passe ne sont pas identiques." };
  const s = await supabase();
  const { error } = await s.rpc("changer_mon_mot_de_passe", { actuel, nouveau });
  if (error) return { erreur: error.message };
  return { ok: "Mot de passe changé. Utilisez-le à la prochaine connexion." };
}

export async function changerEmail(_: Resultat, d: FormData): Promise<Resultat> {
  await requireAdmin();
  const s = await supabase();
  const { error } = await s.rpc("changer_mon_email", { actuel: String(d.get("actuel") ?? ""), nouvel_email: String(d.get("email") ?? "") });
  if (error) return { erreur: error.message };
  // La session en cours porte l'ancien e-mail : on la renouvelle.
  await s.auth.refreshSession();
  revalidatePath("/", "layout");
  return { ok: "E-mail changé. Utilisez-le à la prochaine connexion." };
}
