"use client";

import { useMemo, useState, useTransition } from "react";
import { Check, Plus, Save, Trash2, X } from "lucide-react";
import { effacerAnnexes, enregistrerAnnexes, type Annexes } from "@/app/(console)/messe/actions";
import { Confirmation } from "./Confirmation";
import { annoncer } from "./Toasts";

const vide = (a: Annexes | null): Annexes => ({
  commentaire: a?.commentaire ?? null,
  priereUniverselle: a?.priereUniverselle ?? null,
  publie: a?.publie ?? false,
});

/** Rédaction du commentaire des textes et de la prière universelle d'un jour, avec aperçu fidèle. */
export function EditeurAnnexes({ date, initial }: { date: string; initial: Annexes | null }) {
  const depart = vide(initial);
  const [titre, setTitre] = useState(depart.commentaire?.titre ?? "");
  const [texte, setTexte] = useState(depart.commentaire?.texte ?? "");
  const [auteur, setAuteur] = useState(depart.commentaire?.auteur ?? "");
  const [introduction, setIntroduction] = useState(depart.priereUniverselle?.introduction ?? "");
  const [refrain, setRefrain] = useState(depart.priereUniverselle?.refrain ?? "Seigneur, écoute-nous ; Seigneur, exauce-nous.");
  const [intentions, setIntentions] = useState<string[]>(depart.priereUniverselle?.intentions?.length ? depart.priereUniverselle.intentions : ["", "", "", ""]);
  const [conclusion, setConclusion] = useState(depart.priereUniverselle?.conclusion ?? "");
  const [publie, setPublie] = useState(depart.publie);
  const [encours, demarrer] = useTransition();
  const [confirmer, setConfirmer] = useState(false);

  const donnees = (publier: boolean): Annexes => ({
    commentaire: texte.trim() ? { titre: titre.trim() || undefined, texte: texte.trim(), auteur: auteur.trim() || undefined } : null,
    priereUniverselle: intentions.some((i) => i.trim())
      ? { introduction: introduction.trim() || undefined, refrain: refrain.trim() || undefined, intentions: intentions.map((i) => i.trim()).filter(Boolean), conclusion: conclusion.trim() || undefined }
      : null,
    publie: publier,
  });
  const modifie = useMemo(() => JSON.stringify(donnees(publie)) !== JSON.stringify(vide(initial)), [titre, texte, auteur, introduction, refrain, intentions, conclusion, publie, initial]); // eslint-disable-line react-hooks/exhaustive-deps

  const envoyer = (publier: boolean) =>
    demarrer(async () => {
      const r = await enregistrerAnnexes(date, donnees(publier));
      if (r.ok) {
        setPublie(publier);
        annoncer("ok", r.ok);
      } else annoncer("erreur", r.erreur ?? "Erreur");
    });

  const paragraphes = texte.split(/\n\s*\n/).map((p) => p.trim()).filter(Boolean);
  return (
    <div className="deux-colonnes">
      <div>
        <section className="carte">
          <h2>Commentaire des textes</h2>
          <p className="meta">Une méditation fidèle à l&apos;Écriture, à la Tradition et au Magistère. Paragraphes séparés par une ligne vide.</p>
          <label className="etiquette" htmlFor="titre">Titre</label>
          <input id="titre" className="zone" value={titre} onChange={(e) => setTitre(e.target.value)} placeholder="Ex. : Préparez le chemin du Seigneur" />
          <label className="etiquette" htmlFor="texte">Texte</label>
          <textarea id="texte" className="zone" style={{ minHeight: 280 }} value={texte} onChange={(e) => setTexte(e.target.value)} />
          <label className="etiquette" htmlFor="auteur">Signature</label>
          <input id="auteur" className="zone" value={auteur} onChange={(e) => setAuteur(e.target.value)} placeholder="Ex. : P. Jean Dupont, prêtre du diocèse de Douala" />
        </section>
        <section className="carte" style={{ marginTop: 16 }}>
          <h2>Prière universelle</h2>
          <label className="etiquette" htmlFor="intro">Invitation du célébrant</label>
          <textarea id="intro" className="zone" value={introduction} onChange={(e) => setIntroduction(e.target.value)} />
          <label className="etiquette" htmlFor="refrain">Refrain de l&apos;assemblée</label>
          <input id="refrain" className="zone" value={refrain} onChange={(e) => setRefrain(e.target.value)} />
          <p className="meta" style={{ marginTop: 10 }}>Dans l&apos;ordre habituel : l&apos;Église, le monde, ceux qui souffrent, la communauté locale.</p>
          {intentions.map((v, i) => (
            <div key={i} style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
              <textarea aria-label={`Intention ${i + 1}`} className="zone" style={{ minHeight: 64 }} value={v} onChange={(e) => setIntentions((l) => l.map((x, j) => (j === i ? e.target.value : x)))} placeholder={["Pour l'Église…", "Pour le monde…", "Pour ceux qui souffrent…", "Pour notre communauté…"][i] ?? "Intention…"} />
              {intentions.length > 1 && (
                <button type="button" className="bouton secondaire" title="Retirer" aria-label={`Retirer l'intention ${i + 1}`} onClick={() => setIntentions((l) => l.filter((_, j) => j !== i))}>
                  <X size={15} aria-hidden />
                </button>
              )}
            </div>
          ))}
          {intentions.length < 12 && (
            <button type="button" className="bouton secondaire" onClick={() => setIntentions((l) => [...l, ""])}>
              <Plus size={15} aria-hidden /> Ajouter une intention
            </button>
          )}
          <label className="etiquette" htmlFor="conclusion">Oraison de conclusion</label>
          <textarea id="conclusion" className="zone" value={conclusion} onChange={(e) => setConclusion(e.target.value)} />
        </section>
      </div>
      <aside className="collant">
        <section className="carte">
          <h2>Aperçu</h2>
          <p className="meta">{publie ? "Publié : visible dans l'application." : "Non publié : rien n'est visible dans l'application."}</p>
          <div className="apercu-annexes">
            {paragraphes.length > 0 && (
              <>
                {titre && <h3>{titre}</h3>}
                {paragraphes.slice(0, 3).map((p, i) => <p key={i}>{p}</p>)}
                {paragraphes.length > 3 && <p className="meta">… {paragraphes.length - 3} autres paragraphes</p>}
                {auteur && <p className="signature">— {auteur}</p>}
              </>
            )}
            {intentions.some((i) => i.trim()) && (
              <>
                <h3>Prière universelle</h3>
                {introduction && <p><em>{introduction}</em></p>}
                <ol>{intentions.filter((i) => i.trim()).map((i, k) => <li key={k}>{i}{refrain && <span className="refrain"> — {refrain}</span>}</li>)}</ol>
                {conclusion && <p><em>{conclusion}</em></p>}
              </>
            )}
            {!paragraphes.length && !intentions.some((i) => i.trim()) && <p className="meta">Rien à afficher pour l&apos;instant.</p>}
          </div>
          <button className="bouton secondaire plein" style={{ marginTop: 12 }} disabled={encours} onClick={() => envoyer(false)}>
            <Save size={16} strokeWidth={1.75} aria-hidden /> {publie ? "Dépublier et garder en brouillon" : "Enregistrer le brouillon"}
          </button>
          <button className="bouton plein" style={{ marginTop: 8 }} disabled={encours} onClick={() => envoyer(true)}>
            <Check size={16} strokeWidth={2} aria-hidden /> {publie ? "Mettre à jour la publication" : "Relu : publier"}
          </button>
          {initial && (
            <button className="bouton danger plein" style={{ marginTop: 8 }} disabled={encours} onClick={() => setConfirmer(true)}>
              <Trash2 size={16} strokeWidth={1.75} aria-hidden /> Tout effacer pour ce jour
            </button>
          )}
          {modifie && <p className="meta" style={{ marginTop: 10 }}>Modifications non enregistrées.</p>}
        </section>
      </aside>
      <Confirmation
        ouverte={confirmer}
        danger
        message="Effacer le commentaire et la prière universelle de ce jour ?"
        onNon={() => setConfirmer(false)}
        onOui={() => {
          setConfirmer(false);
          demarrer(async () => {
            const r = await effacerAnnexes(date);
            annoncer(r.ok ? "ok" : "erreur", r.ok ?? r.erreur ?? "Erreur");
            if (r.ok) window.location.reload();
          });
        }}
      />
    </div>
  );
}
