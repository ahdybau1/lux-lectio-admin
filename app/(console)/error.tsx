"use client";

import { CircleAlert, RotateCcw } from "lucide-react";

/** Erreur imprévue dans une page : message en français et bouton pour réessayer. */
export default function ErreurPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <section className="carte" style={{ maxWidth: 640 }}>
      <div className="ligne">
        <span className="tuile"><CircleAlert size={18} aria-hidden /></span>
        <div className="corps">
          <strong>Cette page n&apos;a pas pu s&apos;afficher.</strong>
          <div className="meta">{error.digest ? `Référence : ${error.digest}. ` : ""}Vérifiez que l&apos;API et la connexion Internet répondent, puis réessayez.</div>
        </div>
      </div>
      <button type="button" className="bouton secondaire" style={{ marginTop: 12 }} onClick={reset}><RotateCcw size={16} aria-hidden /> Réessayer</button>
    </section>
  );
}
