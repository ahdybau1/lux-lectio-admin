"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpenText, CalendarDays, Crown, KeyRound, Library, FileText, GitCompare, HandHeart, HandCoins, History, LayoutDashboard, Megaphone, Quote, Settings2, Sparkles, UserCog,
  type LucideIcon,
} from "lucide-react";

const GROUPES: { titre?: string; liens: { href: string; nom: string; icone: LucideIcon }[] }[] = [
  { liens: [{ href: "/", nom: "Tableau de bord", icone: LayoutDashboard }] },
  {
    titre: "Liturgie",
    liens: [
      { href: "/textes", nom: "Textes", icone: FileText },
      { href: "/conflits", nom: "Conflits AELF", icone: GitCompare },
      { href: "/calendrier", nom: "Calendrier", icone: CalendarDays },
    ],
  },
  {
    titre: "Contenus",
    liens: [
      { href: "/contenus/saints", nom: "Saints", icone: Sparkles },
      { href: "/contenus/papes", nom: "Papes", icone: Crown },
      { href: "/magistere", nom: "Magistère", icone: Library },
      { href: "/contenus/prieres", nom: "Prières", icone: BookOpenText },
      { href: "/contenus/citations", nom: "Citations", icone: Quote },
    ],
  },
  {
    titre: "Communauté",
    liens: [
      { href: "/intentions", nom: "Intentions", icone: HandHeart },
      { href: "/annonces", nom: "Annonces", icone: Megaphone },
      { href: "/comptes", nom: "Comptes", icone: UserCog },
      { href: "/abonnes", nom: "Soutiens", icone: HandCoins },
    ],
  },
  {
    titre: "Suivi",
    liens: [
      { href: "/journal", nom: "Journal", icone: History },
      { href: "/cles", nom: "Clés d'API", icone: KeyRound },
      { href: "/reglages", nom: "Réglages", icone: Settings2 },
    ],
  },
];

export function Navigation({ conflits }: { conflits?: number }) {
  const chemin = usePathname();
  return (
    <>
      {GROUPES.map((g, i) => (
        <div key={i} style={{ display: "contents" }}>
          {g.titre && <div className="groupe">{g.titre}</div>}
          {g.liens.map(({ href, nom, icone: Icone }) => {
            const actif = href === "/" ? chemin === "/" : chemin === href || chemin.startsWith(href + "/");
            return (
              <Link key={href} href={href} aria-current={actif ? "page" : undefined}>
                <Icone size={18} strokeWidth={1.75} aria-hidden />
                {nom}
                {href === "/conflits" && conflits ? <span className="compteur">{conflits}</span> : null}
              </Link>
            );
          })}
        </div>
      ))}
    </>
  );
}
