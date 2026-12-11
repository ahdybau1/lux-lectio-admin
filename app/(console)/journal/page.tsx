import Link from "next/link";
import { requireDroit } from "@/lib/auth";
import { admin, essayer } from "@/lib/api";
import { supabase } from "@/lib/supabase";
import { Erreur } from "@/components/Erreur";

interface LigneApi { date: string; action: string; auteur?: string; zone?: string; ressource?: string; cle?: string; type?: string; id?: string }
interface LigneBase { cree_le: string; action: string; cible: string | null; details: Record<string, unknown> }

const LIBELLES: Record<string, string> = {
  valider: "Texte validé", brouillon: "Brouillon de texte", annuler: "Correction de texte annulée", masquer: "Texte masqué",
  "contenu:enregistrer": "Fiche enregistrée", "contenu:supprimer": "Fiche supprimée", "contenu:retablir": "Fiche rétablie",
  "intention:publiee": "Intention publiée", "intention:refusee": "Intention refusée", "intention:masquee": "Intention masquée", "intention:en_attente": "Intention remise à relire",
  "intention:creer": "Intention ajoutée", "intention:modifier": "Intention modifiée", "intention:supprimer": "Intention supprimée",
  "annonce:creer": "Annonce créée", "annonce:modifier": "Annonce modifiée", "annonce:supprimer": "Annonce supprimée",
  "compte:admin": "Compte nommé administrateur", "compte:retirer-admin": "Rôle d'administrateur retiré", "compte:supprimer": "Compte supprimé", "compte:profil": "Profil modifié",
  "soutien:enregistrer": "Soutien enregistré", "soutien:actif": "Soutien activé", "soutien:annule": "Soutien annulé", "soutien:supprimer": "Soutien supprimé",
};

export default async function PageJournal() {
  await requireDroit("journal");
  const s = await supabase();
  const [api, base] = await Promise.all([essayer(() => admin<{ historique: LigneApi[] }>("/historique?limite=300")), s.from("journal_admin").select("cree_le, action, cible, details").order("cree_le", { ascending: false }).limit(300)]);
  const lignes = [
    ...(api.ok ? api.v.historique : []).map((l) => ({
      date: l.date,
      action: LIBELLES[l.action] ?? l.action,
      cible: l.cle ? `${l.ressource}/${l.cle} (${l.zone})` : l.type ? `${l.type}/${l.id}` : "",
      lien: l.cle ? `/textes/${l.zone}/${l.ressource}/${l.cle}` : l.type ? `/contenus/${l.type}/${l.id}` : null,
      par: l.auteur ?? "",
      ou: "Contenus (API)",
    })),
    ...((base.data ?? []) as LigneBase[]).map((l) => ({ date: l.cree_le, action: LIBELLES[l.action] ?? l.action, cible: l.cible ?? "", lien: null, par: "", ou: "Base de données" })),
  ].sort((a, b) => b.date.localeCompare(a.date));
  return (
    <>
      <div className="titre-page"><h1>Journal</h1><span className="meta">Toutes les actions faites dans la console</span></div>
      {!api.ok && <Erreur message={api.erreur} />}
      {base.error && <Erreur message={base.error.message} />}
      <section className="carte">
        {lignes.length === 0 ? <p className="vide">Aucune action pour l&apos;instant.</p> : (
          <table className="tableau">
            <thead><tr><th>Date</th><th>Action</th><th>Objet</th><th>Où</th><th>Par</th></tr></thead>
            <tbody>{lignes.map((l, i) => (
              <tr key={i}>
                <td>{new Date(l.date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
                <td>{l.action}</td>
                <td>{l.lien ? <Link href={l.lien}><code>{l.cible}</code></Link> : <code>{l.cible}</code>}</td>
                <td className="meta">{l.ou}</td>
                <td>{l.par}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </>
  );
}
