import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Erreur } from "@/components/Erreur";
import { Ban, Check, Trash2 } from "lucide-react";
import { FormulaireFiche, type Champ } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { changerStatutSoutien, enregistrerSoutien, supprimerSoutien } from "./actions";

const CHAMPS: Champ[] = [
  { nom: "email", libelle: "E-mail du compte", type: "email", requis: true, largeur: "pleine" },
  { nom: "formule", libelle: "Formule", type: "liste", requis: true, options: [{ valeur: "mensuel", libelle: "Mensuel" }, { valeur: "annuel", libelle: "Annuel" }, { valeur: "libre", libelle: "Don libre" }] },
  { nom: "montant", libelle: "Montant", type: "nombre", requis: true, aide: "En FCFA, ou en euros / dollars (ex. 1 ou 2.50)" },
  { nom: "devise", libelle: "Devise", type: "liste", requis: true, options: [{ valeur: "XAF", libelle: "FCFA" }, { valeur: "EUR", libelle: "Euro" }, { valeur: "USD", libelle: "Dollar" }] },
  { nom: "moyen", libelle: "Moyen de paiement", aide: "Ex. : espèces, Orange Money, virement" },
];

interface Stats { utilisateurs: number; actifs7: number; actifs30: number; soutiensActifs: number; intentionsEnAttente: number }
interface Soutien { id: string; formule: string; montant: number; devise: string; statut: string; fournisseur: string | null; debut: string | null; fin: string | null; cree_le: string }
interface Paiement { id: string; montant: number; devise: string; statut: string; fournisseur: string; reference: string; recu_le: string }

const FORMULES: Record<string, string> = { mensuel: "Mensuel", annuel: "Annuel", libre: "Don libre" };
const somme = (m: number, d: string) => (d === "XAF" ? `${m.toLocaleString("fr-FR")} FCFA` : `${(m / 100).toLocaleString("fr-FR", { minimumFractionDigits: 2 })} ${d === "EUR" ? "€" : "$"}`);
const jour = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");

export default async function PageAbonnes() {
  await requireDroit("soutiens");
  const s = await supabase();
  const [stats, soutiens, paiements] = await Promise.all([
    s.rpc("stats_admin"),
    s.from("soutiens").select("id, formule, montant, devise, statut, fournisseur, debut, fin, cree_le").order("cree_le", { ascending: false }).limit(100),
    s.from("paiements").select("id, montant, devise, statut, fournisseur, reference, recu_le").order("recu_le", { ascending: false }).limit(100),
  ]);
  const st = stats.data as Stats | null;
  return (
    <>
      <div className="titre-page"><h1>Soutiens</h1><span className="meta">Comptes soutiens et paiements</span></div>
      {stats.error ? <Erreur message={stats.error.message} /> : st && (
        <div className="grille" style={{ "--cols": 4 } as React.CSSProperties}>
          <section className="carte"><div className="meta">Comptes</div><div className="stat">{st.utilisateurs}</div></section>
          <section className="carte"><div className="meta">Actifs (7 jours)</div><div className="stat">{st.actifs7}</div></section>
          <section className="carte"><div className="meta">Actifs (30 jours)</div><div className="stat">{st.actifs30}</div></section>
          <section className="carte"><div className="meta">Soutiens actifs</div><div className="stat">{st.soutiensActifs}</div></section>
        </div>
      )}
      <section className="carte">
        <h2>Soutiens</h2>
        <p className="meta">100 FCFA par mois ou 1 000 FCFA par an (1 € ou 1 $ hors Afrique). Ils seront enregistrés par le service de paiement, pas à la main.</p>
        {soutiens.error ? <Erreur message={soutiens.error.message} /> : (soutiens.data ?? []).length === 0 ? <p className="vide">Aucun soutien pour l&apos;instant.</p> : (
          <table className="tableau">
            <thead><tr><th>Formule</th><th>Montant</th><th>Statut</th><th>Moyen</th><th>Début</th><th>Fin</th><th /></tr></thead>
            <tbody>{(soutiens.data as Soutien[]).map((x) => (
              <tr key={x.id}><td>{FORMULES[x.formule] ?? x.formule}</td><td>{somme(x.montant, x.devise)}</td><td><span className={`etat ${x.statut === "actif" ? "ok" : "attente"}`}>{x.statut}</span></td><td>{x.fournisseur ?? "—"}</td><td>{jour(x.debut)}</td><td>{jour(x.fin)}</td><td style={{ whiteSpace: "nowrap" }}>
                {x.statut !== "actif" ? <BoutonAction action={changerStatutSoutien} args={[x.id, "actif"]}><Check size={15} aria-label="Activer" /></BoutonAction> : <BoutonAction action={changerStatutSoutien} args={[x.id, "annule"]} confirmer="Annuler ce soutien ?"><Ban size={15} aria-label="Annuler" /></BoutonAction>}{" "}
                <BoutonAction action={supprimerSoutien} args={[x.id]} classe="danger" confirmer="Supprimer ce soutien ?"><Trash2 size={15} aria-label="Supprimer" /></BoutonAction></td></tr>
            ))}</tbody>
          </table>
        )}
      </section>
      <section className="carte" style={{ maxWidth: 760 }}>
        <h2>Enregistrer un soutien reçu hors application</h2>
        <FormulaireFiche champs={CHAMPS} valeurs={{ formule: "mensuel", devise: "XAF", montant: 100 }} action={enregistrerSoutien} bouton="Enregistrer le soutien" />
      </section>
      <section className="carte">
        <h2>Paiements reçus</h2>
        {paiements.error ? <Erreur message={paiements.error.message} /> : (paiements.data ?? []).length === 0 ? <p className="vide">Aucun paiement pour l&apos;instant.</p> : (
          <table className="tableau">
            <thead><tr><th>Date</th><th>Montant</th><th>Statut</th><th>Moyen</th><th>Référence</th></tr></thead>
            <tbody>{(paiements.data as Paiement[]).map((x) => (
              <tr key={x.id}><td>{jour(x.recu_le)}</td><td>{somme(x.montant, x.devise)}</td><td>{x.statut}</td><td>{x.fournisseur}</td><td><code>{x.reference}</code></td></tr>
            ))}</tbody>
          </table>
        )}
      </section>
    </>
  );
}
