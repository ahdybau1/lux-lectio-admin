import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export const metadata = { title: "Page introuvable" };

export default function Introuvable() {
  return (
    <main className="introuvable">
      <div>
        <div className="numero">404</div>
        <h1>Page introuvable</h1>
        <p className="meta" style={{ fontSize: 14 }}>Cette adresse ne correspond à aucune page de la console.</p>
        <Link className="bouton" href="/" style={{ marginTop: 14 }}><ArrowLeft size={16} aria-hidden /> Retour au tableau de bord</Link>
      </div>
    </main>
  );
}
