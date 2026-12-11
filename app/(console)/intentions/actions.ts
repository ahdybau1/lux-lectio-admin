"use server";

import { revalidatePath } from "next/cache";
import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import type { Resultat } from "@/components/FormulaireFiche";

const UUID = /^[0-9a-f-]{36}$/i;

export async function modererIntention(donnees: FormData): Promise<void> {
  const moi = await requireDroit("intentions");
  const id = String(donnees.get("id") ?? "");
  const decision = String(donnees.get("decision") ?? "");
  const motif = String(donnees.get("motif") ?? "").trim().slice(0, 500);
  if (!UUID.test(id) || !["publiee", "refusee", "masquee", "en_attente"].includes(decision)) throw new Error("Demande invalide.");
  const s = await supabase();
  const { error } = await s
    .from("intentions")
    .update({
      statut: decision,
      moderee_par: moi.id,
      publiee_le: decision === "publiee" ? new Date().toISOString() : null,
      motif_refus: decision === "refusee" ? motif || null : null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  await s.from("journal_admin").insert({ admin: moi.id, action: `intention:${decision}`, cible: id, details: motif ? { motif } : {} });
  revalidatePath("/intentions");
  revalidatePath("/");
}

export async function enregistrerIntention(_: Resultat, d: FormData): Promise<Resultat> {
  const moi = await requireDroit("intentions");
  const id = String(d.get("_id") ?? "");
  const texte = String(d.get("texte") ?? "").trim();
  if (texte.length < 3 || texte.length > 1000) return { erreur: "Le texte doit faire entre 3 et 1 000 caractères." };
  const ligne = { texte, prenom_affiche: String(d.get("prenom_affiche") ?? "").trim() || null, anonyme: d.get("anonyme") === "on" };
  const s = await supabase();
  const { error } =
    id && UUID.test(id)
      ? await s.from("intentions").update(ligne).eq("id", id)
      : await s.from("intentions").insert({ ...ligne, statut: d.get("publier") === "on" ? "publiee" : "en_attente", publiee_le: d.get("publier") === "on" ? new Date().toISOString() : null, moderee_par: moi.id });
  if (error) return { erreur: error.message };
  await s.from("journal_admin").insert({ admin: moi.id, action: id ? "intention:modifier" : "intention:creer", cible: id || texte.slice(0, 60) });
  revalidatePath("/intentions");
  return { ok: id ? "Intention modifiée." : "Intention ajoutée." };
}

export async function supprimerIntention(id: string): Promise<Resultat> {
  const moi = await requireDroit("intentions");
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.from("intentions").delete().eq("id", id);
  if (error) return { erreur: error.message };
  await s.from("journal_admin").insert({ admin: moi.id, action: "intention:supprimer", cible: id });
  revalidatePath("/intentions");
  return { ok: "Intention supprimée." };
}
