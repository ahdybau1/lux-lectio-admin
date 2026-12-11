import { requireDroit } from "@/lib/auth";
import { Ban } from "lucide-react";
import { admin, essayer } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { FormulaireFiche } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { creerCle, revoquerCle } from "./actions";

interface Cle { id: string; nom: string; prefixe: string; creee: string; auteur: string; revoquee?: string; derniereUtilisation?: string; utilisations: number }
const date = (d?: string) => (d ? new Date(d).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" }) : "—");

export default async function PageCles() {
  await requireDroit("cles");
  const r = await essayer(() => admin<{ cles: Cle[] }>("/cles"));
  return (
    <>
      <div className="titre-page"><h1>Clés d&apos;API</h1><span className="meta">Pour vos applications (mobile, sites)</span></div>
      <p className="meta" style={{ maxWidth: 780 }}>Une application envoie sa clé dans l&apos;en-tête <code>x-api-key</code> pour recevoir les textes sous droits (AELF, Saint-Siège). Seule l&apos;empreinte de la clé est gardée : elle n&apos;est affichée qu&apos;une fois, à la création.</p>
      <section className="carte" style={{ maxWidth: 760 }}>
        <h2>Nouvelle clé</h2>
        <FormulaireFiche champs={[{ nom: "nom", libelle: "Application", requis: true, aide: "Ex. : Application mobile, Site paroissial" }]} valeurs={{}} action={creerCle} bouton="Créer la clé" />
      </section>
      {!r.ok ? <Erreur message={r.erreur} /> : (
        <section className="carte">
          {r.v.cles.length === 0 ? <p className="vide">Aucune clé.</p> : (
            <table className="tableau">
              <thead><tr><th>Application</th><th>Début de la clé</th><th>Créée</th><th>Dernière utilisation</th><th>Appels</th><th>État</th><th /></tr></thead>
              <tbody>{r.v.cles.map((c) => (
                <tr key={c.id}>
                  <td>{c.nom}</td><td><code>{c.prefixe}…</code></td><td>{date(c.creee)}</td><td>{date(c.derniereUtilisation)}</td><td>{c.utilisations.toLocaleString("fr-FR")}</td>
                  <td>{c.revoquee ? <span className="origine supprime">Révoquée</span> : <span className="etat ok">Active</span>}</td>
                  <td>{!c.revoquee && <BoutonAction action={revoquerCle} args={[c.id]} classe="danger" confirmer={`Révoquer la clé de « ${c.nom} » ? L'application ne recevra plus les textes.`}><Ban size={15} aria-label="Révoquer" /></BoutonAction>}</td>
                </tr>
              ))}</tbody>
            </table>
          )}
        </section>
      )}
    </>
  );
}
