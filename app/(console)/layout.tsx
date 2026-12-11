import type { Metadata } from "next";
import Link from "next/link";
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
  const moi = await requireAdmin();
  const etat = await essayer(() => admin<{ conflits: { aResoudre: number } }>("/etat"));
  const nom = moi.nom;
  return (
    <div className="console">
      <nav className="sidenav" aria-label="Console">
        <span className="logo-liturgique logo" role="img" aria-label="Lux Lectio" />
        <div className="titre-console">Console d&apos;administration</div>
        <Navigation conflits={etat.ok && (moi.supreme || moi.permissions.includes("conflits")) ? etat.v.conflits.aResoudre : undefined} supreme={moi.supreme} permissions={moi.permissions} />
        <div className="bas">
          <span className="lien"><ShieldCheck size={16} strokeWidth={1.75} aria-hidden /> {moi.supreme ? "Administrateur suprême" : "Espace privé"}</span>
          <form action={deconnexion}>
            <button type="submit"><LogOut size={16} strokeWidth={1.75} aria-hidden /> Se déconnecter</button>
          </form>
        </div>
      </nav>
      <div className="contenu">
        <header className="entete">
          <form className="recherche" action="/recherche" role="search">
            <label className="champ">
              <Search size={18} strokeWidth={1.75} aria-hidden />
              <input name="q" placeholder="Rechercher dans la console" aria-label="Rechercher dans la console" />
            </label>
          </form>
          <Link href="/mon-compte" className="avatar" title={`${nom}${moi.supreme ? " — administrateur suprême" : ""}`} style={moi.supreme ? { boxShadow: "0 0 0 2px #9a7b2f" } : undefined}>{initiales(nom)}</Link>
        </header>
        {children}
      </div>
    </div>
  );
}
