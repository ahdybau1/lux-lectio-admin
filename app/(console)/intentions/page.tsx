import Link from "next/link";
import { Check, EyeOff, Pencil, Plus, Trash2, Undo2, X } from "lucide-react";
import { FormulaireFiche, type Champ } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";
import { enregistrerIntention, modererIntention, supprimerIntention } from "./actions";

const CHAMPS: Champ[] = [
  { nom: "texte", libelle: "Intention", type: "zone", requis: true },
  { nom: "prenom_affiche", libelle: "Prénom affiché" },
  { nom: "anonyme", libelle: "Anonyme", type: "case" },
];

interface Intention { id: string; texte: string; prenom_affiche: string | null; anonyme: boolean; statut: string; motif_refus: string | null; cree_le: string; publiee_le: string | null }

const STATUTS = [
  { valeur: "en_attente", libelle: "À relire" },
  { valeur: "publiee", libelle: "Publiées" },
  { valeur: "refusee", libelle: "Refusées" },
  { valeur: "masquee", libelle: "Masquées" },
];
const date = (d: string) => new Date(d).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" });

function Bouton({ id, decision, children, classe = "secondaire", motif = false }: { id: string; decision: string; children: React.ReactNode; classe?: string; motif?: boolean }) {
  return (
    <form action={modererIntention} style={{ display: "flex", gap: 6, alignItems: "center" }}>
      <input type="hidden" name="id" value={id} />
      <input type="hidden" name="decision" value={decision} />
      {motif && <input name="motif" className="zone" placeholder="Motif (facultatif)" style={{ width: 200 }} />}
      <button type="submit" className={`bouton ${classe}`}>{children}</button>
    </form>
  );
}

export default async function PageIntentions({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireDroit("intentions");
  const p = await searchParams;
  const statut = STATUTS.some((x) => x.valeur === p.statut) ? p.statut! : "en_attente";
  const s = await supabase();
  const { data, error, count } = await s
    .from("intentions")
    .select("id, texte, prenom_affiche, anonyme, statut, motif_refus, cree_le, publiee_le", { count: "exact" })
    .eq("statut", statut)
    .order("cree_le", { ascending: statut === "en_attente" })
    .limit(100);
  const liste = (data ?? []) as Intention[];
  const enEdition = p.modifier ? liste.find((i) => i.id === p.modifier) : undefined;
  return (
    <>
      <div className="titre-page">
        <h1>Intentions</h1>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span className="meta">{count ?? 0} intention{(count ?? 0) > 1 ? "s" : ""}</span>
          <Link className="bouton" href={`/intentions?statut=${statut}&nouveau=1`}><Plus size={16} aria-hidden /> Nouvelle intention</Link>
        </div>
      </div>
      {(p.nouveau || enEdition) && (
        <section className="carte" style={{ maxWidth: 760 }}>
          <h2>{enEdition ? "Modifier l'intention" : "Nouvelle intention"}</h2>
          {!enEdition && <p className="meta">Pour une intention reçue par un autre canal (message, courrier).</p>}
          <FormulaireFiche key={enEdition?.id ?? "nouvelle"} champs={enEdition ? CHAMPS : [...CHAMPS, { nom: "publier", libelle: "Publier tout de suite", type: "case" }]} valeurs={(enEdition ?? {}) as Record<string, unknown>} action={enregistrerIntention} cache={{ _id: enEdition?.id ?? "" }} bouton={enEdition ? "Enregistrer" : "Ajouter"} />
        </section>
      )}
      <p className="meta" style={{ maxWidth: 760 }}>Les intentions déposées dans l&apos;application restent invisibles tant qu&apos;elles ne sont pas publiées ici.</p>
      <Puces base="/intentions" params={{ statut }} nom="statut" options={STATUTS} />
      {error ? (
        <Erreur message={error.message} />
      ) : liste.length === 0 ? (
        <section className="carte"><p className="vide">Aucune intention {STATUTS.find((x) => x.valeur === statut)!.libelle.toLowerCase()}.</p></section>
      ) : (
        liste.map((i) => (
          <section className="carte" key={i.id}>
            <div className="titre-page" style={{ marginBottom: 6 }}>
              <strong>{i.anonyme ? "Anonyme" : i.prenom_affiche || "Sans prénom"}</strong>
              <span className="meta">déposée le {date(i.cree_le)}{i.publiee_le ? ` · publiée le ${date(i.publiee_le)}` : ""}</span>
            </div>
            <p style={{ font: "400 15px/1.6 var(--reading)", whiteSpace: "pre-wrap" }}>{i.texte}</p>
            {i.motif_refus && <p className="meta">Motif du refus : {i.motif_refus}</p>}
            <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
              {statut !== "publiee" && <Bouton id={i.id} decision="publiee" classe=""><Check size={16} aria-hidden /> Publier</Bouton>}
              {statut === "en_attente" && <Bouton id={i.id} decision="refusee" motif><X size={16} aria-hidden /> Refuser</Bouton>}
              {statut === "publiee" && <Bouton id={i.id} decision="masquee"><EyeOff size={16} aria-hidden /> Masquer</Bouton>}
              {statut !== "en_attente" && <Bouton id={i.id} decision="en_attente"><Undo2 size={16} aria-hidden /> Remettre à relire</Bouton>}
              <Link className="bouton secondaire" href={`/intentions?statut=${statut}&modifier=${i.id}`}><Pencil size={16} aria-hidden /> Modifier</Link>
              <BoutonAction action={supprimerIntention} args={[i.id]} classe="danger" confirmer="Supprimer définitivement cette intention ?"><Trash2 size={16} aria-hidden /> Supprimer</BoutonAction>
            </div>
          </section>
        ))
      )}
    </>
  );
}
