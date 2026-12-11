import { requireDroit } from "@/lib/auth";
import { moduleContenu } from "@/lib/modules";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TYPES } from "@/lib/types-contenus";
import { FormulaireFiche } from "@/components/FormulaireFiche";
import { enregistrerContenu } from "../../actions";

export default async function NouveauContenu({ params }: { params: Promise<{ type: string }> }) {
  const { type } = await params;
  await requireDroit(moduleContenu(type));
  const t = TYPES[type];
  if (!t || !t.nouveau) notFound();
  return (
    <>
      <div className="titre-page">
        <h1>{t.nouveau}</h1>
        <span className="meta"><Link href={`/contenus/${type}`}>{t.titre}</Link> / nouveau</span>
      </div>
      <section className="carte" style={{ maxWidth: 980 }}>
        <FormulaireFiche champs={t.champs} valeurs={{}} action={enregistrerContenu} bouton="Créer" cache={{ _type: type, _id: "" }} />
      </section>
    </>
  );
}
