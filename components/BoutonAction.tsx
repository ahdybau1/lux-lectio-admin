"use client";

import { useState, useTransition } from "react";
import { LoaderCircle } from "lucide-react";
import { Confirmation } from "./Confirmation";
import { annoncer } from "./Toasts";

/** Bouton qui appelle une action serveur : confirmation facultative, résultat annoncé en bas de l'écran. */
export function BoutonAction({ action, children, classe = "secondaire", confirmer, args, titre }: { action: (...a: string[]) => Promise<{ ok?: string; erreur?: string } | void>; children: React.ReactNode; classe?: string; confirmer?: string; args: string[]; titre?: string }) {
  const [encours, demarrer] = useTransition();
  const [demande, setDemande] = useState(false);
  const lancer = () => demarrer(async () => {
    try {
      const r = await action(...args);
      if (r?.erreur) annoncer("erreur", r.erreur);
      else if (r?.ok) annoncer("ok", r.ok);
    } catch (e) {
      // Une redirection (rétablir…) n'est pas une erreur.
      if ((e as { digest?: string })?.digest?.startsWith("NEXT_REDIRECT")) throw e;
      annoncer("erreur", (e as Error).message);
    }
  });
  return (
    <>
      <button type="button" className={`bouton ${classe}${encours ? " en-cours" : ""}`} disabled={encours} title={titre} onClick={() => (confirmer ? setDemande(true) : lancer())}>
        {encours ? <LoaderCircle size={15} className="tourne" aria-hidden /> : null}
        {children}
      </button>
      {confirmer && (
        <Confirmation ouverte={demande} message={confirmer} danger={classe.includes("danger")} onNon={() => setDemande(false)} onOui={() => { setDemande(false); lancer(); }} />
      )}
    </>
  );
}
