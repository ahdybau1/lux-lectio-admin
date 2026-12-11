import { Crown } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { MODULES } from "@/lib/modules";
import { FormulaireFiche } from "@/components/FormulaireFiche";
import { changerEmail, changerMotDePasse, changerNom } from "./actions";

export default async function MonCompte() {
  const moi = await requireAdmin();
  return (
    <>
      <div className="titre-page">
        <h1>Mon compte</h1>
        {moi.supreme ? <span className="badge-supreme"><Crown size={13} aria-hidden /> Administrateur suprême</span> : <span className="meta">Administrateur</span>}
      </div>
      <div className="grille">
        <section className="carte">
          <h2>Identité</h2>
          <p className="meta">E-mail de connexion : <strong>{moi.email}</strong></p>
          <FormulaireFiche champs={[{ nom: "nom", libelle: "Nom affiché", largeur: "pleine" }]} valeurs={{ nom: moi.nom }} action={changerNom} />
        </section>
        <section className="carte">
          <h2>Vos accès</h2>
          {moi.supreme ? <p>Tous les modules, la gestion des administrateurs et de leurs droits.</p> : <p>{moi.permissions.length ? moi.permissions.map((x) => MODULES.find((m) => m.id === x)?.nom ?? x).join(", ") : "Aucun module pour l'instant."}</p>}
        </section>
        <section className="carte">
          <h2>Changer le mot de passe</h2>
          <FormulaireFiche
            champs={[
              { nom: "actuel", libelle: "Mot de passe actuel", type: "motdepasse", requis: true, largeur: "pleine" },
              { nom: "nouveau", libelle: "Nouveau mot de passe", type: "motdepasse", requis: true, aide: "10 caractères au moins" },
              { nom: "confirmation", libelle: "Confirmer", type: "motdepasse", requis: true },
            ]}
            valeurs={{}}
            action={changerMotDePasse}
            bouton="Changer le mot de passe"
          />
        </section>
        <section className="carte">
          <h2>Changer l&apos;e-mail</h2>
          <FormulaireFiche
            champs={[
              { nom: "email", libelle: "Nouvel e-mail", type: "email", requis: true, largeur: "pleine" },
              { nom: "actuel", libelle: "Mot de passe actuel", type: "motdepasse", requis: true, largeur: "pleine" },
            ]}
            valeurs={{}}
            action={changerEmail}
            bouton="Changer l'e-mail"
          />
        </section>
      </div>
    </>
  );
}
