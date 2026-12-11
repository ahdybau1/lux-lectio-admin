"use server";

import { revalidatePath } from "next/cache";
import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import type { Resultat } from "@/components/FormulaireFiche";

const UUID = /^[0-9a-f-]{36}$/i;

/** Soutien reçu hors application (espèces, virement) : enregistré à la main. */
export async function enregistrerSoutien(_: Resultat, d: FormData): Promise<Resultat> {
  const moi = await requireDroit("soutiens");
  const email = String(d.get("email") ?? "").trim().toLowerCase();
  const formule = String(d.get("formule") ?? "");
  const devise = String(d.get("devise") ?? "");
  const montant = Math.round(Number(d.get("montant")) * (devise === "XAF" ? 1 : 100));
  if (!["mensuel", "annuel", "libre"].includes(formule)) return { erreur: "Formule inconnue." };
  if (!["XAF", "EUR", "USD"].includes(devise)) return { erreur: "Devise inconnue." };
  if (!Number.isFinite(montant) || montant <= 0) return { erreur: "Montant invalide." };
  const s = await supabase();
  const { data: comptes, error: e1 } = await s.rpc("liste_comptes", { recherche: email, limite: 5, decalage: 0 });
  if (e1) return { erreur: e1.message };
  const compte = (comptes as { id: string; email: string }[] | null)?.find((c) => c.email.toLowerCase() === email);
  if (!compte) return { erreur: `Aucun compte avec l'e-mail ${email}.` };
  const debut = new Date();
  const fin = formule === "mensuel" ? new Date(debut.getTime() + 31 * 86400000) : formule === "annuel" ? new Date(debut.getTime() + 366 * 86400000) : null;
  const { data: soutien, error } = await s
    .from("soutiens")
    .insert({ user_id: compte.id, formule, montant, devise, statut: "actif", fournisseur: String(d.get("moyen") ?? "manuel") || "manuel", debut: debut.toISOString(), fin: fin?.toISOString() ?? null })
    .select("id")
    .single();
  if (error) return { erreur: error.message };
  await s.from("paiements").insert({ soutien_id: soutien.id, user_id: compte.id, montant, devise, statut: "recu", fournisseur: String(d.get("moyen") ?? "manuel") || "manuel", reference: `manuel-${soutien.id}` });
  await s.from("journal_admin").insert({ admin: moi.id, action: "soutien:enregistrer", cible: email, details: { formule, montant, devise } });
  revalidatePath("/abonnes");
  return { ok: `Soutien enregistré pour ${email}.` };
}

export async function changerStatutSoutien(id: string, statut: string): Promise<Resultat> {
  const moi = await requireDroit("soutiens");
  if (!UUID.test(id) || !["actif", "expire", "annule"].includes(statut)) return { erreur: "Demande invalide." };
  const s = await supabase();
  const { error } = await s.from("soutiens").update({ statut }).eq("id", id);
  if (error) return { erreur: error.message };
  await s.from("journal_admin").insert({ admin: moi.id, action: `soutien:${statut}`, cible: id });
  revalidatePath("/abonnes");
  return { ok: "Statut modifié." };
}

export async function supprimerSoutien(id: string): Promise<Resultat> {
  const moi = await requireDroit("soutiens");
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.from("soutiens").delete().eq("id", id);
  if (error) return { erreur: error.message };
  await s.from("journal_admin").insert({ admin: moi.id, action: "soutien:supprimer", cible: id });
  revalidatePath("/abonnes");
  return { ok: "Soutien supprimé." };
}
