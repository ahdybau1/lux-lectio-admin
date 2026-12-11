"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogOut, Menu, Search, UserRound, X } from "lucide-react";
import { Toasts } from "./Toasts";

/** Cadre de la console : barre latérale (tiroir sur mobile), barre du haut, menu du compte, raccourci Ctrl+K. */
export function Coquille({ barre, jour, compte, deconnexion, children }: {
  barre: React.ReactNode;
  jour: React.ReactNode;
  compte: { nom: string; email: string; initiales: string; supreme: boolean };
  deconnexion: () => Promise<void>;
  children: React.ReactNode;
}) {
  const chemin = usePathname();
  const [tiroir, setTiroir] = useState(false);
  const [menu, setMenu] = useState(false);
  const recherche = useRef<HTMLInputElement>(null);
  const zoneMenu = useRef<HTMLDivElement>(null);

  useEffect(() => { setTiroir(false); setMenu(false); }, [chemin]);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") { e.preventDefault(); recherche.current?.focus(); }
      if (e.key === "Escape") { setTiroir(false); setMenu(false); }
    };
    const clic = (e: MouseEvent) => { if (zoneMenu.current && !zoneMenu.current.contains(e.target as Node)) setMenu(false); };
    window.addEventListener("keydown", touche);
    window.addEventListener("mousedown", clic);
    return () => { window.removeEventListener("keydown", touche); window.removeEventListener("mousedown", clic); };
  }, []);

  return (
    <div className={`console${tiroir ? " tiroir-ouvert" : ""}`}>
      <nav className="sidenav" aria-label="Console">
        <div className="sidenav-tete">
          <Link href="/" className="marque" aria-label="Tableau de bord">
            <span className="monogramme" aria-hidden />
            <span className="marque-texte"><strong>Lux Lectio</strong><small>Console d&apos;administration</small></span>
          </Link>
          <button type="button" className="fermer-tiroir" onClick={() => setTiroir(false)} aria-label="Fermer le menu"><X size={20} /></button>
        </div>
        {barre}
      </nav>
      <button type="button" className="voile" aria-label="Fermer le menu" tabIndex={-1} onClick={() => setTiroir(false)} />
      <div className="contenu">
        <header className="entete">
          <button type="button" className="ouvrir-tiroir" onClick={() => setTiroir(true)} aria-label="Ouvrir le menu"><Menu size={20} /></button>
          <form className="recherche" action="/recherche" role="search">
            <label className="champ">
              <Search size={17} strokeWidth={1.8} aria-hidden />
              <input ref={recherche} name="q" placeholder="Rechercher un texte, un saint, un document…" aria-label="Rechercher dans la console" />
              <kbd>Ctrl K</kbd>
            </label>
          </form>
          <div className="entete-droite">
            {jour}
            <div className="compte" ref={zoneMenu}>
              <button type="button" className={`avatar${compte.supreme ? " supreme" : ""}`} aria-haspopup="menu" aria-expanded={menu} onClick={() => setMenu((m) => !m)} title={compte.nom}>
                {compte.initiales}
              </button>
              {menu && (
                <div className="menu-compte" role="menu">
                  <div className="menu-compte-tete">
                    <strong>{compte.nom}</strong>
                    <span>{compte.email}</span>
                    {compte.supreme && <em>Administrateur suprême</em>}
                  </div>
                  <Link href="/mon-compte" role="menuitem"><UserRound size={16} aria-hidden /> Mon compte</Link>
                  <form action={deconnexion}>
                    <button type="submit" role="menuitem"><LogOut size={16} aria-hidden /> Se déconnecter</button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </header>
        <main className="page" key={chemin}>{children}</main>
      </div>
      <Toasts />
    </div>
  );
}
