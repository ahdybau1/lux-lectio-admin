"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookMarked, BookOpenText, CalendarDays, ChevronDown, Crown, FileText, GitCompare, HandCoins, HandHeart, History, KeyRound,
  LayoutDashboard, Library, Megaphone, MessageSquareText, Quote, Server, Settings2, ShieldCheck, Sparkles, UserCog, Users, type LucideIcon,
} from "lucide-react";

interface SousLien { nom: string; href: string; ajout?: boolean }
interface Module { id: string; nom: string; icone: LucideIcon; href: string; droit: string | null; sous?: SousLien[] }

/** Arborescence de la console : chaque module s'ouvre sur ses pages. */
const GROUPES: { titre?: string; modules: Module[] }[] = [
  { modules: [{ id: "accueil", nom: "Tableau de bord", icone: LayoutDashboard, href: "/", droit: null }] },
  {
    titre: "Liturgie",
    modules: [
      { id: "textes", nom: "Textes", icone: FileText, href: "/textes", droit: "textes", sous: [
        { nom: "Tous les textes", href: "/textes" },
        { nom: "Corrigés", href: "/textes?filtre=corriges" },
        { nom: "Brouillons", href: "/textes?filtre=brouillons" },
        { nom: "Masqués", href: "/textes?filtre=masques" },
        { nom: "Ajouter un texte", href: "/textes/nouveau", ajout: true },
      ] },
      { id: "messe", nom: "Messe du jour", icone: MessageSquareText, href: "/messe", droit: "messe", sous: [
        { nom: "Ce mois-ci", href: "/messe" },
      ] },
      { id: "conflits", nom: "Conflits AELF", icone: GitCompare, href: "/conflits", droit: "conflits", sous: [
        { nom: "À résoudre", href: "/conflits" },
        { nom: "Tous les conflits", href: "/conflits?statut=tous" },
      ] },
      { id: "calendrier", nom: "Calendrier", icone: CalendarDays, href: "/calendrier", droit: "calendrier" },
      { id: "bible", nom: "Bible", icone: BookMarked, href: "/bible", droit: "bible", sous: [
        { nom: "Tous les livres", href: "/bible" },
        { nom: "Psaumes", href: "/bible?livre=Ps" },
        { nom: "Évangiles", href: "/bible?livre=Mt" },
        { nom: "Chapitres corrigés", href: "/bible?corriges=1" },
      ] },
    ],
  },
  {
    titre: "Contenus",
    modules: [
      { id: "saints", nom: "Saints", icone: Sparkles, href: "/contenus/saints", droit: "saints", sous: [
        { nom: "Tous les saints", href: "/contenus/saints" },
        { nom: "Sans biographie", href: "/contenus/saints?filtre=sans-biographie" },
        { nom: "Sans image", href: "/contenus/saints?filtre=sans-image" },
        { nom: "Modifiés", href: "/contenus/saints?filtre=modifies" },
        { nom: "Supprimés", href: "/contenus/saints?filtre=supprimes" },
        { nom: "Ajouter un saint", href: "/contenus/saints/nouveau", ajout: true },
      ] },
      { id: "papes", nom: "Papes", icone: Crown, href: "/contenus/papes", droit: "papes", sous: [
        { nom: "Tous les papes", href: "/contenus/papes" },
        { nom: "Sans biographie", href: "/contenus/papes?filtre=sans-biographie" },
        { nom: "Sans image", href: "/contenus/papes?filtre=sans-image" },
        { nom: "Modifiés", href: "/contenus/papes?filtre=modifies" },
      ] },
      { id: "magistere", nom: "Magistère", icone: Library, href: "/magistere", droit: "magistere", sous: [
        { nom: "Vue d'ensemble", href: "/magistere" },
        { nom: "Documents des papes", href: "/magistere?groupe=Papes" },
        { nom: "Conciles", href: "/magistere?groupe=Conciles" },
        { nom: "Curie romaine", href: "/magistere?groupe=Curie+romaine" },
        { nom: "Écrits des papes", href: "/magistere?groupe=%C3%89crits+des+papes" },
        { nom: "Écrits des saints", href: "/magistere?groupe=%C3%89crits+des+saints" },
      ] },
      { id: "prieres", nom: "Prières", icone: BookOpenText, href: "/contenus/prieres", droit: "prieres", sous: [
        { nom: "Toutes les prières", href: "/contenus/prieres" },
        { nom: "Modifiées", href: "/contenus/prieres?filtre=modifies" },
        { nom: "Ajoutées", href: "/contenus/prieres?filtre=ajoutes" },
        { nom: "Supprimées", href: "/contenus/prieres?filtre=supprimes" },
        { nom: "Ajouter une prière", href: "/contenus/prieres/nouveau", ajout: true },
      ] },
      { id: "citations", nom: "Citations", icone: Quote, href: "/contenus/citations", droit: "citations", sous: [
        { nom: "Toutes les citations", href: "/contenus/citations" },
        { nom: "Modifiées", href: "/contenus/citations?filtre=modifies" },
        { nom: "Ajoutées", href: "/contenus/citations?filtre=ajoutes" },
        { nom: "Supprimées", href: "/contenus/citations?filtre=supprimes" },
        { nom: "Ajouter une citation", href: "/contenus/citations/nouveau", ajout: true },
      ] },
    ],
  },
  {
    titre: "Communauté",
    modules: [
      { id: "intentions", nom: "Intentions", icone: HandHeart, href: "/intentions", droit: "intentions", sous: [
        { nom: "À relire", href: "/intentions" },
        { nom: "Publiées", href: "/intentions?statut=publiee" },
        { nom: "Refusées", href: "/intentions?statut=refusee" },
        { nom: "Masquées", href: "/intentions?statut=masquee" },
        { nom: "Nouvelle intention", href: "/intentions?statut=en_attente&nouveau=1", ajout: true },
      ] },
      { id: "annonces", nom: "Annonces", icone: Megaphone, href: "/annonces", droit: "annonces", sous: [
        { nom: "Toutes les annonces", href: "/annonces" },
        { nom: "Nouvelle annonce", href: "/annonces?nouveau=1", ajout: true },
      ] },
      { id: "comptes", nom: "Comptes", icone: UserCog, href: "/comptes", droit: "comptes", sous: [
        { nom: "Tous les comptes", href: "/comptes" },
        { nom: "Créer un compte", href: "/comptes?nouveau=1", ajout: true },
      ] },
      { id: "soutiens", nom: "Soutiens", icone: HandCoins, href: "/abonnes", droit: "soutiens" },
    ],
  },
  {
    titre: "Administration",
    modules: [
      { id: "administrateurs", nom: "Administrateurs", icone: ShieldCheck, href: "/administrateurs", droit: "supreme", sous: [
        { nom: "Liste et droits", href: "/administrateurs" },
        { nom: "Ajouter un administrateur", href: "/administrateurs?ajouter=1", ajout: true },
      ] },
      { id: "journal", nom: "Journal", icone: History, href: "/journal", droit: "journal" },
      { id: "cles", nom: "Clés d'API", icone: KeyRound, href: "/cles", droit: "cles" },
      { id: "serveur", nom: "Serveur", icone: Server, href: "/serveur", droit: "supreme" },
      { id: "reglages", nom: "Réglages", icone: Settings2, href: "/reglages", droit: "reglages" },
    ],
  },
];

