import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { Plus } from "lucide-react";
import { admin, essayer, NOMS_RESSOURCES, NOMS_ZONES, RESSOURCES, ZONES } from "@/lib/api";
import { titreDeCle } from "@/lib/cles";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";

interface Liste {
  zone: string;
  ressource: string;
  nombre: number;
  page: number;
  pages: number;
  textes: { cle: string; correction: "valide" | "brouillon" | "masque" | null }[];
}

export default async function PageTextes({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireDroit("textes");
  const p = await searchParams;
  const zone = p.zone ?? "romain";
  const ressource = p.ressource ?? "messes";
  const qs = new URLSearchParams({ zone, ressource, ...(p.q ? { q: p.q } : {}), ...(p.filtre ? { filtre: p.filtre } : {}), page: p.page ?? "1" });
  const r = await essayer(() => admin<Liste>(`/textes?${qs}`));
  const params = { zone, ressource, q: p.q, filtre: p.filtre };
  return (
    <>
      <div className="titre-page">
        <h1>Textes</h1>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span className="meta">{r.ok ? `${r.v.nombre.toLocaleString("fr-FR")} textes · ${NOMS_RESSOURCES[ressource]} · zone ${NOMS_ZONES[zone]}` : "Textes par clé"}</span>
          <Link className="bouton" href={`/textes/nouveau?zone=${zone}&ressource=${ressource}`}><Plus size={16} aria-hidden /> Nouveau texte</Link>
        </div>
      </div>
      <Puces base="/textes" params={params} nom="zone" options={ZONES.map((z) => ({ valeur: z, libelle: NOMS_ZONES[z]! }))} />
      <Puces base="/textes" params={params} nom="ressource" options={RESSOURCES.map((x) => ({ valeur: x, libelle: NOMS_RESSOURCES[x]! }))} />
      <Puces base="/textes" params={params} nom="filtre" options={[{ valeur: "", libelle: "Tous" }, { valeur: "corriges", libelle: "Corrigés" }, { valeur: "brouillons", libelle: "Brouillons" }, { valeur: "masques", libelle: "Masqués" }]} />
      {p.q && <p className="meta">Recherche : « {p.q} » — <Link href={`/textes?zone=${zone}&ressource=${ressource}`} style={{ textDecoration: "underline" }}>effacer</Link></p>}
      {!r.ok ? (
        <Erreur message={r.erreur} />
      ) : (
        <section className="carte">
          {r.v.textes.length === 0 ? (
            <p className="vide">Aucun texte.</p>
          ) : (
            <table className="tableau">
              <thead><tr><th>Clé</th><th>Titre</th><th>Type</th><th>Source</th><th>Statut</th></tr></thead>
              <tbody>
                {r.v.textes.map((t) => {
                  const href = `/textes/${zone}/${ressource}/${t.cle}`;
                  return (
                    <tr key={t.cle}>
                      <td><Link href={href}><code>{t.cle}</code></Link></td>
                      <td><Link href={href}>{titreDeCle(t.cle)}</Link></td>
                      <td>{NOMS_RESSOURCES[ressource]}</td>
                      <td>AELF</td>
                      <td>{t.correction === "valide" ? <span className="etat ok">Corrigé</span> : t.correction === "brouillon" ? <span className="etat attente">Brouillon</span> : t.correction === "masque" ? <span className="origine supprime">Masqué</span> : <span className="etat neutre">AELF</span>}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          )}
          {r.v.pages > 1 && (
            <nav className="pagination" aria-label="Pages">
              {r.v.page > 1 && <Link className="bouton secondaire" href={`/textes?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(r.v.page - 1) })}`}>Précédente</Link>}
              <span>Page {r.v.page} sur {r.v.pages}</span>
              {r.v.page < r.v.pages && <Link className="bouton secondaire" href={`/textes?${new URLSearchParams({ ...Object.fromEntries(qs), page: String(r.v.page + 1) })}`}>Suivante</Link>}
            </nav>
          )}
        </section>
      )}
    </>
  );
}
