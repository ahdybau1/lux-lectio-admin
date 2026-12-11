"use server";

import { revalidatePath } from "next/cache";
import { requireDroit } from "@/lib/auth";
import { admin } from "@/lib/api";

const SUR = /^[\w-]{1,160}$/;

export interface Resultat {
  ok?: string;
  erreur?: string;
}

export async function enregistrerTexte(zone: string, ressource: string, cle: string, contenu: unknown, statut: "brouillon" | "valide", note?: string): Promise<Resultat> {
  await requireDroit("textes");
  if (![zone, ressource, cle].every((x) => SUR.test(x))) return { erreur: "Identifiant invalide." };
  try {
    await admin(`/textes/${zone}/${ressource}/${cle}`, { method: "PUT", body: JSON.stringify({ contenu, statut, note }) });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath("/", "layout");
  return { ok: statut === "valide" ? "Texte validé : l'API sert désormais cette version." : "Brouillon enregistré (l'API sert toujours le texte AELF)." };
}

export async function annulerCorrection(zone: string, ressource: string, cle: string): Promise<Resultat> {
  await requireDroit("textes");
  if (![zone, ressource, cle].every((x) => SUR.test(x))) return { erreur: "Identifiant invalide." };
  try {
    await admin(`/textes/${zone}/${ressource}/${cle}`, { method: "DELETE" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath("/", "layout");
  return { ok: "Correction annulée : l'API sert de nouveau le texte AELF." };
}

export async function masquerTexte(zone: string, ressource: string, cle: string): Promise<Resultat> {
  await requireDroit("textes");
  if (![zone, ressource, cle].every((x) => SUR.test(x))) return { erreur: "Identifiant invalide." };
  try {
    await admin(`/textes/${zone}/${ressource}/${cle}/masquer`, { method: "POST" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath("/", "layout");
  return { ok: "Texte masqué : l'API ne le sert plus." };
}