const dansModule = (m: Module, chemin: string) => (m.href === "/" ? chemin === "/" : chemin === m.href || chemin.startsWith(m.href + "/"));

const ICONES_GROUPES: Record<string, LucideIcon> = { Liturgie: BookOpenText, Contenus: Library, "Communauté": Users, Administration: ShieldCheck };

/**
 * Barre latérale : seuls les groupes (Liturgie, Contenus, Communauté, Administration) sont visibles.
 * Un clic sur un groupe déroule ses pages ; un seul groupe est ouvert à la fois.
 */
export function Navigation({ conflits, supreme, permissions }: { conflits?: number; supreme: boolean; permissions: string[] }) {
  const chemin = usePathname();
  const permis = (d: string | null) => d === null || supreme || (d !== "supreme" && permissions.includes(d));
  const groupes = GROUPES.map((g) => ({ ...g, modules: g.modules.filter((m) => permis(m.droit)) })).filter((g) => g.modules.length);
  const courant = groupes.find((g) => g.titre && g.modules.some((m) => dansModule(m, chemin)))?.titre ?? null;
  const [ouvert, setOuvert] = useState<string | null>(courant);

  // Le groupe de la page affichée s'ouvre seul quand on change de page.
  useEffect(() => { if (courant) setOuvert(courant); }, [courant]);

  return (
    <div className="arbre">
      {groupes.map((g) => {
        if (!g.titre) {
          return g.modules.map((m) => {
            const Icone = m.icone;
            return (
              <Link key={m.id} href={m.href} className="module" aria-current={dansModule(m, chemin) ? "page" : undefined}>
                <Icone size={18} strokeWidth={1.7} aria-hidden /><span>{m.nom}</span>
              </Link>
            );
          });
        }
        const IconeGroupe = ICONES_GROUPES[g.titre] ?? Library;
        const estOuvert = ouvert === g.titre;
        const actif = courant === g.titre;
        const totalConflits = g.modules.some((m) => m.id === "conflits") && conflits ? conflits : 0;
        return (
          <div key={g.titre} className={`module-bloc${estOuvert ? " ouvert" : ""}${actif ? " actif" : ""}`}>
            <button type="button" className="module groupe-bouton" aria-expanded={estOuvert} aria-controls={`groupe-${g.titre}`} onClick={() => setOuvert(estOuvert ? null : g.titre!)}>
              <IconeGroupe size={18} strokeWidth={1.7} aria-hidden /><span>{g.titre}</span>
              {!estOuvert && totalConflits ? <span className="compteur">{totalConflits > 999 ? "999+" : totalConflits}</span> : null}
              <ChevronDown size={15} className="chevron" aria-hidden />
            </button>
            <div className="sous" id={`groupe-${g.titre}`}>
              <div>
                {g.modules.map((m) => {
                  const Icone = m.icone;
                  return (
                    <Link key={m.id} href={m.href} tabIndex={estOuvert ? 0 : -1} aria-current={dansModule(m, chemin) ? "page" : undefined}>
                      <Icone size={15} strokeWidth={1.7} aria-hidden />
                      <span>{m.nom}</span>
                      {m.id === "conflits" && conflits ? <span className="compteur">{conflits > 999 ? "999+" : conflits}</span> : null}
                    </Link>
                  );
                })}
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}
