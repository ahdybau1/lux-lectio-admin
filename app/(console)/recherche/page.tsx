import { Search } from "lucide-react";
import Link from "next/link";
import { admin, essayer, NOMS_RESSOURCES, RESSOURCES } from "@/lib/api";
import { titreDeCle } from "@/lib/cles";
import { peut, requireAdmin } from "@/lib/auth";

interface ListeContenus { nombre: number; elements: { id: string; titre: string; sous: string }[] }
interface ListeTextes { nombre: number; textes: { cle: string }[] }

/** Recherche dans toute la console : textes (zone romaine et France), saints, papes, prières, citations. */
export default async function Recherche({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const moi = await requireAdmin();
  const { q = "" } = await searchParams;
  const terme = q.trim();
  const types = ([["saints", "Saints"], ["papes", "Papes"], ["prieres", "Prières"], ["citations", "Citations"]] as const).filter(([t]) => peut(moi, t));
  const avecTextes = peut(moi, "textes");
  const [contenus, textes] = terme
    ? await Promise.all([
        Promise.all(types.map(([t]) => essayer(() => admin<ListeContenus>(`/contenus/${t}?q=${encodeURIComponent(terme)}`)))),
        Promise.all((avecTextes ? ["romain", "france"] : []).flatMap((z) => RESSOURCES.slice(0, 2).map((r) => essayer(() => admin<ListeTextes>(`/textes?zone=${z}&ressource=${r}&q=${encodeURIComponent(terme.toLowerCase())}`)).then((x) => ({ z, r, x }))))),
      ])
    : [[], []];
  return (
    <>
      <div className="titre-page"><h1>Recherche</h1></div>
      <form action="/recherche" className="recherche" style={{ marginBottom: 16 }}>
        <label className="champ" style={{ minWidth: 420, maxWidth: "100%" }}><Search size={16} aria-hidden /><input name="q" defaultValue={q} autoFocus placeholder="Saint, pape, prière, citation, clé de texte…" aria-label="Rechercher" /></label>
      </form>
      {!terme ? <p className="vide">Tapez un mot.</p> : (
        <div className="grille" style={{ "--cols": 2 } as React.CSSProperties}>
          {types.map(([t, nom], i) => {
            const r = contenus[i];
            if (!r?.ok || r.v.nombre === 0) return null;
            return (
              <section className="carte" key={t}>
                <h2>{nom} <span className="meta">({r.v.nombre})</span></h2>
                {r.v.elements.slice(0, 8).map((x) => <Link key={x.id} className="ligne" href={`/contenus/${t}/${x.id}`}><div className="corps"><strong>{x.titre}</strong><div className="meta">{x.sous}</div></div></Link>)}
                {r.v.nombre > 8 && <Link className="meta" href={`/contenus/${t}?q=${encodeURIComponent(terme)}`}>Voir les {r.v.nombre} résultats</Link>}
              </section>
            );
          })}
          {textes.filter(({ x }) => x.ok && x.v.nombre > 0).map(({ z, r, x }) => x.ok && (
            <section className="carte" key={`${z}-${r}`}>
              <h2>Textes · {NOMS_RESSOURCES[r]} · {z} <span className="meta">({x.v.nombre})</span></h2>
              {x.v.textes.slice(0, 8).map((t) => <Link key={t.cle} className="ligne" href={`/textes/${z}/${r}/${t.cle}`}><div className="corps"><strong>{titreDeCle(t.cle)}</strong><div className="meta"><code>{t.cle}</code></div></div></Link>)}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
