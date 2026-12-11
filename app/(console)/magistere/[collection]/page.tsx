import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { admin, essayer } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";
import { FormulaireFiche } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { enregistrerHistoire, retablirHistoire } from "../actions";

interface Histoire { id: string; nom: string; texte: string; modifie: boolean; source: string | null; licence: string | null }

interface Liste { nombre: number; documents: { id: string; titre: string; genre?: string; date?: string; langue?: string; origine: string; supprime: boolean }[] }
const ORIGINES: Record<string, string> = { collecte: "Collecté", modifie: "Modifié", ajoute: "Ajouté" };

export default async function PageCollection({ params, searchParams }: { params: Promise<{ collection: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireDroit("magistere");
  const { collection } = await params;
  const p = await searchParams;
  const qs = new URLSearchParams({ ...(p.q ? { q: p.q } : {}), ...(p.filtre ? { filtre: p.filtre } : {}) });
  const [r, cols] = await Promise.all([essayer(() => admin<Liste>(`/documents/${collection}?${qs}`)), essayer(() => admin<{ collections: { id: string; nom: string }[] }>("/collections"))]);
  const concile = /^conciles_([\w-]+)$/.exec(collection)?.[1];
  const histoire = concile ? await essayer(() => admin<Histoire>(`/conciles/${concile}/histoire`)) : null;
  const ecrits = collection.startsWith("ecrits_");
  const nom = cols.ok ? (cols.v.collections.find((c) => c.id === collection)?.nom ?? collection) : collection;
  return (
    <>
      <div className="titre-page">
        <div><h1>{nom}</h1><p className="meta" style={{ margin: "6px 0 0" }}><Link href="/magistere">Magistère</Link> / {nom}</p></div>
        <Link className="bouton" href={`/magistere/${collection}/nouveau`}><Plus size={16} aria-hidden /> {ecrits ? "Nouvel écrit" : "Nouveau document"}</Link>
      </div>
      <Puces base={`/magistere/${collection}`} params={{ q: p.q, filtre: p.filtre }} nom="filtre" options={[{ valeur: "", libelle: "Tous" }, { valeur: "modifies", libelle: "Modifiés ou ajoutés" }, { valeur: "masques", libelle: "Retirés" }]} />
      <form action={`/magistere/${collection}`} className="recherche" style={{ marginBottom: 12 }}>
        {p.filtre && <input type="hidden" name="filtre" value={p.filtre} />}
        <label className="champ" style={{ minWidth: 360, maxWidth: "100%" }}><Search size={16} aria-hidden /><input name="q" defaultValue={p.q} placeholder="Chercher un titre" aria-label="Chercher un document" /></label>
      </form>
      {histoire && (histoire.ok ? (
        <section className="carte" style={{ marginBottom: 14 }}>
          <div className="titre-page" style={{ margin: 0 }}>
            <h2 style={{ margin: 0 }}>Histoire du concile</h2>
            {histoire.v.modifie ? <BoutonAction action={retablirHistoire} args={[histoire.v.id]} confirmer="Remplacer votre texte par l'histoire collectée (Wikipédia) ?">Rétablir Wikipédia</BoutonAction> : <span className="meta">{histoire.v.licence ? `Collectée — ${histoire.v.licence}` : "Aucune histoire collectée"}</span>}
          </div>
          <FormulaireFiche key={p.retabli ?? "h"} champs={[{ nom: "histoireTexte", libelle: histoire.v.modifie ? "Votre texte" : "Texte (enregistrer le remplace par le vôtre)", type: "grande-zone", aide: "Paragraphes séparés par une ligne vide ; une ligne « # Titre » crée un intertitre." }]} valeurs={{ histoireTexte: histoire.v.texte }} action={enregistrerHistoire} cache={{ _id: histoire.v.id }} />
        </section>
      ) : <Erreur message={histoire.erreur} />)}
      {!r.ok ? <Erreur message={r.erreur} /> : (
        <section className="carte">
          {r.v.documents.length === 0 ? <p className="vide">{ecrits ? "Aucun écrit." : "Aucun document."}</p> : (
            <table className="tableau">
              <thead><tr><th>Titre</th><th>Genre</th><th>Date</th><th>Langue</th><th>État</th></tr></thead>
              <tbody>{r.v.documents.map((d) => (
                <tr key={d.id}>
                  <td><Link href={`/magistere/${collection}/${d.id}`}>{d.titre}</Link></td>
                  <td>{d.genre ?? "—"}</td>
                  <td>{d.date ? new Date(d.date).toLocaleDateString("fr-FR") : "—"}</td>
                  <td>{d.langue ?? "—"}</td>
                  <td>{d.supprime ? <span className="origine supprime">Retiré</span> : <span className={`origine ${d.origine}`}>{ORIGINES[d.origine] ?? d.origine}</span>}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      )}
    </>
  );
}
