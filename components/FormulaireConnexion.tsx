"use client";

import { useActionState, useState } from "react";
import { ArrowRight, Eye, EyeOff, LoaderCircle, LockKeyhole, Mail } from "lucide-react";
import { connexion, type Etat } from "@/app/actions";

export function FormulaireConnexion() {
  const [etat, envoyer, encours] = useActionState<Etat, FormData>(connexion, {});
  const [voir, setVoir] = useState(false);
  return (
    <form action={envoyer}>
      <label className="etiquette" htmlFor="email">E-mail</label>
      <div className="champ">
        <Mail size={18} strokeWidth={1.75} aria-hidden />
        <input id="email" type="email" name="email" required autoFocus autoComplete="username" placeholder="vous@exemple.org" />
      </div>
      <label className="etiquette" htmlFor="motdepasse">Mot de passe</label>
      <div className="champ">
        <LockKeyhole size={18} strokeWidth={1.75} aria-hidden />
        <input id="motdepasse" type={voir ? "text" : "password"} name="motdepasse" required autoComplete="current-password" placeholder="••••••••••" />
        <button type="button" className="oeil" onClick={() => setVoir((v) => !v)} aria-label={voir ? "Masquer le mot de passe" : "Afficher le mot de passe"}>
          {voir ? <EyeOff size={17} /> : <Eye size={17} />}
        </button>
      </div>
      <button type="submit" className="bouton plein" disabled={encours}>
        {encours ? <><LoaderCircle size={18} className="tourne" aria-hidden /> Connexion…</> : <>Se connecter <ArrowRight size={18} aria-hidden /></>}
      </button>
      {etat.erreur && <p className="avis erreur" role="alert" style={{ marginTop: 14 }}>{etat.erreur}</p>}
    </form>
  );
}
