import Link from "next/link";

export const metadata = { title: "Page introuvable" };

export default function Introuvable() {
  return (
    <main className="connexion">
      <div className="carte">
        <span className="logo-liturgique logo" role="img" aria-label="Lux Lectio" />
        <h1 style={{ marginBottom: 6 }}>Page introuvable</h1>
        <p className="meta">Cette adresse ne correspond à aucune page de la console.</p>
        <Link className="bouton" href="/" style={{ marginTop: 12 }}>Retour au tableau de bord</Link>
      </div>
    </main>
  );
}
