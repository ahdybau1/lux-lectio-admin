import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { admin, essayer, NOMS_RESSOURCES, NOMS_ZONES } from "@/lib/api";
import { titreDeCle } from "@/lib/cles";
import { Erreur } from "@/components/Erreur";
import { EditeurTexte } from "@/components/EditeurTexte";

interface Detail {
  original: { contenu: unknown; source: string; dates?: string[]; superposition?: boolean } | null;
  correction: { contenu: unknown; statut: string; modifie: string; auteur: string; note?: string } | null;
}
interface Conflit { versions: { empreinte: string; dates: string[]; contenu?: unknown }[] }

export default async function PageEdition({ params, searchParams }: { params: Promise<{ zone: string; ressource: string; cle: string }>; searchParams: Promise<{ version?: string; nouveau?: string; modele?: string }> }) {
  await requireDroit("textes");
  const { zone, ressource, cle } = await params;
  const { version, nouveau, modele } = await searchParams;
  let r = await essayer(() => admin<Detail>(`/textes/${zone}/${ressource}/${cle}`));
  if (!r.ok && nouveau) {
    // Texte nouveau : vide, ou copié d'un modèle.
    const m = modele ? await essayer(() => admin<Detail>(`/textes/${zone}/${ressource}/${modele}`)) : null;
    const contenu = m?.ok ? (m.v.correction?.contenu ?? m.v.original?.contenu) : ressource === "messes" ? { messes: [{ nom: "Messe", lectures: [{ type: "lecture_1", titre: "", ref: "", intro_lue: "", contenu: "" }, { type: "psaume", ref: "", refrain_psalmique: "", contenu: "" }, { type: "evangile", titre: "", ref: "", verset_evangile: "", contenu: "" }] }] } : { [ressource]: { introduction: "", hymne: "", antienne_1: "", psaume_1: { reference: "", texte: "" }, pericope: { reference: "", texte: "" }, repons: "", intercession: "", oraison: "" } };
    r = { ok: true, v: { original: { contenu, source: "Lux Lectio" }, correction: null } };
  }
  let depuis: string | null = null;
  let initial: unknown = r.ok ? (r.v.correction?.contenu ?? r.v.original?.contenu) : null;
  if (r.ok && version) {
    const k = await essayer(() => admin<Conflit>(`/conflits/${zone}/${ressource}/${cle}`));
    const v = k.ok ? k.v.versions.find((x) => x.empreinte === version) : undefined;
    if (v?.contenu) {
      initial = v.contenu;
      depuis = v.dates.at(-1) ?? null;
    }
  }
  return (
    <>
      <div className="titre-page">
        <div>
          <h1>Édition d&apos;un texte</h1>
          <p className="meta" style={{ margin: "6px 0 0" }}>{titreDeCle(cle)} · {NOMS_RESSOURCES[ressource]} · zone {NOMS_ZONES[zone] ?? zone}</p>
        </div>
        <span className="meta"><Link href={`/textes?zone=${zone}&ressource=${ressource}`}>Textes</Link> / <code>{cle}</code></span>
      </div>
      {!r.ok ? (
        <Erreur message={r.erreur} />
      ) : (
        <>
          {r.v.correction && (
            <p className={`avis ${r.v.correction.statut === "valide" ? "ok" : "info"}`}>
              {r.v.correction.statut === "valide" ? "Version corrigée, servie par l'API" : "Brouillon"} — modifié le {new Date(r.v.correction.modifie).toLocaleString("fr-FR", { dateStyle: "long", timeStyle: "short" })} par {r.v.correction.auteur}
              {r.v.correction.note ? ` · « ${r.v.correction.note} »` : ""}
            </p>
          )}
          {depuis && <p className="avis info">Variante créée à partir de la version AELF du {new Date(depuis).toLocaleDateString("fr-FR", { dateStyle: "long" })}.</p>}
          {r.v.original?.superposition && <p className="avis info">Ce texte complète la férie : seules ses parties propres changent selon les années.</p>}
          {nouveau && <p className="avis info">Nouveau texte : il sera servi par l&apos;API dès que vous le validez.</p>}
          {r.v.correction?.statut === "masque" && <p className="avis erreur">Ce texte est masqué : l&apos;API ne le sert plus. « Revenir au texte AELF » le rétablit.</p>}
          <EditeurTexte zone={zone} ressource={ressource} cle={cle} initial={initial as never} aUneCorrection={!!r.v.correction} peutMasquer={!!r.v.original && !nouveau && r.v.correction?.statut !== "masque"} />
          <section className="carte" style={{ marginTop: 10 }}>
            <div className="grille" style={{ "--cols": 3, marginBottom: 0 } as React.CSSProperties}>
              <div><label className="etiquette">Source</label>{r.v.original?.source ?? "Lux Lectio"}</div>
              <div><label className="etiquette">Années où l&apos;AELF l&apos;a publié</label>{r.v.original?.dates?.length ? [...new Set(r.v.original.dates.map((d) => d.slice(0, 4)))].join(", ") : "—"}</div>
              <div><label className="etiquette">Droits</label>© AELF — usage sous accord</div>
            </div>
          </section>
        </>
      )}
    </>
  );
}
