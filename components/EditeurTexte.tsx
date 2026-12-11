"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, EyeOff, RotateCcw, Save } from "lucide-react";
import { libelle } from "@/lib/cles";
import { annulerCorrection, enregistrerTexte, masquerTexte, type Resultat } from "@/app/(console)/textes/actions";

type Json = string | number | boolean | null | Json[] | { [k: string]: Json };
type Chemin = (string | number)[];

/** Nettoyage minimal pour l'aperçu : retire scripts, styles, cadres et attributs d'événements. */
function propre(html: string): string {
  if (typeof window === "undefined") return "";
  const doc = new DOMParser().parseFromString(`<div>${html}</div>`, "text/html");
  doc.querySelectorAll("script, style, iframe, object, embed, link, meta").forEach((n) => n.remove());
  doc.querySelectorAll("*").forEach((n) => {
    for (const a of [...n.attributes]) if (a.name.startsWith("on") || /^\s*javascript:/i.test(a.value)) n.removeAttribute(a.name);
  });
  return doc.body.firstElementChild?.innerHTML ?? "";
}

function modifier(racine: Json, chemin: Chemin, valeur: string): Json {
  if (chemin.length === 0) return valeur;
  const [tete, ...reste] = chemin;
  if (Array.isArray(racine)) return racine.map((x, i) => (i === tete ? modifier(x, reste, valeur) : x));
  if (racine && typeof racine === "object") return { ...racine, [tete as string]: modifier((racine as Record<string, Json>)[tete as string] ?? null, reste, valeur) };
  return racine;
}

const LONG = /contenu|texte|hymne|intercession|oraison|repons|pericope|introduction|antienne|benediction|notre_pere/;

/** Champs d'un nœud : chaînes éditables ; objets et listes en sections. */
function Noeud({ v, chemin, nom, onChange, profondeur }: { v: Json; chemin: Chemin; nom: string; onChange: (c: Chemin, s: string) => void; profondeur: number }) {
  if (typeof v === "string" || v === null) {
    if (v === null) return null;
    const id = chemin.join(".");
    const long = LONG.test(nom) || v.length > 90;
    return (
      <div>
        <label className="etiquette" htmlFor={id}>{libelle(nom)}</label>
        {long ? (
          <textarea id={id} className="zone" value={v} rows={Math.min(14, Math.max(3, Math.ceil(v.length / 90)))} onChange={(e) => onChange(chemin, e.target.value)} />
        ) : (
          <input id={id} className="zone" value={v} onChange={(e) => onChange(chemin, e.target.value)} />
        )}
      </div>
    );
  }
  if (typeof v !== "object") return null;
  const entrees: [string, Json][] = Array.isArray(v) ? v.map((x, i) => [String(i), x]) : Object.entries(v);
  const titre =
    !Array.isArray(v) && typeof (v as Record<string, Json>).type === "string"
      ? libelle((v as Record<string, Json>).type as string)
      : !Array.isArray(v) && typeof (v as Record<string, Json>).nom === "string"
        ? ((v as Record<string, Json>).nom as string)
        : Array.isArray(v) || /^\d+$/.test(nom)
          ? null
          : libelle(nom);
  const contenu = entrees
    .filter(([k]) => k !== "type")
    .map(([k, x]) => <Noeud key={k} v={x} chemin={[...chemin, Array.isArray(v) ? Number(k) : k]} nom={k} onChange={onChange} profondeur={profondeur + 1} />);
  if (!titre) return <>{contenu}</>;
  const H = profondeur <= 1 ? "h2" : "h3";
  return (
    <section style={{ marginTop: 14 }}>
      <H>{titre}</H>
      {contenu}
    </section>
  );
}

