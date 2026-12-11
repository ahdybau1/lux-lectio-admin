"use client";

import { useActionState } from "react";
import { LockKeyhole } from "lucide-react";
import { connexion, type Etat } from "@/app/actions";

export function FormulaireConnexion() {
  const [etat, envoyer, encours] = useActionState<Etat, FormData>(connexion, {});
  return (
    <form action={envoyer}>
      <label className="etiquette" htmlFor="motdepasse">Mot de passe</label>
      <div className="champ">
        <LockKeyhole size={18} strokeWidth={1.75} aria-hidden />
        <input id="motdepasse" type="password" name="motdepasse" required autoFocus autoComplete="current-password" />
      </div>
      <button type="submit" className="bouton plein" disabled={encours}>{encours ? "Connexion…" : "Se connecter"}</button>
      {etat.erreur && <p className="avis erreur" style={{ marginTop: 12 }}>{etat.erreur}</p>}
    </form>
  );
}
