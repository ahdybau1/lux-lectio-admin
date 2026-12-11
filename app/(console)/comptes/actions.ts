"use server";

import { revalidatePath } from "next/cache";
import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import type { Resultat } from "@/components/FormulaireFiche";
import { motDePasseProvisoire } from "@/lib/mot-de-passe";

const UUID = /^[0-9a-f-]{36}$/i;
const ZONES = ["romain", "france", "afrique", "belgique", "canada", "luxembourg", "monaco", "suisse"];

export async function creerCompte(_: Resultat, d: FormData): Promise<Resultat> {
  await requireDroit("comptes");
  const email = String(d.get("email") ?? "").trim();
  const mdp = String(d.get("motdepasse") ?? "").trim() || motDePasseProvisoire();
  const s = await supabase();
  const { error } = await s.rpc("creer_compte", { email, mot_de_passe: mdp, nom: String(d.get("nom") ?? "").trim() || null, administrateur: false, droits: [] });
  if (error) return { erreur: error.message };
  revalidatePath("/comptes");
  return { ok: `Compte créé : ${email} — mot de passe : ${mdp}` };
}

export async function reinitialiserCompte(id: string): Promise<Resultat> {
  await requireDroit("comptes");
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const mdp = motDePasseProvisoire();
  const s = await supabase();
  const { error } = await s.rpc("reinitialiser_mot_de_passe", { compte: id, nouveau: mdp });
  if (error) return { erreur: error.message };
  return { ok: `Nouveau mot de passe provisoire : ${mdp}` };
}

export async function supprimerCompte(id: string): Promise<Resultat> {
  await requireDroit("comptes");
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.rpc("supprimer_compte", { compte: id });
  if (error) return { erreur: error.message };
  revalidatePath("/comptes");
  return { ok: "Compte supprimé." };
}

export async function modifierProfil(_: Resultat, d: FormData): Promise<Resultat> {
  const moi = await requireDroit("comptes");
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
