"use client";

import { useRef, useState } from "react";
import { ImageUp, LoaderCircle, X } from "lucide-react";
import { envoyerImage } from "@/app/actions-images";
import { messageClair } from "./Erreur";

/** Adresse d'image : envoi d'un fichier (Supabase Storage) ou adresse https collée. */
export function ChampImage({ id, nom, dossier, valeur, apercu }: { id: string; nom: string; dossier: string; valeur: string; apercu?: string }) {
  const [url, setUrl] = useState(valeur);
  const [encours, setEncours] = useState(false);
  const [erreur, setErreur] = useState<string | null>(null);
  const fichier = useRef<HTMLInputElement>(null);
  const vue = url || apercu;

  async function choisir(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErreur(null);
    setEncours(true);
    const d = new FormData();
    d.set("fichier", f);
    try {
      const r = await envoyerImage(dossier, d);
      if (r.url) setUrl(r.url);
      else setErreur(r.erreur ?? "Envoi impossible.");
    } catch {
      setErreur("Envoi impossible (connexion ou taille).");
    } finally {
      setEncours(false);
    }
  }

  return (
    <div className="champ-image">
      <div className="vignette">{vue ? <img src={vue} alt="" /> : <ImageUp size={22} aria-hidden />}</div>
      <div className="corps">
        <input id={id} name={nom} className="zone" type="url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://…" />
        <div style={{ display: "flex", gap: 8, alignItems: "center", marginTop: 6, flexWrap: "wrap" }}>
          <input ref={fichier} type="file" accept="image/jpeg,image/png,image/webp" hidden onChange={choisir} />
          <button type="button" className="bouton secondaire" onClick={() => fichier.current?.click()} disabled={encours}>
            {encours ? <LoaderCircle size={15} className="tourne" aria-hidden /> : <ImageUp size={15} aria-hidden />} {encours ? "Envoi…" : "Envoyer une image"}
          </button>
          {url && <button type="button" className="bouton secondaire" onClick={() => setUrl("")}><X size={15} aria-hidden /> Retirer</button>}
          <span className="meta">JPEG, PNG ou WebP, 5 Mo au plus.</span>
        </div>
        {erreur && <div className="avis erreur" style={{ marginTop: 6 }}>{messageClair(erreur)}</div>}
      </div>
    </div>
  );
}
