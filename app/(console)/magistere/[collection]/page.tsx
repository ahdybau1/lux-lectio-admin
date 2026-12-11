import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { Plus } from "lucide-react";
import { admin, essayer } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";

interface Liste { nombre: number; documents: { id: string; titre: string; genre?: string; date?: string; langue?: string; origine: string; supprime: boolean }[] }
const ORIGINES: Record<string, string> = { collecte: "Collecté", modifie: "Modifié", ajoute: "Ajouté" };

export default async function PageCollection({ params, searchParams }: { params: Promise<{ collection: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  await requireDroit("magistere");
  const { collection } = await params;
  const p = await searchParams;
  const qs = new URLSearchParams({ ...(p.q ? { q: p.q } : {}), ...(p.filtre ? { filtre: p.filtre } : {}) });
  const [r, cols] = await Promise.all([essayer(() => admin<Liste>(`/documents/${collection}?${qs}`)), essayer(() => admin<{ collections: { id: string; nom: string }[] }>("/collections"))]);
  const nom = cols.ok ? (cols.v.collections.find((c) => c.id === collection)?.nom ?? collection) : collection;
  return (
    <>
      <div className="titre-page">
        <div><h1>{nom}</h1><p className="meta" style={{ margin: "6px 0 0" }}><Link href="/magistere">Magistère</Link> / {nom}</p></div>
        <Link className="bouton" href={`/magistere/${collection}/nouveau`}><Plus size={16} aria-hidden /> Nouveau document</Link>
      </div>
      <Puces base={`/magistere/${collection}`} params={{ q: p.q, filtre: p.filtre }} nom="filtre" options={[{ valeur: "", libelle: "Tous" }, { valeur: "modifies", libelle: "Modifiés ou ajoutés" }, { valeur: "masques", libelle: "Retirés" }]} />
      <form action={`/magistere/${collection}`} className="recherche" style={{ marginBottom: 12 }}>
        {p.filtre && <input type="hidden" name="filtre" value={p.filtre} />}
        <label className="champ" style={{ minWidth: 360 }}><input name="q" defaultValue={p.q} placeholder="Chercher un titre" aria-label="Chercher un document" /></label>
      </form>
      {!r.ok ? <Erreur message={r.erreur} /> : (
        <section className="carte">
          {r.v.documents.length === 0 ? <p className="vide">Aucun document.</p> : (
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
