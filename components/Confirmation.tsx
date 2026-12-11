"use client";

import { useEffect, useRef } from "react";
import { TriangleAlert } from "lucide-react";

/** Boîte de confirmation (remplace la fenêtre du navigateur). */
export function Confirmation({ ouverte, message, danger, onOui, onNon }: { ouverte: boolean; message: string; danger?: boolean; onOui: () => void; onNon: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = ref.current;
    if (!d) return;
    if (ouverte && !d.open) d.showModal();
    if (!ouverte && d.open) d.close();
  }, [ouverte]);
  return (
    <dialog ref={ref} className="confirmation" onCancel={(e) => { e.preventDefault(); onNon(); }} onClick={(e) => { if (e.target === ref.current) onNon(); }}>
      <div className={`confirmation-icone${danger ? " danger" : ""}`}><TriangleAlert size={22} aria-hidden /></div>
      <h2>Confirmer l&apos;action</h2>
      <p>{message}</p>
      <div className="confirmation-boutons">
        <button type="button" className="bouton secondaire" onClick={onNon}>Annuler</button>
        <button type="button" className={`bouton${danger ? " rouge" : ""}`} onClick={onOui} autoFocus>Confirmer</button>
      </div>
    </dialog>
  );
}
