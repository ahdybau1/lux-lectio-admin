import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { csv, reponseCsv } from "@/lib/csv";

interface Compte { email: string; nom: string | null; zone: string | null; cree_le: string; derniere_connexion: string | null; confirme: boolean; administrateur: boolean; soutien_actif: boolean }

export async function GET() {
  await requireDroit("comptes");
  const s = await supabase();
  const tous: Compte[] = [];
  for (let page = 0; page < 40; page++) {
    const { data, error } = await s.rpc("liste_comptes", { recherche: null, limite: 500, decalage: page * 500 });
    if (error) return new Response(`Export impossible : ${error.message}`, { status: 502 });
    tous.push(...((data ?? []) as Compte[]));
    if (!data || data.length < 500) break;
  }
  const d = (x: string | null) => (x ? new Date(x).toLocaleString("fr-FR") : "");
  return reponseCsv(`comptes-lux-lectio-${new Date().toISOString().slice(0, 10)}.csv`, csv(
    ["E-mail", "Nom", "Zone", "Créé le", "Dernière connexion", "Confirmé", "Administrateur", "Soutien actif"],
    tous.map((c) => [c.email, c.nom, c.zone, d(c.cree_le), d(c.derniere_connexion), c.confirme ? "oui" : "non", c.administrateur ? "oui" : "non", c.soutien_actif ? "oui" : "non"]),
  ));
}
