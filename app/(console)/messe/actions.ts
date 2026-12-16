"use server";

import { revalidatePath } from "next/cache";
import { requireDroit } from "@/lib/auth";
import { admin } from "@/lib/api";

const DATE = /^\d{4}-\d{2}-\d{2}$/;

export interface Annexes {
  commentaire: { titre?: string; texte: string; auteur?: string } | null;
  priereUniverselle: { introduction?: string; refrain?: string; intentions: string[]; conclusion?: string } | null;
  publie: boolean;
}

export async function enregistrerAnnexes(date: string, a: Annexes): Promise<{ ok?: string; erreur?: string }> {
  await requireDroit("messe");
  if (!DATE.test(date)) return { erreur: "Date invalide." };
  try {
    await admin(`/annexes/${date}`, { method: "PUT", body: JSON.stringify(a) });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath("/messe");
  return { ok: a.publie ? "Publié : l'application affiche ces textes pour ce jour." : "Brouillon enregistré : rien n'est encore visible dans l'application." };
}

export async function effacerAnnexes(date: string): Promise<{ ok?: string; erreur?: string }> {
  await requireDroit("messe");
  if (!DATE.test(date)) return { erreur: "Date invalide." };
  try {
    await admin(`/annexes/${date}`, { method: "DELETE" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath("/messe");
  return { ok: "Textes effacés pour ce jour." };
}
