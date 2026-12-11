import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireDroit } from "@/lib/auth";
import { admin, essayer, compte } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { FormulaireFiche } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { enregistrerChapitre, retablirChapitre } from "../../actions";

interface Chapitre { livre: string; nomLivre: string; chapitre: string; texte: string; texteCollecte: string | null; versets: number; modifie: boolean; precedent: string | null; suivant: string | null }

export default async function PageChapitre({ params, searchParams }: { params: Promise<{ livre: string; chapitre: string }>; searchParams: Promise<{ retabli?: string }> }) {
  await requireDroit("bible");
  const { livre, chapitre } = await params;
  const { retabli } = await searchParams;
  const r = await essayer(() => admin<Chapitre>(`/bible/${livre}/${chapitre}`));
  if (!r.ok) return (<><div className="titre-page"><h1>Bible</h1></div><Erreur message={r.erreur} /></>);
  const c = r.v;
  return (
    <>
      <div className="titre-page">
        <div>
          <h1>{c.nomLivre} {c.chapitre}</h1>
          <p className="meta" style={{ margin: "6px 0 0" }}><Link href="/bible">Bible</Link> / <Link href={`/bible?livre=${c.livre}`}>{c.nomLivre}</Link> / {c.chapitre} · {compte(c.versets, "verset")} · {c.modifie ? <span className="origine modifie">Corrigé</span> : <span className="origine collecte">Texte AELF</span>}</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          {c.precedent && <Link className="bouton secondaire" href={`/bible/${c.livre}/${c.precedent}`}><ChevronLeft size={16} aria-hidden /> {c.precedent}</Link>}
          {c.suivant && <Link className="bouton secondaire" href={`/bible/${c.livre}/${c.suivant}`}>{c.suivant} <ChevronRight size={16} aria-hidden /></Link>}
          {c.modifie && <BoutonAction action={retablirChapitre} args={[c.livre, c.chapitre]} confirmer="Annuler votre correction et revenir au texte AELF ?">Rétablir le texte AELF</BoutonAction>}
        </div>
      </div>
      {retabli && <div className="avis ok" style={{ marginBottom: 12 }}>Texte AELF rétabli.</div>}
      <section className="carte">
        <FormulaireFiche
          key={`${c.livre}-${c.chapitre}-${retabli ?? ""}`}
          champs={[{ nom: "texte", libelle: "Versets", type: "grande-zone", aide: "Une ligne par verset : « numéro texte » (ex. « 3 Par lui, tout s'est fait »). Une ligne sans numéro prolonge le verset précédent." }]}
          valeurs={{ texte: c.texte }}
          action={enregistrerChapitre}
          cache={{ _livre: c.livre, _chapitre: c.chapitre }}
        />
      </section>
      {c.modifie && c.texteCollecte && (
        <details className="carte" style={{ marginTop: 14 }}>
          <summary><strong>Texte AELF d&apos;origine</strong></summary>
          <pre className="texte-origine">{c.texteCollecte}</pre>
        </details>
      )}
    </>
  );
}
