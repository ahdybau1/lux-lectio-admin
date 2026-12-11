import { requireDroit } from "@/lib/auth";
import { moduleContenu } from "@/lib/modules";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Plus, Search } from "lucide-react";
import { admin, essayer } from "@/lib/api";
import { TYPES } from "@/lib/types-contenus";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";

interface Liste { nombre: number; page: number; pages: number; elements: { id: string; titre: string; sous: string; origine: string; supprime: boolean; biographie?: boolean; image?: boolean }[] }
const ORIGINES: Record<string, string> = { collecte: "Collecté", modifie: "Modifié", ajoute: "Ajouté" };

export default async function PageContenus({ params, searchParams }: { params: Promise<{ type: string }>; searchParams: Promise<Record<string, string | undefined>> }) {
  const { type } = await params;
  await requireDroit(moduleContenu(type));
  const t = TYPES[type];
  if (!t) notFound();
  const p = await searchParams;
  const qs = new URLSearchParams({ ...(p.q ? { q: p.q } : {}), ...(p.filtre ? { filtre: p.filtre } : {}), page: p.page ?? "1" });
  const r = await essayer(() => admin<Liste>(`/contenus/${type}?${qs}`));
  const lienPage = (n: number) => `/contenus/${type}?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(n) })}`;
  return (
    <>
      <div className="titre-page">
        <h1>{t.titre}</h1>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span className="meta">{r.ok ? `${r.v.nombre.toLocaleString("fr-FR")} ${t.singulier}${r.v.nombre > 1 ? "s" : ""}` : ""}</span>
          {t.nouveau && <Link className="bouton" href={`/contenus/${type}/nouveau`}><Plus size={16} aria-hidden /> {t.nouveau}</Link>}
        </div>
      </div>
      <Puces base={`/contenus/${type}`} params={{ q: p.q, filtre: p.filtre }} nom="filtre" options={t.filtres} />
      <form action={`/contenus/${type}`} className="recherche" style={{ marginBottom: 12 }}>
        {p.filtre && <input type="hidden" name="filtre" value={p.filtre} />}
        <label className="champ" style={{ minWidth: 360, maxWidth: "100%" }}><Search size={16} aria-hidden /><input name="q" defaultValue={p.q} placeholder={`Chercher dans les ${t.titre.toLowerCase()}`} aria-label="Rechercher" /></label>
      </form>
      {!r.ok ? <Erreur message={r.erreur} /> : (
        <section className="carte">
          {r.v.elements.length === 0 ? <p className="vide">Aucun résultat.</p> : (
            <table className="tableau">
              <thead><tr><th>{type === "citations" ? "Citation" : "Nom"}</th><th>Détail</th>{(type === "saints" || type === "papes") && <><th>Biographie</th><th>Image</th></>}<th>État</th></tr></thead>
              <tbody>
                {r.v.elements.map((x) => (
                  <tr key={x.id}>
                    <td><Link href={`/contenus/${type}/${x.id}`}>{x.titre || x.id}</Link></td>
                    <td className="meta">{x.sous}</td>
                    {(type === "saints" || type === "papes") && <><td>{x.biographie ? <span className="etat ok">Oui</span> : <span className="etat attente">Non</span>}</td><td>{x.image ? <span className="etat ok">Oui</span> : <span className="etat attente">Non</span>}</td></>}
                    <td>{x.supprime ? <span className="origine supprime">Supprimé</span> : <span className={`origine ${x.origine}`}>{ORIGINES[x.origine] ?? x.origine}</span>}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {r.v.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              {r.v.page > 1 && <Link className="bouton secondaire" href={lienPage(r.v.page - 1)}>Précédente</Link>}
              <span>Page {r.v.page} sur {r.v.pages}</span>
              {r.v.page < r.v.pages && <Link className="bouton secondaire" href={lienPage(r.v.page + 1)}>Suivante</Link>}
            </nav>
          )}
        </section>
      )}
    </>
  );
}
