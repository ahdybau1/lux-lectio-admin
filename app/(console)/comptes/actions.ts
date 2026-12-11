"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import type { Resultat } from "@/components/FormulaireFiche";

const UUID = /^[0-9a-f-]{36}$/i;
const ZONES = ["romain", "france", "afrique", "belgique", "canada", "luxembourg", "monaco", "suisse"];

export async function changerRole(id: string, oui: string): Promise<Resultat> {
  await requireAdmin();
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.rpc("definir_admin", { compte: id, oui: oui === "1" });
  if (error) return { erreur: error.message };
  revalidatePath("/comptes");
  return { ok: oui === "1" ? "Nommé administrateur." : "Rôle retiré." };
}

export async function supprimerCompte(id: string): Promise<Resultat> {
  await requireAdmin();
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.rpc("supprimer_compte", { compte: id });
  if (error) return { erreur: error.message };
  revalidatePath("/comptes");
  return { ok: "Compte supprimé." };
}

export async function modifierProfil(_: Resultat, d: FormData): Promise<Resultat> {
  const moi = await requireAdmin();
  const id = String(d.get("_id") ?? "");
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const zone = String(d.get("zone") ?? "romain");
  if (!ZONES.includes(zone)) return { erreur: "Zone inconnue." };
  const vide = (k: string) => String(d.get(k) ?? "").trim() || null;
  const s = await supabase();
  const { error } = await s
    .from("profils")
    .update({ nom: vide("nom"), zone, saint_patron: vide("saint_patron"), date_naissance: vide("date_naissance"), date_bapteme: vide("date_bapteme"), date_mariage: vide("date_mariage") })
    .eq("id", id);
  if (error) return { erreur: error.message };
  await s.from("journal_admin").insert({ admin: moi.id, action: "compte:profil", cible: id });
  revalidatePath("/comptes");
  return { ok: "Profil enregistré." };
}
