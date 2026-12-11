"use server";

import { revalidatePath } from "next/cache";
import { requireSupreme } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { MODULES } from "@/lib/modules";
import { motDePasseProvisoire } from "@/lib/mot-de-passe";
import type { Resultat } from "@/components/FormulaireFiche";

const UUID = /^[0-9a-f-]{36}$/i;
const droitsDe = (d: FormData) => d.getAll("droits").map(String).filter((x) => MODULES.some((m) => m.id === x));

export async function creerAdministrateur(_: Resultat, d: FormData): Promise<Resultat> {
  await requireSupreme();
  const email = String(d.get("email") ?? "").trim();
  const mdp = String(d.get("motdepasse") ?? "").trim() || motDePasseProvisoire();
  const s = await supabase();
  const { error } = await s.rpc("creer_compte", { email, mot_de_passe: mdp, nom: String(d.get("nom") ?? "").trim() || null, administrateur: true, droits: droitsDe(d) });
  if (error) return { erreur: error.message };
  revalidatePath("/administrateurs");
  return { ok: `Administrateur créé. Transmettez-lui : ${email} — mot de passe : ${mdp} (à changer dans « Mon compte »).` };
}

export async function nommerAdministrateur(_: Resultat, d: FormData): Promise<Resultat> {
  await requireSupreme();
  const email = String(d.get("email") ?? "").trim().toLowerCase();
  const s = await supabase();
  const { data, error: e1 } = await s.rpc("liste_comptes", { recherche: email, limite: 5, decalage: 0 });
  if (e1) return { erreur: e1.message };
  const compte = (data as { id: string; email: string }[] | null)?.find((c) => c.email.toLowerCase() === email);
  if (!compte) return { erreur: `Aucun compte avec l'e-mail ${email}.` };
  const { error } = await s.rpc("definir_admin", { compte: compte.id, oui: true });
  if (error) return { erreur: error.message };
  const { error: e2 } = await s.rpc("definir_permissions", { compte: compte.id, droits: droitsDe(d) });
  if (e2) return { erreur: e2.message };
  revalidatePath("/administrateurs");
  return { ok: `${email} est maintenant administrateur.` };
}

export async function enregistrerDroits(_: Resultat, d: FormData): Promise<Resultat> {
  await requireSupreme();
  const id = String(d.get("_id") ?? "");
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.rpc("definir_permissions", { compte: id, droits: droitsDe(d) });
  if (error) return { erreur: error.message };
  revalidatePath("/administrateurs");
  return { ok: "Droits enregistrés." };
}

export async function retirerAdministrateur(id: string): Promise<Resultat> {
  await requireSupreme();
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.rpc("definir_admin", { compte: id, oui: false });
  if (error) return { erreur: error.message };
  revalidatePath("/administrateurs");
  return { ok: "Ce compte n'est plus administrateur." };
}

export async function reinitialiserMotDePasse(id: string): Promise<Resultat> {
  await requireSupreme();
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const mdp = motDePasseProvisoire();
  const s = await supabase();
  const { error } = await s.rpc("reinitialiser_mot_de_passe", { compte: id, nouveau: mdp });
  if (error) return { erreur: error.message };
  return { ok: `Nouveau mot de passe provisoire : ${mdp}` };
}

export async function supprimerAdministrateur(id: string): Promise<Resultat> {
  await requireSupreme();
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.rpc("supprimer_compte", { compte: id });
  if (error) return { erreur: error.message };
  revalidatePath("/administrateurs");
  return { ok: "Compte supprimé." };
}
