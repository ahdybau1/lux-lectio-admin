"use client";

import { messageClair } from "./Erreur";
import { useTransition, useState } from "react";

/** Bouton qui appelle une action serveur, avec confirmation facultative. */
export function BoutonAction({ action, children, classe = "secondaire", confirmer, args }: { action: (...a: string[]) => Promise<{ ok?: string; erreur?: string } | void>; children: React.ReactNode; classe?: string; confirmer?: string; args: string[] }) {
  const [encours, demarrer] = useTransition();
  const [msg, setMsg] = useState<{ ok?: string; erreur?: string }>({});
  return (
    <span style={{ display: "inline-flex", gap: 8, alignItems: "center" }}>
      <button
        type="button"
        className={`bouton ${classe}`}
        disabled={encours}
        onClick={() => {
          if (confirmer && !confirm(confirmer)) return;
          demarrer(async () => setMsg((await action(...args)) ?? {}));
        }}
      >
        {children}
      </button>
      {msg.erreur && <span className="avis erreur" style={{ margin: 0 }}>{messageClair(msg.erreur)}</span>}
      {msg.ok && <span className="avis ok" style={{ margin: 0 }}>{msg.ok}</span>}
    </span>
  );
}
