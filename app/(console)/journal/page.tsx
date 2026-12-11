import Link from "next/link";
import { Download, Search } from "lucide-react";
import { requireDroit } from "@/lib/auth";
import { compte } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";
import { chargerJournal, filtrerJournal } from "@/lib/journal";

const PAR_PAGE = 50;

export default async function PageJournal({ searchParams }: { searchParams: Promise<{ ou?: string; q?: string; par?: string; page?: string }> }) {
  const moi = await requireDroit("journal");
  const p = await searchParams;
  const { lignes, erreurs } = await chargerJournal(moi);
  const filtrees = filtrerJournal(lignes, p);
  const auteurs = [...new Set(lignes.map((l) => l.par).filter(Boolean))].sort();
  const page = Math.max(1, Number(p.page) || 1);
  const pages = Math.max(1, Math.ceil(filtrees.length / PAR_PAGE));
  const visibles = filtrees.slice((page - 1) * PAR_PAGE, page * PAR_PAGE);
  const qs = (extra: Record<string, string | undefined>) => new URLSearchParams(Object.entries({ ou: p.ou, q: p.q, par: p.par, ...extra }).filter(([, v]) => v) as [string, string][]).toString();
  return (
    <>
      <div className="titre-page">
        <div><h1>Journal</h1><p className="meta" style={{ margin: "8px 0 0" }}>Toutes les actions faites dans la console · {compte(filtrees.length, "entrée")}</p></div>
        <a className="bouton secondaire" href={`/journal/export?${qs({})}`}><Download size={16} aria-hidden /> Exporter (CSV)</a>
      </div>
      {erreurs.map((e) => <Erreur key={e} message={e} />)}
      <div className="barre-actions">
        <Puces base="/journal" params={{ ou: p.ou, q: p.q, par: p.par }} nom="ou" options={[{ valeur: "", libelle: "Tout" }, { valeur: "Contenus", libelle: "Textes et contenus" }, { valeur: "Base", libelle: "Comptes et communauté" }]} />
      </div>
      <form className="barre-actions" role="search">
        {p.ou && <input type="hidden" name="ou" value={p.ou} />}
        <label className="champ" style={{ minWidth: 320, margin: 0 }}><Search size={16} aria-hidden /><input name="q" defaultValue={p.q} placeholder="Action, objet, auteur…" aria-label="Filtrer le journal" /></label>
        {auteurs.length > 1 && (
          <select name="par" defaultValue={p.par ?? ""} className="zone" style={{ width: 260 }} aria-label="Auteur">
            <option value="">Tous les auteurs</option>
            {auteurs.map((a) => <option key={a} value={a}>{a}</option>)}
          </select>
        )}
        <button type="submit" className="bouton secondaire">Filtrer</button>
      </form>
      <section className="carte">
        {visibles.length === 0 ? <p className="vide">Aucune action ne correspond.</p> : (
          <table className="tableau">
            <thead><tr><th>Date</th><th>Action</th><th>Objet</th><th>Où</th><th>Par</th></tr></thead>
            <tbody>{visibles.map((l, i) => (
              <tr key={i}>
                <td style={{ whiteSpace: "nowrap" }}>{new Date(l.date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
                <td><strong>{l.action}</strong></td>
                <td>{l.lien ? <Link href={l.lien}><code>{l.cible}</code></Link> : <code>{l.cible}</code>}</td>
                <td><span className={`etat ${l.ou === "Contenus" ? "neutre" : "attente"}`}>{l.ou === "Contenus" ? "Contenus" : "Base"}</span></td>
                <td className="meta">{l.par}</td>
              </tr>
            ))}</tbody>
          </table>
        )}
        {pages > 1 && (
          <div className="pagination">
            {page > 1 && <Link href={`/journal?${qs({ page: String(page - 1) })}`}>Précédent</Link>}
            <span className="meta">Page {page} sur {pages}</span>
            {page < pages && <Link href={`/journal?${qs({ page: String(page + 1) })}`}>Suivant</Link>}
          </div>
        )}
      </section>
    </>
  );
}
