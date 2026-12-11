import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { EyeOff, RotateCcw } from "lucide-react";
import { admin, essayer, compte } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { FormulaireFiche } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { CHAMPS_DOCUMENT, empreinteTexte } from "@/lib/champs-document";
import { enregistrerDocument, masquerDocument, retablirDocument } from "../../actions";

interface Detail {
  fiche: { id: string; titre: string; genre?: string; date?: string; langue?: string; origine: string; supprime?: boolean } | null;
  surcharge: { donnees: Record<string, unknown>; supprime?: boolean; modifie: string; auteur: string } | null;
  nombreElements: number;
  apercu: { type: string; numero?: string; texte: string }[];
  texte: string;
  source: string | null;
  droits: string | null;
}

export default async function FicheDocument({ params, searchParams }: { params: Promise<{ collection: string; id: string }>; searchParams: Promise<{ cree?: string }> }) {
  await requireDroit("magistere");
  const { collection, id } = await params;
  const { cree } = await searchParams;
  const r = await essayer(() => admin<Detail>(`/documents/${collection}/${id}`));
  if (!r.ok) return <><div className="titre-page"><h1>Document</h1></div><Erreur message={r.erreur} /></>;
  const f = r.v.fiche;
  const valeurs = { ...f, source: r.v.source, droits: r.v.droits, ...(r.v.surcharge?.donnees ?? {}), texte: r.v.texte };
  return (
    <>
      <div className="titre-page">
        <div>
          <h1>{f?.titre ?? id}</h1>
          <p className="meta" style={{ margin: "6px 0 0" }}>
            <code>{id}</code> · {r.v.surcharge?.supprime ? "retiré de l'API" : f?.origine === "ajoute" ? "ajouté dans la console" : r.v.surcharge ? "modifié dans la console" : "document collecté"} · {compte(r.v.nombreElements, "paragraphe")}
          </p>
        </div>
        <span className="meta"><Link href={`/magistere/${collection}`}>Retour à la liste</Link></span>
      </div>
      {cree && <p className="avis ok">Document créé : l&apos;API le sert déjà.</p>}
      <div className="barre-actions">
        {r.v.surcharge && <BoutonAction action={retablirDocument} args={[collection, id]} confirmer="Annuler vos modifications ?"><RotateCcw size={16} aria-hidden /> {r.v.surcharge.supprime ? "Remettre dans l'API" : "Revenir au document collecté"}</BoutonAction>}
        {!r.v.surcharge?.supprime && <BoutonAction action={masquerDocument} args={[collection, id]} classe="danger" confirmer="Retirer ce document de l'API (réversible) ?"><EyeOff size={16} aria-hidden /> Retirer de l&apos;API</BoutonAction>}
      </div>
      <div className="deux-colonnes" style={{ gridTemplateColumns: "minmax(0,1fr) minmax(0,1fr)" }}>
        <section className="carte">
          <FormulaireFiche champs={CHAMPS_DOCUMENT} valeurs={valeurs} action={enregistrerDocument} cache={{ _collection: collection, _id: id, _empreinte: empreinteTexte(r.v.texte) }} />
        </section>
        <section className="carte collant" style={{ maxHeight: "85vh", overflow: "auto" }}>
          <h2>Aperçu (début du texte servi)</h2>
          {r.v.apercu.length === 0 ? <p className="vide">Pas de texte.</p> : r.v.apercu.map((e, i) => (e.type === "titre" ? <h3 key={i}>{e.texte}</h3> : <p key={i} style={{ font: "400 14px/1.6 var(--reading)" }}>{e.numero && <b>{e.numero}. </b>}{e.texte}</p>))}
          {r.v.nombreElements > r.v.apercu.length && <p className="meta">… {r.v.nombreElements - r.v.apercu.length} autres paragraphes.</p>}
        </section>
      </div>
    </>
  );
}
