"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { supabase } from "@/lib/supabase";

const UUID = /^[0-9a-f-]{36}$/i;

export async function modererIntention(donnees: FormData): Promise<void> {
  const moi = await requireAdmin();
  const id = String(donnees.get("id") ?? "");
  const decision = String(donnees.get("decision") ?? "");
  const motif = String(donnees.get("motif") ?? "").trim().slice(0, 500);
  if (!UUID.test(id) || !["publiee", "refusee", "masquee", "en_attente"].includes(decision)) throw new Error("Demande invalide.");
  const s = await supabase();
  const { error } = await s
    .from("intentions")
    .update({
      statut: decision,
      moderee_par: moi.id,
      publiee_le: decision === "publiee" ? new Date().toISOString() : null,
      motif_refus: decision === "refusee" ? motif || null : null,
    })
    .eq("id", id);
  if (error) throw new Error(error.message);
  await s.from("journal_admin").insert({ admin: moi.id, action: `intention:${decision}`, cible: id, details: motif ? { motif } : {} });
  revalidatePath("/intentions");
  revalidatePath("/");
}
