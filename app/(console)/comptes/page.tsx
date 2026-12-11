import Link from "next/link";
import { Download, KeyRound, Trash2, UserPlus, Search } from "lucide-react";
import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { NOMS_ZONES, ZONES } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { FormulaireFiche, type Champ } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { creerCompte, modifierProfil, reinitialiserCompte, supprimerCompte } from "./actions";

interface Compte { id: string; email: string; nom: string | null; zone: string | null; cree_le: string; derniere_connexion: string | null; confirme: boolean; administrateur: boolean; soutien_actif: boolean; total: number }

const CHAMPS: Champ[] = [
  { nom: "nom", libelle: "Nom" },
  { nom: "zone", libelle: "Zone liturgique", type: "liste", requis: true, options: ZONES.map((z) => ({ valeur: z, libelle: NOMS_ZONES[z]! })) },
  { nom: "saint_patron", libelle: "Saint patron" },
  { nom: "date_naissance", libelle: "Naissance", type: "date" },
  { nom: "date_bapteme", libelle: "Baptême", type: "date" },
  { nom: "date_mariage", libelle: "Mariage", type: "date" },
];
const jour = (d: string | null) => (d ? new Date(d).toLocaleDateString("fr-FR") : "—");

export default async function PageComptes({ searchParams }: { searchParams: Promise<{ q?: string; page?: string; id?: string; nouveau?: string }> }) {
  const moi = await requireDroit("comptes");
  const p = await searchParams;
  const page = Math.max(1, Number(p.page ?? 1) || 1);
  const s = await supabase();
  const { data, error } = await s.rpc("liste_comptes", { recherche: p.q ?? null, limite: 50, decalage: (page - 1) * 50 });
  const liste = (data ?? []) as Compte[];
  const total = liste[0]?.total ?? 0;
  const choisi = p.id ? liste.find((c) => c.id === p.id) : undefined;
  const profil = choisi ? (await s.from("profils").select("nom, zone, saint_patron, date_naissance, date_bapteme, date_mariage").eq("id", choisi.id).maybeSingle()).data : null;
  return (
    <>
      <div className="titre-page">
        <h1>Comptes</h1>
        <div style={{ display: "flex", gap: 12, alignItems: "center" }}>
          <span className="meta">{total} compte{total > 1 ? "s" : ""}</span>
          <a className="bouton secondaire" href="/comptes/export"><Download size={16} aria-hidden /> Exporter (CSV)</a>
          <Link className="bouton" href="/comptes?nouveau=1"><UserPlus size={16} aria-hidden /> Créer un compte</Link>
        </div>
      </div>
      {p.nouveau && (
        <section className="carte" style={{ maxWidth: 760 }}>
          <h2>Nouveau compte utilisateur</h2>
          <p className="meta">Le compte est confirmé tout de suite. {moi.supreme ? "Pour un administrateur, passez par la page Administrateurs." : ""}</p>
          <FormulaireFiche champs={[{ nom: "email", libelle: "E-mail", type: "email", requis: true }, { nom: "nom", libelle: "Nom" }, { nom: "motdepasse", libelle: "Mot de passe provisoire", type: "motdepasse", aide: "Vide : un mot de passe solide est créé et affiché." }]} valeurs={{}} action={creerCompte} bouton="Créer le compte" />
        </section>
      )}
      <form action="/comptes" className="recherche" style={{ marginBottom: 12 }}>
        <label className="champ" style={{ minWidth: 360, maxWidth: "100%" }}><Search size={16} aria-hidden /><input name="q" defaultValue={p.q} placeholder="Chercher par e-mail ou nom" aria-label="Chercher un compte" /></label>
      </form>
      {error ? <Erreur message={error.message} /> : (
        <div className="deux-colonnes" style={{ gridTemplateColumns: choisi ? "minmax(0,1fr) 420px" : "1fr" }}>
          <section className="carte">
            {liste.length === 0 ? <p className="vide">Aucun compte.</p> : (
              <table className="tableau">
                <thead><tr><th>E-mail</th><th>Nom</th><th>Zone</th><th>Inscrit</th><th>Dernière connexion</th><th>Rôle</th><th /></tr></thead>
                <tbody>{liste.map((c) => (
                  <tr key={c.id}>
                    <td><Link href={`/comptes?${new URLSearchParams({ ...(p.q ? { q: p.q } : {}), id: c.id })}`}>{c.email}</Link>{!c.confirme && <span className="meta"> (non confirmé)</span>}</td>
                    <td>{c.nom || "—"}</td>
                    <td>{c.zone ? NOMS_ZONES[c.zone] : "—"}</td>
                    <td>{jour(c.cree_le)}</td>
                    <td>{jour(c.derniere_connexion)}</td>
                    <td>{c.administrateur ? <span className="etat ok">Administrateur</span> : c.soutien_actif ? <span className="etat attente">Soutien</span> : <span className="etat neutre">Utilisateur</span>}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      {c.administrateur ? (moi.supreme && c.id !== moi.id ? <Link className="meta" href={`/administrateurs?id=${c.id}`}>Gérer</Link> : null) : (
                        <>
                          <BoutonAction action={reinitialiserCompte} args={[c.id]} confirmer={`Donner un nouveau mot de passe provisoire à ${c.email} ?`}><KeyRound size={15} aria-label="Nouveau mot de passe" /></BoutonAction>{" "}
                          <BoutonAction action={supprimerCompte} args={[c.id]} classe="danger" confirmer={`Supprimer définitivement le compte ${c.email} et ses données ?`}><Trash2 size={15} aria-label="Supprimer" /></BoutonAction>
                        </>
                      )}
                    </td>
                  </tr>
                ))}</tbody>
              </table>
            )}
            {total > 50 && (
              <nav className="pagination">
                {page > 1 && <Link className="bouton secondaire" href={`/comptes?${new URLSearchParams({ ...(p.q ? { q: p.q } : {}), page: String(page - 1) })}`}>Précédente</Link>}
                <span>Page {page} sur {Math.ceil(total / 50)}</span>
                {page * 50 < total && <Link className="bouton secondaire" href={`/comptes?${new URLSearchParams({ ...(p.q ? { q: p.q } : {}), page: String(page + 1) })}`}>Suivante</Link>}
              </nav>
            )}
          </section>
          {choisi && (
            <section className="carte">
              <h2>{choisi.email}</h2>
              <p className="meta">Inscrit le {jour(choisi.cree_le)} · {choisi.confirme ? "e-mail confirmé" : "e-mail non confirmé"}</p>
              <FormulaireFiche key={choisi.id} champs={CHAMPS} valeurs={profil ?? {}} action={modifierProfil} cache={{ _id: choisi.id }} />
            </section>
          )}
        </div>
      )}
    </>
  );
}
