import { requireDroit } from "@/lib/auth";
import { moduleContenu } from "@/lib/modules";
import Link from "next/link";
import { notFound } from "next/navigation";
import { RotateCcw, Trash2, ExternalLink } from "lucide-react";
import { admin, essayer, API_PUBLIC } from "@/lib/api";
import { TYPES, biographieEnTexte } from "@/lib/types-contenus";
import { Erreur } from "@/components/Erreur";
import { FormulaireFiche } from "@/components/FormulaireFiche";
import { BoutonAction } from "@/components/BoutonAction";
import { enregistrerContenu, retablirContenu, supprimerContenu } from "../../actions";

interface Fiche {
  collecte: Record<string, unknown> | null;
  fiche: (Record<string, unknown> & { origine?: string; supprime?: boolean; image?: { local?: string; miniature?: string; auteur?: string; licence?: string } }) | null;
  surcharge: { donnees: Record<string, unknown>; supprime?: boolean; modifie: string; auteur: string } | null;
  biographie?: { url?: string | null; licence?: string; elements?: unknown[] } | null;
  biographieVatican?: { elements?: unknown[] } | null;
}

const PUBLIC: Record<string, (id: string) => string> = { saints: (id) => `/saints?saint=${id}`, papes: (id) => `/magistere?o=papes&pape=${id}`, prieres: (id) => `/prieres?p=${id}` };

export default async function FicheContenu({ params, searchParams }: { params: Promise<{ type: string; id: string }>; searchParams: Promise<{ cree?: string }> }) {
  const { type, id } = await params;
  await requireDroit(moduleContenu(type));
  const { cree } = await searchParams;
  const t = TYPES[type];
  if (!t) notFound();
  const r = await essayer(() => admin<Fiche>(`/contenus/${type}/${id}`));
  if (!r.ok) return <><div className="titre-page"><h1>{t.titre}</h1></div><Erreur message={r.erreur} /></>;
  const f = r.v.fiche ?? {};
  // Valeurs du formulaire : la fiche telle que servie, avec les champs saisis dans la console.
  const sur = r.v.surcharge?.donnees ?? {};
  const bioPerso = typeof sur.biographieTexte === "string" && sur.biographieTexte.trim() ? sur.biographieTexte : "";
  const bioCollectee = bioPerso ? "" : biographieEnTexte(r.v.biographie);
  const valeurs: Record<string, unknown> = {
    ...f,
    imageAuteur: f.image?.auteur,
    imageLicence: f.image?.licence,
    imageSource: (f.image as { page?: string } | undefined)?.page,
    ...Object.fromEntries(Object.entries(sur).filter(([, v]) => v !== "" && v !== null && v !== undefined)),
    biographieTexte: bioPerso || bioCollectee,
  };
  const avecBio = type === "saints" || type === "papes";
  const sourceBio = bioPerso ? "Version écrite dans la console." : r.v.biographie?.url ? "Source : Wikipédia" : null;
  const nom = String(f.nom ?? f.titre ?? f.auteurNom ?? id);
  const img = f.image?.local ? `/media/${f.image.local}` : f.image?.miniature;
  return (
    <>
      <div className="titre-page">
        <div>
          <h1>{nom}</h1>
          <p className="meta" style={{ margin: "6px 0 0" }}>
            <code>{id}</code> · {r.v.surcharge?.supprime ? "supprimé de l'API" : f.origine === "ajoute" ? "ajouté dans la console" : r.v.surcharge ? "modifié dans la console" : "donnée collectée"}
            {r.v.surcharge && ` · le ${new Date(r.v.surcharge.modifie).toLocaleString("fr-FR", { dateStyle: "medium", timeStyle: "short" })} par ${r.v.surcharge.auteur}`}
          </p>
        </div>
        <span className="meta"><Link href={`/contenus/${type}`}>{t.titre}</Link> / {nom.slice(0, 40)}</span>
      </div>
      {cree && <p className="avis ok">Créé. L&apos;API le sert déjà.</p>}
      <div className="barre-actions">
        {PUBLIC[type] && <a className="bouton secondaire" href={`${API_PUBLIC}${PUBLIC[type]!(id)}`} target="_blank" rel="noopener noreferrer"><ExternalLink size={16} aria-hidden /> Voir dans l&apos;API</a>}
        {r.v.surcharge && r.v.collecte && <BoutonAction action={retablirContenu} args={[type, id]} confirmer="Annuler vos modifications et revenir à la donnée collectée ?"><RotateCcw size={16} aria-hidden /> Revenir à la donnée collectée</BoutonAction>}
        {t.suppression && !r.v.surcharge?.supprime && <BoutonAction action={supprimerContenu} args={[type, id]} classe="danger" confirmer={`Supprimer « ${nom} » de l'API ?`}><Trash2 size={16} aria-hidden /> Supprimer</BoutonAction>}
        {r.v.surcharge?.supprime && <BoutonAction action={retablirContenu} args={[type, id]}><RotateCcw size={16} aria-hidden /> Rétablir</BoutonAction>}
      </div>
      <div className="deux-colonnes" style={{ gridTemplateColumns: img || avecBio ? "minmax(0,1fr) 280px" : "1fr" }}>
        <section className="carte">
          <FormulaireFiche champs={t.champs.map((c) => (c.type === "image" ? { ...c, apercu: img } : c))} valeurs={valeurs} action={enregistrerContenu} cache={{ _type: type, _id: id, ...(bioCollectee ? { _bioInitiale: bioCollectee } : {}) }} />
        </section>
        {(img || avecBio) && (
          <aside className="collant">
            {avecBio && (
              <section className="carte">
                <h3 style={{ marginTop: 0 }}>Biographie</h3>
                {!bioPerso && !bioCollectee && <p className="meta">Aucune biographie collectée pour cette fiche : vous pouvez en écrire une dans le formulaire.</p>}
                {sourceBio && <p className="meta">{sourceBio}{!bioPerso && r.v.biographie?.url && <> · <a href={r.v.biographie.url} target="_blank" rel="noopener noreferrer">article</a>{r.v.biographie.licence ? ` · ${r.v.biographie.licence}` : ""}</>}</p>}
                {r.v.biographieVatican && <p className="meta">Biographie officielle du Saint-Siège également publiée ({r.v.biographieVatican.elements?.length ?? 0} paragraphes).</p>}
              </section>
            )}
            {img && <section className="carte">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={img} alt={nom} style={{ width: "100%", borderRadius: 10, border: "1px solid var(--line)" }} />
              <p className="meta">{[f.image?.auteur, f.image?.licence].filter(Boolean).join(" · ")}</p>
            </section>}
          </aside>
        )}
      </div>
    </>
  );
}
