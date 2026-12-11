"use server";

import { requireSupreme } from "@/lib/auth";
import { admin } from "@/lib/api";
import type { Resultat } from "@/components/FormulaireFiche";

export async function lancerMiseAJour(): Promise<Resultat> {
  await requireSupreme();
  try {
    const r = await admin<{ message: string }>("/serveur/mise-a-jour", { method: "POST" });
    return { ok: r.message };
  } catch (e) {
    return { erreur: (e as Error).message };
  }
}

export async function redemarrerApi(): Promise<Resultat> {
  await requireSupreme();
  try {
    await admin("/serveur/redemarrer", { method: "POST" });
    return { ok: "L'API redémarre (quelques secondes)." };
  } catch (e) {
    return { erreur: (e as Error).message };
  }
}
