"use server";

import { randomUUID } from "node:crypto";
import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { MODULES, type Module } from "@/lib/modules";

const MAX = 5 * 1024 * 1024;

/** Reconnaît le format par les premiers octets (on ne se fie pas au nom ni au type annoncé). */
function format(o: Uint8Array): { ext: string; mime: string } | null {
  if (o[0] === 0xff && o[1] === 0xd8 && o[2] === 0xff) return { ext: "jpg", mime: "image/jpeg" };
  if (o[0] === 0x89 && o[1] === 0x50 && o[2] === 0x4e && o[3] === 0x47) return { ext: "png", mime: "image/png" };
  if (String.fromCharCode(...o.slice(0, 4)) === "RIFF" && String.fromCharCode(...o.slice(8, 12)) === "WEBP") return { ext: "webp", mime: "image/webp" };
  return null;
}

export async function envoyerImage(dossier: string, donnees: FormData): Promise<{ url?: string; erreur?: string }> {
  if (!MODULES.some((m) => m.id === dossier)) return { erreur: "Dossier inconnu." };
  await requireDroit(dossier as Module);
  const fichier = donnees.get("fichier");
  if (!(fichier instanceof File) || fichier.size === 0) return { erreur: "Aucun fichier." };
  if (fichier.size > MAX) return { erreur: "Image trop lourde (5 Mo au plus)." };
  const octets = new Uint8Array(await fichier.arrayBuffer());
  const f = format(octets);
  if (!f) return { erreur: "Format refusé : JPEG, PNG ou WebP seulement." };
  const chemin = `${dossier}/${new Date().getFullYear()}/${randomUUID()}.${f.ext}`;
  const s = await supabase();
  const { error } = await s.storage.from("images").upload(chemin, octets, { contentType: f.mime, cacheControl: "31536000", upsert: false });
  if (error) return { erreur: error.message };
  return { url: s.storage.from("images").getPublicUrl(chemin).data.publicUrl };
}
