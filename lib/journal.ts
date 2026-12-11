import { admin, essayer } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import type { Admin } from "@/lib/auth";

interface LigneApi { date: string; action: string; auteur?: string; zone?: string; ressource?: string; cle?: string; type?: string; id?: string }
interface LigneBase { cree_le: string; action: string; cible: string | null; admin: string | null }
export interface LigneJournal { date: string; action: string; code: string; cible: string; lien: string | null; par: string; ou: "Contenus" | "Base" }

export const LIBELLES: Record<string, string> = {
  valider: "Texte validé", brouillon: "Brouillon de texte", annuler: "Correction de texte annulée", masquer: "Texte masqué",
  "contenu:enregistrer": "Fiche enregistrée", "contenu:supprimer": "Fiche supprimée", "contenu:retablir": "Fiche rétablie",
  "intention:publiee": "Intention publiée", "intention:refusee": "Intention refusée", "intention:masquee": "Intention masquée", "intention:en_attente": "Intention remise à relire",
  "intention:creer": "Intention ajoutée", "intention:modifier": "Intention modifiée", "intention:supprimer": "Intention supprimée",
  "annonce:creer": "Annonce créée", "annonce:modifier": "Annonce modifiée", "annonce:supprimer": "Annonce supprimée",
  "compte:creer": "Compte créé", "compte:creer-admin": "Administrateur créé", "compte:admin": "Compte nommé administrateur", "compte:retirer-admin": "Rôle d'administrateur retiré",
  "compte:droits": "Droits d'un administrateur modifiés", "compte:supprimer": "Compte supprimé", "compte:profil": "Profil modifié",
  "compte:email": "E-mail changé", "compte:mot-de-passe": "Mot de passe changé", "compte:reinitialiser": "Mot de passe réinitialisé",
  "soutien:enregistrer": "Soutien enregistré", "soutien:actif": "Soutien activé", "soutien:annule": "Soutien annulé", "soutien:supprimer": "Soutien supprimé",
};

const TYPES_LIENS: Record<string, (id: string) => string | null> = {
  saints: (id) => `/contenus/saints/${id}`, prieres: (id) => `/contenus/prieres/${id}`, citations: (id) => `/contenus/citations/${id}`, papes: (id) => `/contenus/papes/${id}`,
  documents: (id) => { const [c, d] = id.split("--"); return c && d ? `/magistere/${c}/${d}` : null; },
  bible: (id) => { const [l, c] = id.split("--"); return l && c ? `/bible/${l}/${c}` : null; },
  conciles: (id) => `/magistere/conciles_${id}`,
};

/** Journal complet : actions sur les contenus (API) et sur la base (comptes, intentions…), du plus récent au plus ancien. */
export async function chargerJournal(moi: Admin, limite = 500): Promise<{ lignes: LigneJournal[]; erreurs: string[] }> {
  const s = await supabase();
  const [api, base, adms] = await Promise.all([
    essayer(() => admin<{ historique: LigneApi[] }>(`/historique?limite=${limite}`)),
    s.from("journal_admin").select("cree_le, action, cible, admin").order("cree_le", { ascending: false }).limit(limite),
    moi.supreme ? s.rpc("liste_administrateurs") : Promise.resolve({ data: null }),
  ]);
  const emails = new Map<string, string>(((adms.data ?? []) as { id: string; email: string }[]).map((a) => [a.id, a.email]));
  emails.set(moi.id, moi.email);
  const lignes: LigneJournal[] = [
    ...(api.ok ? api.v.historique : []).map((l) => ({
      date: l.date,
      code: l.action,
      action: LIBELLES[l.action] ?? l.action,
      cible: l.cle ? `${l.ressource}/${l.cle} (${l.zone})` : l.type ? `${l.type}/${l.id}` : "",
      lien: l.cle ? `/textes/${l.zone}/${l.ressource}/${l.cle}` : l.type && l.id ? (TYPES_LIENS[l.type]?.(l.id) ?? null) : null,
      par: l.auteur ?? "",
      ou: "Contenus" as const,
    })),
    ...((base.data ?? []) as LigneBase[]).map((l) => ({ date: l.cree_le, code: l.action, action: LIBELLES[l.action] ?? l.action, cible: l.cible ?? "", lien: null, par: l.admin ? (emails.get(l.admin) ?? "administrateur") : "", ou: "Base" as const })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  const erreurs = [...(api.ok ? [] : [api.erreur]), ...(base.error ? [base.error.message] : [])];
  return { lignes, erreurs };
}

export function filtrerJournal(lignes: LigneJournal[], p: { ou?: string; q?: string; par?: string }) {
  const q = (p.q ?? "").toLowerCase();
  return lignes.filter((l) =>
    (!p.ou || l.ou === p.ou) &&
    (!p.par || l.par === p.par) &&
    (!q || `${l.action} ${l.cible} ${l.par}`.toLowerCase().includes(q)));
}
