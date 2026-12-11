"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { ChampImage } from "./ChampImage";
import { messageClair } from "./Erreur";

export interface Champ {
  nom: string;
  libelle: string;
  type?: "texte" | "zone" | "grande-zone" | "date" | "datetime" | "case" | "cases" | "liste" | "nombre" | "email" | "url" | "motdepasse" | "image";
  /** Pour type « image » : module (dossier de stockage) ; apercu : image actuelle. */
  dossier?: string;
  apercu?: string;
  options?: { valeur: string; libelle: string }[];
  aide?: string;
  requis?: boolean;
  largeur?: "pleine" | "demi";
}

export interface Resultat {
  ok?: string;
  erreur?: string;
}

type Action = (etat: Resultat, donnees: FormData) => Promise<Resultat>;

/** Formulaire générique de la console : champs décrits, action serveur, message de retour. */
export function FormulaireFiche({ champs, valeurs, action, bouton = "Enregistrer", cache }: { champs: Champ[]; valeurs: Record<string, unknown>; action: Action; bouton?: string; cache?: Record<string, string> }) {
  const [etat, envoyer, encours] = useActionState<Resultat, FormData>(action, {});
  return (
    <form action={envoyer} className="formulaire">
      {cache && Object.entries(cache).map(([k, v]) => <input key={k} type="hidden" name={k} value={v} />)}
      <div className="champs">
        {champs.map((c) => {
          const v = valeurs[c.nom];
          const texte = v === null || v === undefined ? "" : Array.isArray(v) ? v.join(c.nom === "fetes" ? ", " : "\n\n") : String(v);
          const id = `champ-${c.nom}`;
          const pleine = c.largeur === "pleine" || c.type === "zone" || c.type === "grande-zone" || c.type === "cases";
          return (
            <div key={c.nom} style={{ gridColumn: pleine ? "1 / -1" : undefined }}>
              {c.type === "cases" ? (
                <fieldset className="cases">
                  <legend className="etiquette">{c.libelle}</legend>
                  {c.options?.map((o) => (
                    <label key={o.valeur} className="case"><input type="checkbox" name={c.nom} value={o.valeur} defaultChecked={Array.isArray(v) && (v as string[]).includes(o.valeur)} /> {o.libelle}</label>
                  ))}
                </fieldset>
              ) : c.type === "case" ? (
                <label className="case"><input type="checkbox" name={c.nom} defaultChecked={v === true || v === "true"} /> {c.libelle}</label>
              ) : (
                <>
                  <label className="etiquette" htmlFor={id}>{c.libelle}{c.requis ? " *" : ""}</label>
                  {c.type === "zone" || c.type === "grande-zone" ? (
                    <textarea id={id} name={c.nom} className="zone" defaultValue={texte} rows={c.type === "grande-zone" ? 16 : 5} required={c.requis} />
                  ) : c.type === "image" ? (
                    <ChampImage id={id} nom={c.nom} dossier={c.dossier ?? ""} valeur={texte} apercu={c.apercu} />
                  ) : c.type === "liste" ? (
                    <select id={id} name={c.nom} className="zone" defaultValue={texte} required={c.requis}>
                      {!c.requis && <option value="">—</option>}
                      {c.options?.map((o) => <option key={o.valeur} value={o.valeur}>{o.libelle}</option>)}
                    </select>
                  ) : (
                    <input
                      id={id}
                      name={c.nom}
                      className="zone"
                      defaultValue={c.type === "datetime" && texte ? texte.slice(0, 16) : c.type === "date" && texte ? texte.slice(0, 10) : texte}
                      type={c.type === "date" ? "date" : c.type === "datetime" ? "datetime-local" : c.type === "nombre" ? "number" : c.type === "email" ? "email" : c.type === "url" ? "url" : c.type === "motdepasse" ? "password" : "text"}
                      autoComplete={c.type === "motdepasse" ? "new-password" : undefined}
                      required={c.requis}
                    />
                  )}
                </>
              )}
              {c.aide && <div className="meta" style={{ marginTop: 2 }}>{c.aide}</div>}
            </div>
          );
        })}
      </div>
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginTop: 14 }}>
        <button type="submit" className="bouton" disabled={encours}><Save size={16} strokeWidth={1.75} aria-hidden /> {encours ? "Enregistrement…" : bouton}</button>
        {etat.ok && <span className="avis ok" style={{ margin: 0 }}>{etat.ok}</span>}
        {etat.erreur && <span className="avis erreur" style={{ margin: 0 }}>{messageClair(etat.erreur)}</span>}
      </div>
    </form>
  );
}
