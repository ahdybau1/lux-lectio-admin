import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/auth";
import { FormulaireConnexion } from "@/components/FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

export default async function PageConnexion() {
  if (await isAdmin()) redirect("/");
  return (
    <main className="connexion">
      <div className="carte">
        <span className="logo-liturgique logo" role="img" aria-label="Lux Lectio" />
        <h1 style={{ marginBottom: 6 }}>Console d&apos;administration</h1>
        <p className="meta">Espace privé, réservé aux administrateurs de Lux Lectio.</p>
        {(!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) && (
          <p className="avis erreur">La console est désactivée : définissez SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY dans .env.local puis relancez.</p>
        )}
        <FormulaireConnexion />
      </div>
    </main>
  );
}
