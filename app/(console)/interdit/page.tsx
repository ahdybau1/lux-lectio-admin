import Link from "next/link";
import { Lock } from "lucide-react";
import { MODULES } from "@/lib/modules";

export default async function Interdit({ searchParams }: { searchParams: Promise<{ module?: string }> }) {
  const { module } = await searchParams;
  const nom = module === "administrateurs" ? "Administrateurs" : MODULES.find((m) => m.id === module)?.nom ?? "ce module";
  return (
    <section className="carte" style={{ maxWidth: 560 }}>
      <div className="ligne"><span className="tuile"><Lock size={18} aria-hidden /></span><div className="corps"><strong>Accès refusé : {nom}</strong><div className="meta">L&apos;administrateur suprême ne vous a pas donné accès à ce module.</div></div></div>
      <Link className="bouton secondaire" href="/" style={{ marginTop: 12 }}>Retour au tableau de bord</Link>
    </section>
  );
}
