"use client";

import { useRef, useState } from "react";
import { FileArchive, LoaderCircle, UploadCloud } from "lucide-react";
import { annoncer } from "./Toasts";

const taille = (o: number) => (o >= 1e9 ? `${(o / 1e9).toFixed(2)} Go` : `${(o / 1e6).toFixed(1)} Mo`);

/** Envoi d'une archive ZIP de données par morceaux, avec barre de progression et reprise d'un morceau raté. */
export function ImportDonnees() {
  const [fichier, setFichier] = useState<File | null>(null);
  const [envoye, setEnvoye] = useState(0);
  const [etat, setEtat] = useState<"pret" | "envoi" | "extraction" | "fini" | "erreur">("pret");
  const [message, setMessage] = useState("");
  const champ = useRef<HTMLInputElement>(null);
  const [survol, setSurvol] = useState(false);

  async function appel(etape: string, init: RequestInit, extra = "") {
    const r = await fetch(`/serveur/envoi?etape=${etape}${extra}`, init);
    const j = await r.json().catch(() => ({}));
    if (!r.ok) throw Object.assign(new Error(j.message ?? `Erreur ${r.status}`), { attendu: j.attendu as number | undefined });
    return j;
  }

  async function envoyer() {
    if (!fichier) return;
    setEtat("envoi"); setEnvoye(0); setMessage("");
    try {
      const { id, morceau } = await appel("debut", { method: "POST", body: JSON.stringify({ taille: fichier.size }) });
      const pas = Math.min(morceau as number, 6 * 1024 * 1024);
      let pos = 0;
      while (pos < fichier.size) {
        const bout = fichier.slice(pos, pos + pas);
        let essais = 0;
        for (;;) {
          try {
            const r = await appel("morceau", { method: "PUT", body: bout }, `&id=${id}&debut=${pos}`);
            pos = r.recu;
            break;
          } catch (e) {
            const attendu = (e as { attendu?: number }).attendu;
            if (attendu !== undefined) { pos = attendu; break; }
            if (++essais >= 4) throw e;
            await new Promise((ok) => setTimeout(ok, 1500 * essais));
          }
        }
        setEnvoye(pos);
      }
      setEtat("extraction");
      await appel("fin", { method: "POST", body: "{}" }, `&id=${id}`);
      // Suivi de l'extraction : l'API redémarre à la fin.
      for (let i = 0; i < 600; i++) {
        await new Promise((ok) => setTimeout(ok, 3000));
        const s = await fetch("/serveur/etat").then((r) => r.json()).catch(() => null);
        const imp = s?.import as { etat: string; message: string } | undefined;
        if (imp?.etat === "erreur") throw new Error(imp.message);
        if (imp?.etat === "termine" || (s && i > 1 && imp?.etat === "inactif")) break;
      }
      setEtat("fini");
      setMessage("Données importées. L'API a redémarré avec les nouvelles données.");
      annoncer("ok", "Données importées.");
    } catch (e) {
      setEtat("erreur");
      setMessage((e as Error).message);
      annoncer("erreur", (e as Error).message);
    }
  }

  const pct = fichier ? Math.round((envoye / fichier.size) * 100) : 0;
  return (
    <div>
      <div
        className={`depot${survol ? " survol" : ""}`}
        onClick={() => etat !== "envoi" && champ.current?.click()}
        onDragOver={(e) => { e.preventDefault(); setSurvol(true); }}
        onDragLeave={() => setSurvol(false)}
        onDrop={(e) => { e.preventDefault(); setSurvol(false); const f = e.dataTransfer.files[0]; if (f) { setFichier(f); setEtat("pret"); } }}
        role="button"
        tabIndex={0}
      >
        <input ref={champ} type="file" accept=".zip,application/zip" hidden onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFichier(f); setEtat("pret"); } }} />
        {fichier ? (
          <><FileArchive size={28} aria-hidden /><strong>{fichier.name}</strong><span className="meta">{taille(fichier.size)}</span></>
        ) : (
          <><UploadCloud size={28} aria-hidden /><strong>Glissez ici l&apos;archive ZIP</strong><span className="meta">ou cliquez pour la choisir</span></>
        )}
      </div>
      {(etat === "envoi" || etat === "extraction") && (
        <div className="progression" aria-live="polite">
          <div className="barre"><i style={{ width: `${etat === "extraction" ? 100 : pct}%` }} className={etat === "extraction" ? "animee" : undefined} /></div>
          <span className="meta">{etat === "envoi" ? `Envoi : ${taille(envoye)} sur ${taille(fichier!.size)} (${pct} %)` : "Extraction et remplacement des données sur le serveur…"}</span>
        </div>
      )}
      {message && <p className={`avis ${etat === "erreur" ? "erreur" : "ok"}`} style={{ marginTop: 12 }}>{message}</p>}
      <button type="button" className="bouton" style={{ marginTop: 14 }} disabled={!fichier || etat === "envoi" || etat === "extraction"} onClick={envoyer}>
        {etat === "envoi" || etat === "extraction" ? <LoaderCircle size={16} className="tourne" aria-hidden /> : <UploadCloud size={16} aria-hidden />} Importer sur le serveur
      </button>
    </div>
  );
}
