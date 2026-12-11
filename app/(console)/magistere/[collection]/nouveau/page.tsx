import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { FormulaireFiche } from "@/components/FormulaireFiche";
import { CHAMPS_DOCUMENT } from "@/lib/champs-document";
import { enregistrerDocument } from "../../actions";

export default async function NouveauDocument({ params }: { params: Promise<{ collection: string }> }) {
  await requireDroit("magistere");
  const { collection } = await params;
  return (
    <>
      <div className="titre-page"><h1>Nouveau document</h1><span className="meta"><Link href={`/magistere/${collection}`}>Retour à la liste</Link></span></div>
      <section className="carte" style={{ maxWidth: 1000 }}>
        <FormulaireFiche champs={CHAMPS_DOCUMENT.map((c) => (c.nom === "texte" ? { ...c, requis: true, aide: "Paragraphes séparés par une ligne vide. « 12. … » garde le numéro ; « # Titre » crée un intertitre." } : c))} valeurs={{ langue: "fr" }} action={enregistrerDocument} bouton="Créer" cache={{ _collection: collection, _id: "" }} />
      </section>
    </>
  );
}
