import Link from "next/link";
import { Crown, KeyRound, ShieldOff, Trash2 } from "lucide-react";
import { requireSupreme } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { MODULES } from "@/lib/modules";
import { Erreur } from "@/components/Erreur";
import { FormulaireFiche, type Champ } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { creerAdministrateur, enregistrerDroits, nommerAdministrateur, reinitialiserMotDePasse, retirerAdministrateur, supprimerAdministrateur } from "./actions";

interface Adm { id: string; email: string; nom: string | null; supreme: boolean; permissions: string[]; cree_le: string; derniere_connexion: string | null }

const DROITS: Champ = { nom: "droits", libelle: "Modules accessibles", type: "cases", options: MODULES.map((m) => ({ valeur: m.id, libelle: `${m.nom}` })) };
const jour = (d: string | null) => (d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "jamais");

export default async function PageAdministrateurs({ searchParams }: { searchParams: Promise<{ id?: string; ajouter?: string }> }) {
  await requireSupreme();
  const p = await searchParams;
  const s = await supabase();
  const { data, error } = await s.rpc("liste_administrateurs");
  const liste = (data ?? []) as Adm[];
  const choisi = liste.find((a) => a.id === p.id && !a.supreme);
  return (
    <>
      <div className="titre-page">
        <h1>Administrateurs</h1>
        <Link className="bouton" href="/administrateurs?ajouter=1">Ajouter un administrateur</Link>
      </div>
      <p className="meta" style={{ maxWidth: 820 }}>Vous êtes l&apos;administrateur suprême : vous avez accès à tout, et vous seul créez les administrateurs et choisissez leurs modules. Votre compte ne peut être ni supprimé ni rétrogradé, par personne. Les droits sont vérifiés par la console et par la base de données.</p>
      {error && <Erreur message={error.message} />}
      {(
        <div className="deux-colonnes" style={{ gridTemplateColumns: choisi || p.ajouter ? "minmax(0,1fr) minmax(0,1fr)" : "1fr" }}>
          <section className="carte">
            <table className="tableau">
              <thead><tr><th>Administrateur</th><th>Modules</th><th>Dernière connexion</th><th /></tr></thead>
              <tbody>{liste.map((a) => (
                <tr key={a.id}>
                  <td>
                    {a.supreme ? <strong>{a.nom || a.email}</strong> : <Link href={`/administrateurs?id=${a.id}`}><strong>{a.nom || a.email}</strong></Link>}
                    <div className="meta">{a.email}</div>
                  </td>
                  <td>{a.supreme ? <span className="badge-supreme"><Crown size={13} aria-hidden /> Suprême — tout</span> : a.permissions.length ? <span className="meta">{a.permissions.map((x) => MODULES.find((m) => m.id === x)?.nom ?? x).join(", ")}</span> : <span className="etat attente">Aucun module</span>}</td>
                  <td>{jour(a.derniere_connexion)}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    {!a.supreme && <>
                      <BoutonAction action={reinitialiserMotDePasse} args={[a.id]} confirmer={`Donner un nouveau mot de passe provisoire à ${a.email} ?`}><KeyRound size={15} aria-label="Nouveau mot de passe" /></BoutonAction>{" "}
                      <BoutonAction action={retirerAdministrateur} args={[a.id]} confirmer={`Retirer le rôle d'administrateur à ${a.email} ? Son compte reste.`}><ShieldOff size={15} aria-label="Retirer le rôle" /></BoutonAction>{" "}
                      <BoutonAction action={supprimerAdministrateur} args={[a.id]} classe="danger" confirmer={`Supprimer définitivement le compte ${a.email} ?`}><Trash2 size={15} aria-label="Supprimer" /></BoutonAction>
                    </>}
                  </td>
                </tr>
              ))}</tbody>
            </table>
          </section>
          {choisi && (
            <section className="carte">
              <h2>Droits de {choisi.nom || choisi.email}</h2>
              <FormulaireFiche key={choisi.id} champs={[DROITS]} valeurs={{ droits: choisi.permissions }} action={enregistrerDroits} cache={{ _id: choisi.id }} bouton="Enregistrer les droits" />
            </section>
          )}
          {p.ajouter && !choisi && (
            <section className="carte">
              <h2>Nouvel administrateur</h2>
              <FormulaireFiche
                champs={[
                  { nom: "email", libelle: "E-mail", type: "email", requis: true },
                  { nom: "nom", libelle: "Nom" },
                  { nom: "motdepasse", libelle: "Mot de passe provisoire", type: "motdepasse", aide: "10 caractères au moins. Vide : un mot de passe solide est créé et affiché." },
                  DROITS,
                ]}
                valeurs={{}}
                action={creerAdministrateur}
                bouton="Créer l'administrateur"
              />
              <h2 style={{ marginTop: 22 }}>Ou nommer un compte existant</h2>
              <FormulaireFiche champs={[{ nom: "email", libelle: "E-mail du compte", type: "email", requis: true }, DROITS]} valeurs={{}} action={nommerAdministrateur} bouton="Nommer administrateur" />
            </section>
          )}
        </div>
      )}
    </>
  );
}