/** Aperçu des lectures (messe) ou des parties de l'office, comme dans l'appli. */
function Apercu({ v }: { v: Json }) {
  const blocs: { type?: string; titre?: string; ref?: string; texte: string }[] = [];
  const parcourir = (n: Json, nom: string) => {
    if (!n || typeof n !== "object") return;
    if (!Array.isArray(n)) {
      const o = n as Record<string, Json>;
      const texte = (o.contenu ?? o.texte) as Json;
      if (typeof texte === "string") {
        blocs.push({ type: libelle((o.type as string) ?? nom), titre: (o.titre as string) ?? undefined, ref: ((o.ref ?? o.reference) as string) ?? undefined, texte });
        return;
      }
      for (const [k, x] of Object.entries(o)) {
        if (typeof x === "string" && x.length > 40 && k !== "nom") blocs.push({ type: libelle(k), texte: x });
        else parcourir(x, k);
      }
    } else n.forEach((x) => parcourir(x, nom));
  };
  parcourir(v, "");
  return (
    <div className="apercu">
      <span className="logo-liturgique" style={{ width: 96, marginBottom: 8 }} role="img" aria-label="Lux Lectio" />
      {blocs.slice(0, 12).map((b, i) => (
        <div className="bloc" key={i}>
          <div className="type">{b.type}</div>
          {b.titre && <h4>{b.titre}</h4>}
          {b.ref && <div className="ref">{b.ref}</div>}
          <div className="texte" dangerouslySetInnerHTML={{ __html: propre(b.texte) }} />
        </div>
      ))}
      {blocs.length > 12 && <p className="meta">… et {blocs.length - 12} autres parties</p>}
    </div>
  );
}

export function EditeurTexte({ zone, ressource, cle, initial, aUneCorrection, peutMasquer = false }: { zone: string; ressource: string; cle: string; initial: Json; aUneCorrection: boolean; peutMasquer?: boolean }) {
  const [contenu, setContenu] = useState<Json>(initial);
  const [note, setNote] = useState("");
  const [resultat, setResultat] = useState<Resultat>({});
  const [encours, demarrer] = useTransition();
  const modifie = useMemo(() => JSON.stringify(contenu) !== JSON.stringify(initial), [contenu, initial]);
  const changer = (c: Chemin, s: string) => setContenu((x) => modifier(x, c, s));
  const envoyer = (statut: "brouillon" | "valide") => demarrer(async () => setResultat(await enregistrerTexte(zone, ressource, cle, contenu, statut, note || undefined)));
  const annuler = () => {
    if (!confirm("Annuler la correction et revenir au texte AELF ?")) return;
    demarrer(async () => setResultat(await annulerCorrection(zone, ressource, cle)));
  };
  return (
    <div className="deux-colonnes">
      <section className="carte">
        <Noeud v={contenu} chemin={[]} nom="" onChange={changer} profondeur={0} />
        <label className="etiquette" htmlFor="note">Note (raison de la correction)</label>
        <input id="note" className="zone" value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. : coquille dans le verset 3" />
      </section>
      <aside className="collant">
        <section className="carte">
          <h2>Aperçu en direct</h2>
          <Apercu v={contenu} />
          <button className="bouton secondaire plein" style={{ marginTop: 12 }} disabled={encours} onClick={() => envoyer("brouillon")}>
            <Save size={16} strokeWidth={1.75} aria-hidden /> Enregistrer le brouillon
          </button>
          <button className="bouton plein" style={{ marginTop: 8 }} disabled={encours} onClick={() => envoyer("valide")}>
            <Check size={16} strokeWidth={2} aria-hidden /> Valider
          </button>
          {aUneCorrection && (
            <button className="bouton danger plein" style={{ marginTop: 8 }} disabled={encours} onClick={annuler}>
              <RotateCcw size={16} strokeWidth={1.75} aria-hidden /> Revenir au texte AELF
            </button>
          )}
          {peutMasquer && (
            <button className="bouton danger plein" style={{ marginTop: 8 }} disabled={encours} onClick={() => { if (confirm("Masquer ce texte ? L'API ne le servira plus (réversible).")) demarrer(async () => setResultat(await masquerTexte(zone, ressource, cle))); }}>
              <EyeOff size={16} strokeWidth={1.75} aria-hidden /> Masquer ce texte
            </button>
          )}
          {modifie && !resultat.ok && <p className="meta" style={{ marginTop: 10 }}>Modifications non enregistrées.</p>}
          {resultat.ok && <p className="avis ok" style={{ marginTop: 10 }}>{resultat.ok}</p>}
          {resultat.erreur && <p className="avis erreur" style={{ marginTop: 10 }}>{resultat.erreur}</p>}
        </section>
      </aside>
    </div>
  );
}
