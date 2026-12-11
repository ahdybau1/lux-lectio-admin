"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireDroit } from "@/lib/auth";
import { moduleContenu } from "@/lib/modules";
import { admin } from "@/lib/api";
import { TYPES } from "@/lib/types-contenus";
import type { Resultat } from "@/components/FormulaireFiche";

const ID = /^[\w-]{1,120}$/;

const normaliser = (t: string) => t.replace(/\r\n/g, "\n").replace(/[ \t]+/g, " ").trim();

function lireFormulaire(type: string, donnees: FormData): Record<string, unknown> {
  const d: Record<string, unknown> = {};
  for (const c of TYPES[type]!.champs) {
    if (c.type === "case") d[c.nom] = donnees.get(c.nom) === "on";
    else d[c.nom] = String(donnees.get(c.nom) ?? "").trim();
  }
  return d;
}

export async function enregistrerContenu(_: Resultat, donnees: FormData): Promise<Resultat> {
  const type = String(donnees.get("_type"));
  await requireDroit(moduleContenu(type));
  const id = String(donnees.get("_id") ?? "");
  if (!TYPES[type]) return { erreur: "Type inconnu." };
  const d = lireFormulaire(type, donnees);
  // Biographie pré-remplie et non modifiée : on ne la remplace pas (la version collectée reste servie, avec sa source).
  const initiale = donnees.get("_bioInitiale");
  if (typeof initiale === "string" && "biographieTexte" in d && normaliser(String(d.biographieTexte)) === normaliser(initiale)) d.biographieTexte = "";
  const corps = JSON.stringify({ donnees: d });
  let nouvelId: string | null = null;
  try {
    if (id) {
      if (!ID.test(id)) return { erreur: "Identifiant invalide." };
      await admin(`/contenus/${type}/${id}`, { method: "PUT", body: corps });
    } else {
      nouvelId = (await admin<{ id: string }>(`/contenus/${type}`, { method: "POST", body: corps })).id;
    }
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath(`/contenus/${type}`, "layout");
  if (nouvelId) redirect(`/contenus/${type}/${nouvelId}?cree=1`);
  return { ok: "Enregistré : l'API sert désormais cette version." };
}

export async function supprimerContenu(type: string, id: string): Promise<Resultat> {
  await requireDroit(moduleContenu(type));
  if (!TYPES[type] || !ID.test(id)) return { erreur: "Demande invalide." };
  try {
    await admin(`/contenus/${type}/${id}`, { method: "DELETE" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath(`/contenus/${type}`, "layout");
  return { ok: "Supprimé de l'API (rétablissable)." };
}

export async function retablirContenu(type: string, id: string): Promise<Resultat> {
  await requireDroit(moduleContenu(type));
  if (!TYPES[type] || !ID.test(id)) return { erreur: "Demande invalide." };
  try {
    await admin(`/contenus/${type}/${id}/retablir`, { method: "POST" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath(`/contenus/${type}`, "layout");
  return { ok: "Version collectée rétablie." };
}
