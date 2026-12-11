"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { admin } from "@/lib/api";

const SUR = /^[\w-]{1,160}$/;

export async function garderVersion(donnees: FormData): Promise<void> {
  await requireAdmin();
  const [zone, ressource, cle, empreinte] = ["zone", "ressource", "cle", "empreinte"].map((k) => String(donnees.get(k) ?? ""));
  if (![zone, ressource, cle, empreinte].every((x) => SUR.test(x))) throw new Error("Identifiant invalide.");
  await admin(`/conflits/${zone}/${ressource}/${cle}`, { method: "POST", body: JSON.stringify({ empreinte }) });
  revalidatePath("/", "layout");
}
