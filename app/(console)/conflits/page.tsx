import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { ChevronRight, CircleCheck } from "lucide-react";
import { admin, essayer, NOMS_RESSOURCES, NOMS_ZONES, ZONES } from "@/lib/api";
import { titreDeCle } from "@/lib/cles";
import { comparer, diffLignes, diffMots } from "@/lib/comparer";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";
import { garderVersion } from "./actions";

interface Element { zone: string; ressource: string; cle: string; versions: { empreinte: string; dates: string[] }[]; retenue: string; resolu: boolean }
interface Detail { versions: { empreinte: string; dates: string[]; contenu?: unknown }[]; retenue: string; correction: { versionChoisie?: string; statut: string; modifie: string; origine: string } | null }

const date = (d?: string) => (d ? new Date(d).toLocaleDateString("fr-FR", { day: "numeric", month: "short", year: "numeric" }) : "—");

export default async function PageConflits({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireDroit("conflits");
  const p = await searchParams;
  const statut = p.statut ?? "ouverts";
  const qs = new URLSearchParams({ ...(p.zone ? { zone: p.zone } : {}), statut });
  const r = await essayer(() => admin<{ nombre: number; conflits: Element[] }>(`/conflits?${qs}`));
  const params = { zone: p.zone, statut };
  const choisi = r.ok ? (r.v.conflits.find((k) => `${k.zone}/${k.ressource}/${k.cle}` === p.k) ?? r.v.conflits[0]) : undefined;
  const detail = choisi ? await essayer(() => admin<Detail>(`/conflits/${choisi.zone}/${choisi.ressource}/${choisi.cle}`)) : null;
  const lien = (k: Element) => `/conflits?${new URLSearchParams({ ...(p.zone ? { zone: p.zone } : {}), statut, k: `${k.zone}/${k.ressource}/${k.cle}` })}`;

  return (
    <>
      <div className="titre-page">
        <h1>Conflits AELF</h1>
        <span className="meta">{r.ok ? `${r.v.conflits.length} conflit${r.v.conflits.length > 1 ? "s" : ""}` : ""}</span>
      </div>
      <p className="meta" style={{ maxWidth: 760 }}>
        L&apos;AELF a publié des versions différentes d&apos;un même texte selon les années (corrections, nouvelles traductions). La plus récente est servie par défaut ; choisissez ici celle à garder.
      </p>
      <Puces base="/conflits" params={params} nom="statut" options={[{ valeur: "ouverts", libelle: "À résoudre" }, { valeur: "tous", libelle: "Tous" }]} />
      <Puces base="/conflits" params={params} nom="zone" options={[{ valeur: "", libelle: "Toutes les zones" }, ...ZONES.map((z) => ({ valeur: z, libelle: NOMS_ZONES[z]! }))]} />
      {!r.ok ? (
        <Erreur message={r.erreur} />
      ) : r.v.conflits.length === 0 ? (
        <section className="carte"><p className="vide">Aucun conflit à résoudre.</p></section>
      ) : (
        <div className="liste-gauche">
          <section className="carte" style={{ maxHeight: "75vh", overflow: "auto" }}>
            <h2>Textes en conflit</h2>
            {r.v.conflits.map((k) => (
              <Link key={`${k.zone}/${k.ressource}/${k.cle}`} href={lien(k)} className="element-liste" aria-current={choisi === k ? "true" : undefined}>
                <span style={{ minWidth: 0 }}>
                  <strong>{k.cle}</strong>
                  <span className="meta">{NOMS_RESSOURCES[k.ressource]} · {NOMS_ZONES[k.zone]} · {k.versions.length} versions</span>
                </span>
                {k.resolu ? <CircleCheck size={16} color="#2e5e3e" aria-label="résolu" /> : <ChevronRight size={16} aria-hidden />}
              </Link>
            ))}
          </section>
          {choisi && detail && (
            <section className="carte">
              <h2>{titreDeCle(choisi.cle)}</h2>
              <p className="meta">{NOMS_RESSOURCES[choisi.ressource]} · zone {NOMS_ZONES[choisi.zone]} · <code>{choisi.cle}</code></p>
              {!detail.ok ? (
                <Erreur message={detail.erreur} />
              ) : (
                <Comparaison k={choisi} d={detail.v} />
              )}
            </section>
          )}
        </div>
      )}
    </>
  );
}

function Comparaison({ k, d }: { k: Element; d: Detail }) {
  const [a, b] = d.versions;
  if (!a || !b) return null;
  const sansTexte = a.contenu === undefined || b.contenu === undefined;
  const parties = sansTexte ? [] : comparer(a.contenu, b.contenu).filter((x) => x.differe);
  const choisie = d.correction?.versionChoisie;
  const versions = [
    { nom: "Version A (plus récente)", v: a, classe: "retire" as const },
    { nom: "Version B", v: b, classe: "ajoute" as const },
  ];
  return (
    <>
      {d.correction && (
        <p className="avis ok">
          {choisie ? `Résolu : version ${choisie === a.empreinte ? "A" : choisie === b.empreinte ? "B" : "choisie"} gardée` : "Résolu par une variante"} le {date(d.correction.modifie)}.
        </p>
      )}
      <div className="grille">
        {versions.map(({ nom, v }) => (
          <div key={v.empreinte} className={`version ${choisie === v.empreinte ? "choisie" : ""}`}>
            <h3 style={{ marginTop: 0 }}>{nom}</h3>
            <p className="meta">Publiée par l&apos;AELF : {v.dates.map((x) => date(x)).join(", ")}</p>
          </div>
        ))}
      </div>
      {sansTexte ? (
        <p className="avis info">Le texte des versions n&apos;est pas dans le rapport de conversion. Reconvertissez l&apos;archive AELF avec la dernière version de l&apos;API pour comparer ici.</p>
      ) : parties.length === 0 ? (
        <p className="avis info">Les versions ne diffèrent que par la mise en forme (ponctuation, espaces) : vous pouvez garder la plus récente.</p>
      ) : (
        <>
          <h3>{parties.length} partie{parties.length > 1 ? "s" : ""} différente{parties.length > 1 ? "s" : ""}</h3>
          {parties.slice(0, 20).map((x) => (
            <div key={x.chemin} style={{ marginBottom: 12 }}>
              <div className="etiquette">{x.libelle}</div>
              <Differences a={x.a} b={x.b} />
            </div>
          ))}
          {parties.length > 20 && <p className="meta">… et {parties.length - 20} autres parties.</p>}
        </>
      )}
      <div className="actions">
        {[a, b].map((v, i) => (
          <form key={v.empreinte} action={garderVersion}>
            {Object.entries({ zone: k.zone, ressource: k.ressource, cle: k.cle, empreinte: v.empreinte }).map(([n, val]) => <input key={n} type="hidden" name={n} value={val} />)}
            <button type="submit" className={`bouton plein ${i === 0 ? "" : "secondaire"}`} disabled={sansTexte}>Garder la version {i === 0 ? "A" : "B"}</button>
          </form>
        ))}
        <Link className="bouton secondaire" href={`/textes/${k.zone}/${k.ressource}/${k.cle}?version=${a.empreinte}`}>Créer une variante</Link>
      </div>
    </>
  );
}

function Mots({ m, classe }: { m: { t: string; d: boolean }[]; classe: string }) {
  return <>{m.map((w, i) => (w.d && w.t.trim() ? <mark key={i} className={classe}>{w.t}</mark> : <span key={i}>{w.t}</span>))}</>;
}

function Differences({ a, b }: { a: string; b: string }) {
  const lignes = diffLignes(a, b);
  return (
    <div className="grille" style={{ marginBottom: 0, rowGap: 4 }}>
      {lignes.map((l, i) => {
        if (l.type === "saut") return <div key={i} className="meta" style={{ gridColumn: "1 / -1", textAlign: "center" }}>… {l.n} ligne{l.n > 1 ? "s" : ""} identique{l.n > 1 ? "s" : ""} …</div>;
        if (l.type === "pareil") return [<div key={`${i}a`} className="diff-ligne pareil">{l.a}</div>, <div key={`${i}b`} className="diff-ligne pareil">{l.a}</div>];
        if (l.type === "change") {
          const m = diffMots(l.a, l.b);
          return [<div key={`${i}a`} className="diff-ligne retire"><Mots m={m.a} classe="mot-retire" /></div>, <div key={`${i}b`} className="diff-ligne ajoute"><Mots m={m.b} classe="mot-ajoute" /></div>];
        }
        if (l.type === "retire") return [<div key={`${i}a`} className="diff-ligne retire">{l.a}</div>, <div key={`${i}b`} />];
        return [<div key={`${i}a`} />, <div key={`${i}b`} className="diff-ligne ajoute">{l.b}</div>];
      })}
    </div>
  );
}
