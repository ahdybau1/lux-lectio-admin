"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookMarked, BookOpenText, CalendarDays, Crown, KeyRound, Library, ShieldCheck, UserRound, FileText, GitCompare, HandHeart, HandCoins, History, LayoutDashboard, Megaphone, Quote, Settings2, Sparkles, UserCog,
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
      { href: "/bible", nom: "Bible", icone: BookMarked },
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
      { href: "/administrateurs", nom: "Administrateurs", icone: ShieldCheck },
      { href: "/journal", nom: "Journal", icone: History },
      { href: "/cles", nom: "Clés d'API", icone: KeyRound },
      { href: "/reglages", nom: "Réglages", icone: Settings2 },
      { href: "/mon-compte", nom: "Mon compte", icone: UserRound },
    ],
  },
];

/** Module requis pour chaque lien (null : tout administrateur ; "supreme" : vous seul). */
const MODULE_DU_LIEN: Record<string, string | null> = {
  "/": null, "/textes": "textes", "/conflits": "conflits", "/calendrier": "calendrier", "/bible": "bible",
  "/contenus/saints": "saints", "/contenus/papes": "papes", "/magistere": "magistere", "/contenus/prieres": "prieres", "/contenus/citations": "citations",
  "/intentions": "intentions", "/annonces": "annonces", "/comptes": "comptes", "/abonnes": "soutiens",
  "/administrateurs": "supreme", "/journal": "journal", "/cles": "cles", "/reglages": "reglages", "/mon-compte": null,
};

export function Navigation({ conflits, supreme, permissions }: { conflits?: number; supreme: boolean; permissions: string[] }) {
  const chemin = usePathname();
  const visible = (href: string) => {
    const m = MODULE_DU_LIEN[href];
    return m === null || m === undefined ? true : m === "supreme" ? supreme : supreme || permissions.includes(m);
  };
  return (
    <>
      {GROUPES.map((g, i) => {
        const liens = g.liens.filter((l) => visible(l.href));
        if (liens.length === 0) return null;
        return (
        <div key={i} style={{ display: "contents" }}>
          {g.titre && <div className="groupe">{g.titre}</div>}
          {liens.map(({ href, nom, icone: Icone }) => {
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
        );
      })}
    </>
  );
}
