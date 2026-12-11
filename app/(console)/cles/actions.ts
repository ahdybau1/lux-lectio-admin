"use server";

import { revalidatePath } from "next/cache";
import { requireDroit } from "@/lib/auth";
import { admin } from "@/lib/api";
import type { Resultat } from "@/components/FormulaireFiche";

export async function creerCle(_: Resultat, d: FormData): Promise<Resultat> {
  await requireDroit("cles");
  const nom = String(d.get("nom") ?? "").trim();
  if (!nom) return { erreur: "Nom de l'application obligatoire." };
  try {
    const r = await admin<{ cle: string }>("/cles", { method: "POST", body: JSON.stringify({ nom }) });
    revalidatePath("/cles");
    return { ok: `Clé créée — copiez-la maintenant, elle ne sera plus affichée : ${r.cle}` };
  } catch (e) {
    return { erreur: (e as Error).message };
  }
}

export async function revoquerCle(id: string): Promise<Resultat> {
  await requireDroit("cles");
  if (!/^[0-9a-f]{12}$/.test(id)) return { erreur: "Identifiant invalide." };
  try {
    await admin(`/cles/${id}`, { method: "DELETE" });
  } catch (e) {
    return { erreur: (e as Error).message };
  }
  revalidatePath("/cles");
  return { ok: "Clé révoquée." };
}
