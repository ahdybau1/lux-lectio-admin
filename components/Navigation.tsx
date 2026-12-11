"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { CalendarDays, FileText, GitCompare, HandHeart, LayoutDashboard, Settings2, Sparkles, Users, type LucideIcon } from "lucide-react";

const LIENS: { href: string; nom: string; icone: LucideIcon }[] = [
  { href: "/", nom: "Tableau de bord", icone: LayoutDashboard },
  { href: "/textes", nom: "Textes", icone: FileText },
  { href: "/conflits", nom: "Conflits AELF", icone: GitCompare },
  { href: "/calendrier", nom: "Calendrier", icone: CalendarDays },
  { href: "/saints", nom: "Saints", icone: Sparkles },
  { href: "/intentions", nom: "Intentions", icone: HandHeart },
  { href: "/abonnes", nom: "Abonnés", icone: Users },
  { href: "/reglages", nom: "Réglages", icone: Settings2 },
];

export function Navigation({ conflits }: { conflits?: number }) {
  const chemin = usePathname();
  return (
    <>
      {LIENS.map(({ href, nom, icone: Icone }) => {
        const actif = href === "/" ? chemin === "/" : chemin === href || chemin.startsWith(href + "/");
        return (
          <Link key={href} href={href} aria-current={actif ? "page" : undefined}>
            <Icone size={18} strokeWidth={1.75} aria-hidden />
            {nom}
            {href === "/conflits" && conflits ? <span className="compteur">{conflits}</span> : null}
          </Link>
        );
      })}
    </>
  );
}
