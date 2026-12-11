import Link from "next/link";
import { admin, essayer, publique, API } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";

interface Liste { nombre: number; page: number; pages: number; saints: { id: string; nom: string; statut?: string; fetes: string[]; biographie: boolean; image: boolean; ecrits: number; description: string | null }[] }
interface Fiche {
  id: string; nom: string; statut?: string; description: string | null; naissance: string | null; mort: string | null; fetes: string[]; portrait?: string;
  image?: { auteur?: string; licence?: string; page?: string };
  biographie: { url: string; licence: string; resume: string } | null;
  ecrits: { id: string; titre: string }[]; citations?: unknown[]; liens: Record<string, string>;
}

const MOIS = ["janv.", "févr.", "mars", "avr.", "mai", "juin", "juil.", "août", "sept.", "oct.", "nov.", "déc."];
const fete = (f: string) => `${Number(f.slice(3))} ${MOIS[Number(f.slice(0, 2)) - 1]}`;
const ouiNon = (b: boolean) => (b ? <span className="etat ok">Oui</span> : <span className="etat attente">Non</span>);

export default async function PageSaints({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const p = await searchParams;
  const filtre = p.filtre ?? "sans-biographie";
  const qs = new URLSearchParams({ filtre: filtre === "tous" ? "" : filtre, ...(p.q ? { q: p.q } : {}), page: p.page ?? "1" });
  const r = await essayer(() => admin<Liste>(`/saints?${qs}`));
  const choisi = p.id ?? (r.ok ? r.v.saints[0]?.id : undefined);
  const fiche = choisi ? await essayer(() => publique<Fiche>(`/saints/${encodeURIComponent(choisi)}`)) : null;
  const params = { filtre, q: p.q };
  const lien = (id: string) => `/saints?${new URLSearchParams({ filtre, ...(p.q ? { q: p.q } : {}), ...(p.page ? { page: p.page } : {}), id })}`;
  return (
    <>
      <div className="titre-page">
        <h1>Gestion des saints</h1>
        <span className="meta">{r.ok ? `${r.v.nombre.toLocaleString("fr-FR")} saints` : ""}</span>
      </div>
      <Puces base="/saints" params={params} nom="filtre" options={[{ valeur: "sans-biographie", libelle: "Sans biographie" }, { valeur: "sans-image", libelle: "Sans image" }, { valeur: "sans-fete", libelle: "Sans fête" }, { valeur: "tous", libelle: "Tous" }]} />
      <form action="/saints" className="recherche" style={{ marginBottom: 12 }}>
        <input type="hidden" name="filtre" value={filtre} />
        <label className="champ" style={{ minWidth: 320 }}><input name="q" defaultValue={p.q} placeholder="Chercher un saint par son nom" aria-label="Chercher un saint" /></label>
      </form>
      {!r.ok ? (
        <Erreur message={r.erreur} />
      ) : (
        <div className="deux-colonnes">
          <section className="carte">
            {r.v.saints.length === 0 ? <p className="vide">Aucun saint.</p> : (
              <table className="tableau">
                <thead><tr><th>Nom</th><th>Fête</th><th>Statut</th><th>Biographie</th><th>Image</th><th>Écrits</th></tr></thead>
                <tbody>
                  {r.v.saints.map((s) => (
                    <tr key={s.id} style={s.id === choisi ? { background: "#f8f0f6" } : undefined}>
                      <td><Link href={lien(s.id)}>{s.nom}</Link></td>
                      <td>{s.fetes.map(fete).join(", ") || "—"}</td>
                      <td>{s.statut ?? "—"}</td>
                      <td>{ouiNon(s.biographie)}</td>
                      <td>{ouiNon(s.image)}</td>
                      <td>{s.ecrits || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
            {r.v.pages > 1 && (
              <nav className="pagination" aria-label="Pages">
                {r.v.page > 1 && <Link className="bouton secondaire" href={`/saints?${new URLSearchParams({ ...Object.fromEntries(qs), filtre, page: String(r.v.page - 1) })}`}>Précédente</Link>}
                <span>Page {r.v.page} sur {r.v.pages}</span>
                {r.v.page < r.v.pages && <Link className="bouton secondaire" href={`/saints?${new URLSearchParams({ ...Object.fromEntries(qs), filtre, page: String(r.v.page + 1) })}`}>Suivante</Link>}
              </nav>
            )}
          </section>
          <aside className="collant">
            {fiche && (fiche.ok ? <FicheSaint f={fiche.v} /> : <Erreur message={fiche.erreur} />)}
          </aside>
        </div>
      )}
    </>
  );
}

function FicheSaint({ f }: { f: Fiche }) {
  const src = f.portrait ? (f.portrait.startsWith("/") ? API + f.portrait : f.portrait) : null;
  return (
    <section className="carte">
      <h2>{f.nom}</h2>
      <p className="meta">{[f.statut, f.naissance || f.mort ? `${f.naissance ?? "?"} – ${f.mort ?? "?"}` : null].filter(Boolean).join(" · ")}</p>
      {f.description && <p><i>{f.description}</i></p>}
      <label className="etiquette">Fête</label>
      <p>{f.fetes.map(fete).join(", ") || "—"}</p>
      <label className="etiquette">Image</label>
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={src} alt={f.nom} style={{ width: "100%", maxHeight: 260, objectFit: "contain", borderRadius: 10, border: "1px solid var(--line)", background: "#fff" }} />
      ) : (
        <div className="vide" style={{ border: "1px dashed var(--gold)", borderRadius: 12, textAlign: "center" }}>Pas d&apos;image</div>
      )}
      {f.image && <p className="meta">{[f.image.auteur, f.image.licence].filter(Boolean).join(" · ")}{f.image.page ? <> — <a href={f.image.page} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>source</a></> : null}</p>}
      <label className="etiquette">Biographie</label>
      {f.biographie ? <p className="meta">{f.biographie.resume.slice(0, 280)}{f.biographie.resume.length > 280 ? "…" : ""} — <a href={f.biographie.url} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Wikipédia</a></p> : <p className="vide" style={{ padding: 0 }}>Aucune biographie collectée.</p>}
      <label className="etiquette">Écrits et citations</label>
      <p>{f.ecrits.length} écrit{f.ecrits.length > 1 ? "s" : ""} · {f.citations?.length ?? 0} citation{(f.citations?.length ?? 0) > 1 ? "s" : ""}</p>
      <label className="etiquette">Sources</label>
      <p><a href={f.liens.wikidata} target="_blank" rel="noopener noreferrer" style={{ textDecoration: "underline" }}>Wikidata</a></p>
    </section>
  );
}
