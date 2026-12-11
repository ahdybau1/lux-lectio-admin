import type { Metadata } from "next";
import { LogOut, Search, ShieldCheck } from "lucide-react";
import { requireAdmin } from "@/lib/auth";
import { admin, essayer } from "@/lib/api";
import { Navigation } from "@/components/Navigation";
import { deconnexion } from "../actions";

export const metadata: Metadata = { title: "Console" };

function initiales(nom: string) {
  return nom.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]!.toUpperCase()).join("") || "AD";
}

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  await requireAdmin();
  const etat = await essayer(() => admin<{ conflits: { aResoudre: number } }>("/etat"));
  const nom = process.env.ADMIN_NOM ?? "Administrateur";
  return (
    <div className="console">
      <nav className="sidenav" aria-label="Console">
        <span className="logo-liturgique logo" role="img" aria-label="Lux Lectio" />
        <div className="titre-console">Console d&apos;administration</div>
        <Navigation conflits={etat.ok ? etat.v.conflits.aResoudre : undefined} />
        <div className="bas">
          <span className="lien"><ShieldCheck size={16} strokeWidth={1.75} aria-hidden /> Espace privé</span>
          <form action={deconnexion}>
            <button type="submit"><LogOut size={16} strokeWidth={1.75} aria-hidden /> Se déconnecter</button>
          </form>
        </div>
      </nav>
      <div className="contenu">
        <header className="entete">
          <form className="recherche" action="/textes" role="search">
            <label className="champ">
              <Search size={18} strokeWidth={1.75} aria-hidden />
              <input name="q" placeholder="Rechercher un texte (clé)" aria-label="Rechercher un texte" />
            </label>
          </form>
          <span className="avatar" title={nom}>{initiales(nom)}</span>
        </header>
        {children}
      </div>
    </div>
  );
}
