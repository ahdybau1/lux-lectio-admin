"use client";

import { useEffect, useState } from "react";
import { CircleAlert, CircleCheck, Copy, X } from "lucide-react";
import { messageClair } from "./Erreur";

type Genre = "ok" | "erreur";
interface Toast { id: number; genre: Genre; texte: string }

/** Affiche un message éphémère en bas à droite (depuis n'importe quel composant client). */
export function annoncer(genre: Genre, texte: string) {
  window.dispatchEvent(new CustomEvent("lux:toast", { detail: { genre, texte } }));
}

let suivant = 1;

export function Toasts() {
  const [liste, setListe] = useState<Toast[]>([]);
  useEffect(() => {
    const recevoir = (e: Event) => {
      const { genre, texte } = (e as CustomEvent<{ genre: Genre; texte: string }>).detail;
      const t = { id: suivant++, genre, texte: genre === "erreur" ? messageClair(texte) : texte };
      setListe((l) => [...l.slice(-3), t]);
      // Un message qui contient un mot de passe ou une clé reste affiché jusqu'à ce qu'on le ferme.
      if (!/mot de passe|clé|:/i.test(t.texte) || genre === "erreur") setTimeout(() => setListe((l) => l.filter((x) => x.id !== t.id)), genre === "erreur" ? 8000 : 4500);
    };
    window.addEventListener("lux:toast", recevoir);
    return () => window.removeEventListener("lux:toast", recevoir);
  }, []);
  const fermer = (id: number) => setListe((l) => l.filter((x) => x.id !== id));
  return (
    <div className="toasts" aria-live="polite">
      {liste.map((t) => (
        <div key={t.id} className={`toast ${t.genre}`} role={t.genre === "erreur" ? "alert" : "status"}>
          {t.genre === "ok" ? <CircleCheck size={18} aria-hidden /> : <CircleAlert size={18} aria-hidden />}
          <span>{t.texte}</span>
          {/: /.test(t.texte) && t.genre === "ok" && (
            <button type="button" aria-label="Copier" onClick={() => navigator.clipboard?.writeText(t.texte.split(": ").slice(1).join(": "))}><Copy size={15} /></button>
          )}
          <button type="button" aria-label="Fermer" onClick={() => fermer(t.id)}><X size={15} /></button>
        </div>
      ))}
    </div>
  );
}
