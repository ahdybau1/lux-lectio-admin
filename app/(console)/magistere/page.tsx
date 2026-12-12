import Link from "next/link";
import { ChevronRight, Search } from "lucide-react";
import { requireDroit } from "@/lib/auth";
import { admin, compte, essayer, publique } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";

interface Collections { collections: { id: string; nom: string; groupe: string; nombre: number }[] }

const DESCRIPTIONS: Record<string, string> = {
  Papes: "Encycliques, exhortations, constitutions, lettres apostoliques, motu proprio et bulles.",
  Conciles: "Histoire et documents des 21 conciles œcuméniques.",
  "Curie romaine": "Documents du Dicastère pour la Doctrine de la Foi.",
  "Écrits des papes": "Œuvres des papes publiées sur Wikisource.",
  "Écrits des saints": "Œuvres des saints et docteurs de l'Église.",
};

export default async function PageMagistere({ searchParams }: { searchParams: Promise<{ groupe?: string; q?: string }> }) {
  await requireDroit("magistere");
  const p = await searchParams;
  const [r, presentations] = await Promise.all([
    essayer(() => admin<Collections>("/collections")),
    essayer(() => publique<Record<string, { titre: string; paragraphes: string[]; sources: string[] }>>("/magistere/presentations")),
  ]);
  const groupes = r.ok ? [...new Set(r.v.collections.map((c) => c.groupe))] : [];
  const groupe = p.groupe && groupes.includes(p.groupe) ? p.groupe : null;
  const q = (p.q ?? "").trim().toLowerCase();
  const filtre = (c: { nom: string }) => !q || c.nom.toLowerCase().includes(q);
  return (
    <>
      {presentations.ok && <section className="carte"><h2>Présentations publiées</h2>{Object.entries(presentations.v).map(([id, p]) => <details key={id}><summary>{p.titre}</summary>{p.paragraphes.map(x => <p key={x}>{x}</p>)}{p.sources.map(url => <a key={url} href={url}>Source officielle</a>)}</details>)}</section>}
      <div className="titre-page">
        <div><h1>{groupe ?? "Magistère"}</h1><p className="meta" style={{ margin: "8px 0 0" }}>{groupe ? DESCRIPTIONS[groupe] : "Documents des papes, des conciles et de la Curie ; écrits des papes et des saints."}</p></div>
        <form className="champ" style={{ minWidth: 280, margin: 0 }} role="search">
          {groupe && <input type="hidden" name="groupe" value={groupe} />}
          <Search size={16} aria-hidden />
          <input name="q" defaultValue={p.q} placeholder={groupe ? `Chercher dans ${groupe.toLowerCase()}` : "Chercher une collection"} aria-label="Chercher une collection" />
        </form>
      </div>
      <Puces base="/magistere" params={{ groupe: p.groupe, q: p.q }} nom="groupe" options={[{ valeur: "", libelle: "Tout" }, ...groupes.map((g) => ({ valeur: g, libelle: g }))]} />
      {!r.ok ? <Erreur message={r.erreur} /> : groupe ? (
        <section className="carte">
          {r.v.collections.filter((c) => c.groupe === groupe && filtre(c)).map((c) => (
            <Link key={c.id} className="ligne" href={`/magistere/${c.id}`}><div className="corps"><strong>{c.nom}</strong></div><span className="fin">{c.nombre}</span><ChevronRight size={16} className="meta" aria-hidden /></Link>
          ))}
          {r.v.collections.filter((c) => c.groupe === groupe && filtre(c)).length === 0 && <p className="vide">Aucune collection ne correspond.</p>}
        </section>
      ) : (
        <div className="grille" style={{ "--cols": 3 } as React.CSSProperties}>
          {groupes.map((g) => {
            const liste = r.v.collections.filter((c) => c.groupe === g && filtre(c));
            if (!liste.length) return null;
            const total = liste.reduce((a, c) => a + c.nombre, 0);
            return (
              <section className="carte" key={g}>
                <div className="kpi-tete"><h2 style={{ margin: 0 }}>{g}</h2><span className="meta">{compte(total, "document")}</span></div>
                <p className="meta">{DESCRIPTIONS[g]}</p>
                {liste.slice(0, 8).map((c) => (
                  <Link key={c.id} className="ligne" href={`/magistere/${c.id}`}><div className="corps"><strong>{c.nom}</strong></div><span className="fin">{c.nombre}</span></Link>
                ))}
                {liste.length > 8 && <Link className="bouton secondaire plein" style={{ marginTop: 10 }} href={`/magistere?groupe=${encodeURIComponent(g)}`}>Voir les {liste.length} collections <ChevronRight size={15} aria-hidden /></Link>}
              </section>
            );
          })}
        </div>
      )}
    </>
  );
}
