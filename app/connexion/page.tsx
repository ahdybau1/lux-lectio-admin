import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { BookMarked, FileText, HandHeart, Library, ShieldCheck, Sparkles } from "lucide-react";
import { isAdmin } from "@/lib/auth";
import { FormulaireConnexion } from "@/components/FormulaireConnexion";

export const metadata: Metadata = { title: "Connexion" };

export default async function PageConnexion() {
  if (await isAdmin()) redirect("/");
  const annee = new Date().getFullYear();
  return (
    <main className="connexion">
      <section className="connexion-scene" aria-hidden>
        <div className="scene-marque">
          <span className="monogramme" />
          <div><strong>Lux Lectio</strong><small>Console d&apos;administration</small></div>
        </div>
        <div className="scene-centre">
          <div className="scene-sceau" />
          <h2>La Parole du jour,<br /><em>gardée avec soin.</em></h2>
          <p>Textes liturgiques, Bible, saints, magistère et communauté : tout ce que sert l&apos;API Lux Lectio se relit et se corrige ici.</p>
          <div className="scene-modules">
            <span><FileText size={14} /> Textes AELF</span>
            <span><BookMarked size={14} /> Bible</span>
            <span><Sparkles size={14} /> Saints</span>
            <span><Library size={14} /> Magistère</span>
            <span><HandHeart size={14} /> Intentions</span>
          </div>
        </div>
        <div className="scene-pied">© {annee} Ahoufack Dylanne Baudouin — Lux Lectio. Tous droits réservés.</div>
      </section>
      <section className="connexion-panneau">
        <div className="connexion-boite">
          <div className="surtitre">Espace privé</div>
          <h1>Bon retour</h1>
          <p className="meta">Connectez-vous avec votre compte d&apos;administrateur Lux Lectio.</p>
          {(!process.env.SUPABASE_URL || !process.env.SUPABASE_PUBLISHABLE_KEY) && (
            <p className="avis erreur">La console est désactivée : définissez SUPABASE_URL et SUPABASE_PUBLISHABLE_KEY dans .env.local puis relancez.</p>
          )}
          <FormulaireConnexion />
          <div className="connexion-securite"><ShieldCheck size={15} aria-hidden /> Accès réservé. Chaque action est inscrite au journal.</div>
        </div>
      </section>
    </main>
  );
}
