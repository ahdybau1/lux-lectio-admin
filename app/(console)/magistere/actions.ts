"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireDroit } from "@/lib/auth";
import { admin } from "@/lib/api";
import type { Resultat } from "@/components/FormulaireFiche";

const ID = /^[\w-]{1,120}$/;
const CHAMPS = ["titre", "genre", "date", "langue", "texte", "source", "droits"];

export async function enregistrerDocument(_: Resultat, d: FormData): Promise<Resultat> {
  await requireDroit("magistere");
  const col = String(d.get("_collection") ?? "");
  const id = String(d.get("_id") ?? "");
  if (!ID.test(col) || (id && !ID.test(id))) return { erreur: "Identifiant invalide." };
  const donnees: Record<string, string> = {};
  for (const k of CHAMPS) {
    const v = String(d.get(k) ?? "").trim();
    if (v) donnees[k] = v;
  }
  let nouvel: string | null = null;
  try {
    if (id) await admin(`/documents/${col}/${id}`, { method: "PUT", body: JSON.stringify({ donnees }) });
    else nouvel = (await admin<{ id: string }>(`/documents/${col}`, { method: "POST", body: JSON.stringify({ donnees }) })).id;
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath(`/magistere/${col}`, "layout");
  if (nouvel) redirect(`/magistere/${col}/${nouvel}?cree=1`);
  return { ok: "Enregistré : l'API sert désormais cette version." };
}

export async function masquerDocument(col: string, id: string): Promise<Resultat> {
  await requireDroit("magistere");
  if (!ID.test(col) || !ID.test(id)) return { erreur: "Identifiant invalide." };
  try {
    await admin(`/documents/${col}/${id}`, { method: "DELETE" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath(`/magistere/${col}`, "layout");
  return { ok: "Document retiré de l'API." };
}

export async function retablirDocument(col: string, id: string): Promise<Resultat> {
  await requireDroit("magistere");
  if (!ID.test(col) || !ID.test(id)) return { erreur: "Identifiant invalide." };
  try {
    await admin(`/documents/${col}/${id}/retablir`, { method: "POST" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath(`/magistere/${col}`, "layout");
  return { ok: "Version collectée rétablie." };
}
