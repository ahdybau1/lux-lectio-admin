import { redirect } from "next/navigation";
import Link from "next/link";
import { requireDroit } from "@/lib/auth";
import { NOMS_RESSOURCES, NOMS_ZONES, RESSOURCES, ZONES } from "@/lib/api";

/** Nouveau texte : on choisit la zone, l'office et la clé ; l'éditeur s'ouvre ensuite (copie d'un modèle possible). */
export default async function NouveauTexte({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireDroit("textes");
  const p = await searchParams;
  const erreur = p.erreur;
  if (p.zone && p.ressource && p.cle) {
    const cle = p.cle.trim().toLowerCase();
    if (!/^[a-z0-9][a-z0-9-]{1,120}$/.test(cle)) redirect(`/textes/nouveau?erreur=cle&zone=${p.zone}&ressource=${p.ressource}`);
    redirect(`/textes/${p.zone}/${p.ressource}/${cle}?nouveau=1${p.modele ? `&modele=${encodeURIComponent(p.modele)}` : ""}`);
  }
  return (
    <>
      <div className="titre-page"><h1>Nouveau texte</h1><span className="meta"><Link href="/textes">Textes</Link> / nouveau</span></div>
      <section className="carte" style={{ maxWidth: 720 }}>
        <p className="meta">Pour un texte absent de l&apos;AELF (propre d&apos;une fête, texte manquant). Sa clé suit la règle des clés : par exemple <code>saint-joseph-artisan</code>, <code>to-semaine-07-mardi-I</code>.</p>
        {erreur && <p className="avis erreur">Clé invalide : lettres minuscules, chiffres et tirets seulement.</p>}
        <form action="/textes/nouveau">
          <label className="etiquette" htmlFor="zone">Zone</label>
          <select id="zone" name="zone" className="zone" defaultValue={p.zone ?? "romain"}>{ZONES.map((z) => <option key={z} value={z}>{NOMS_ZONES[z]}</option>)}</select>
          <label className="etiquette" htmlFor="ressource">Office</label>
          <select id="ressource" name="ressource" className="zone" defaultValue={p.ressource ?? "messes"}>{RESSOURCES.map((r) => <option key={r} value={r}>{NOMS_RESSOURCES[r]}</option>)}</select>
          <label className="etiquette" htmlFor="cle">Clé</label>
          <input id="cle" name="cle" className="zone" required placeholder="saint-joseph-artisan" />
          <label className="etiquette" htmlFor="modele">Partir d&apos;un texte existant (clé, facultatif)</label>
          <input id="modele" name="modele" className="zone" placeholder="Ex. : to-semaine-04-mercredi-I" />
          <button className="bouton" style={{ marginTop: 14 }} type="submit">Ouvrir l&apos;éditeur</button>
        </form>
      </section>
    </>
  );
}
