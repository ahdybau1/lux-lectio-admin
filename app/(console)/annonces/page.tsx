import Link from "next/link";
import { Plus, Trash2 } from "lucide-react";
import { requireDroit } from "@/lib/auth";
import { supabase } from "@/lib/supabase";
import { NOMS_ZONES, ZONES } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { FormulaireFiche, type Champ } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { enregistrerAnnonce, supprimerAnnonce } from "./actions";

interface Annonce { id: string; titre: string; texte: string; lien: string | null; zone: string | null; debut: string; fin: string | null; active: boolean }

const CHAMPS: Champ[] = [
  { nom: "titre", libelle: "Titre", requis: true, largeur: "pleine" },
  { nom: "texte", libelle: "Texte", type: "zone", requis: true },
  { nom: "lien", libelle: "Lien (https)", type: "url" },
  { nom: "zone", libelle: "Zone", type: "liste", options: ZONES.map((z) => ({ valeur: z, libelle: NOMS_ZONES[z]! })), aide: "Vide : toutes les zones." },
  { nom: "debut", libelle: "Début", type: "datetime" },
  { nom: "fin", libelle: "Fin", type: "datetime", aide: "Vide : sans fin." },
  { nom: "active", libelle: "Active", type: "case" },
];

const enCours = (a: Annonce) => a.active && new Date(a.debut) <= new Date() && (!a.fin || new Date(a.fin) > new Date());

export default async function PageAnnonces({ searchParams }: { searchParams: Promise<{ id?: string; nouveau?: string }> }) {
  await requireDroit("annonces");
  const p = await searchParams;
  const s = await supabase();
  const { data, error } = await s.from("annonces").select("id, titre, texte, lien, zone, debut, fin, active").order("debut", { ascending: false });
  const liste = (data ?? []) as Annonce[];
  const choisie = liste.find((a) => a.id === p.id);
  const formulaire = p.nouveau || choisie;
  return (
    <>
      <div className="titre-page">
        <h1>Annonces</h1>
        <Link className="bouton" href="/annonces?nouveau=1"><Plus size={16} aria-hidden /> Nouvelle annonce</Link>
      </div>
      <p className="meta">Messages affichés sur l&apos;accueil de l&apos;application, pendant la période choisie.</p>
      {error ? <Erreur message={error.message} /> : (
        <div className="deux-colonnes" style={{ gridTemplateColumns: formulaire ? "minmax(0,1fr) minmax(0,1fr)" : "1fr" }}>
          <section className="carte">
            {liste.length === 0 ? <p className="vide">Aucune annonce.</p> : (
              <table className="tableau">
                <thead><tr><th>Titre</th><th>Zone</th><th>Période</th><th>État</th><th /></tr></thead>
                <tbody>{liste.map((a) => (
                  <tr key={a.id}>
                    <td><Link href={`/annonces?id=${a.id}`}>{a.titre}</Link></td>
                    <td>{a.zone ? NOMS_ZONES[a.zone] : "Toutes"}</td>
                    <td className="meta">{new Date(a.debut).toLocaleDateString("fr-FR")} → {a.fin ? new Date(a.fin).toLocaleDateString("fr-FR") : "…"}</td>
                    <td>{enCours(a) ? <span className="etat ok">En ligne</span> : <span className="etat neutre">Hors ligne</span>}</td>
                    <td><BoutonAction action={supprimerAnnonce} args={[a.id]} classe="danger" confirmer={`Supprimer « ${a.titre} » ?`}><Trash2 size={15} aria-label="Supprimer" /></BoutonAction></td>
                  </tr>
                ))}</tbody>
              </table>
            )}
          </section>
          {formulaire && (
            <section className="carte">
              <h2>{choisie ? "Modifier l'annonce" : "Nouvelle annonce"}</h2>
              <FormulaireFiche key={choisie?.id ?? "nouveau"} champs={CHAMPS} valeurs={choisie ? { ...choisie, debut: toLocal(choisie.debut), fin: choisie.fin ? toLocal(choisie.fin) : "" } : { active: true, debut: toLocal(new Date().toISOString()) }} action={enregistrerAnnonce} cache={{ _id: choisie?.id ?? "" }} bouton={choisie ? "Enregistrer" : "Créer"} />
            </section>
          )}
        </div>
      )}
    </>
  );
}

function toLocal(iso: string) {
  const d = new Date(iso);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
}
