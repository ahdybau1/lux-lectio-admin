"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireDroit } from "@/lib/auth";
import { admin, compte } from "@/lib/api";
import type { Resultat } from "@/components/FormulaireFiche";

const LIVRE = /^\w{1,5}$/;
const CHAP = /^\w{1,4}$/;

export async function enregistrerChapitre(_: Resultat, d: FormData): Promise<Resultat> {
  await requireDroit("bible");
  const livre = String(d.get("_livre") ?? "");
  const chapitre = String(d.get("_chapitre") ?? "");
  if (!LIVRE.test(livre) || !CHAP.test(chapitre)) return { erreur: "Chapitre invalide." };
  try {
    const r = await admin<{ versets: number }>(`/bible/${livre}/${chapitre}`, { method: "PUT", body: JSON.stringify({ texte: String(d.get("texte") ?? "") }) });
    revalidatePath("/bible", "layout");
    return { ok: `Enregistré (${compte(r.versets, "verset")}) : l'API sert désormais ce texte.` };
  } catch (e) {
    return { erreur: (e as Error).message };
  }
}

export async function retablirChapitre(livre: string, chapitre: string): Promise<Resultat | void> {
  await requireDroit("bible");
  if (!LIVRE.test(livre) || !CHAP.test(chapitre)) return { erreur: "Chapitre invalide." };
  try {
    await admin(`/bible/${livre}/${chapitre}`, { method: "DELETE" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath("/bible", "layout");
  redirect(`/bible/${livre}/${chapitre}?retabli=${Date.now()}`);
}
