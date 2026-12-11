"use server";

import { revalidatePath } from "next/cache";
import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import type { Resultat } from "@/components/FormulaireFiche";

const UUID = /^[0-9a-f-]{36}$/i;
const date = (v: FormDataEntryValue | null) => (v && String(v) ? new Date(String(v)).toISOString() : null);

export async function enregistrerAnnonce(_: Resultat, d: FormData): Promise<Resultat> {
  const moi = await requireDroit("annonces");
  const id = String(d.get("_id") ?? "");
  const ligne = {
    titre: String(d.get("titre") ?? "").trim(),
    texte: String(d.get("texte") ?? "").trim(),
    lien: String(d.get("lien") ?? "").trim() || null,
    zone: String(d.get("zone") ?? "") || null,
    debut: date(d.get("debut")) ?? new Date().toISOString(),
    fin: date(d.get("fin")),
    active: d.get("active") === "on",
  };
  if (ligne.titre.length < 2) return { erreur: "Titre obligatoire." };
  if (ligne.lien && !/^https:\/\//.test(ligne.lien)) return { erreur: "Le lien doit commencer par https://" };
  const s = await supabase();
  const { error } = id && UUID.test(id) ? await s.from("annonces").update(ligne).eq("id", id) : await s.from("annonces").insert({ ...ligne, cree_par: moi.id });
  if (error) return { erreur: error.message };
  await s.from("journal_admin").insert({ admin: moi.id, action: id ? "annonce:modifier" : "annonce:creer", cible: ligne.titre });
  revalidatePath("/annonces");
  return { ok: id ? "Annonce modifiée." : "Annonce créée." };
}

export async function supprimerAnnonce(id: string): Promise<Resultat> {
  const moi = await requireDroit("annonces");
  if (!UUID.test(id)) return { erreur: "Identifiant invalide." };
  const s = await supabase();
  const { error } = await s.from("annonces").delete().eq("id", id);
  if (error) return { erreur: error.message };
  await s.from("journal_admin").insert({ admin: moi.id, action: "annonce:supprimer", cible: id });
  revalidatePath("/annonces");
  return { ok: "Annonce supprimée." };
}
