"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BookMarked, BookOpenText, CalendarDays, ChevronDown, Crown, FileText, GitCompare, HandCoins, HandHeart, History, KeyRound,
  LayoutDashboard, Library, Megaphone, Quote, Server, Settings2, ShieldCheck, Sparkles, UserCog, type LucideIcon,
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

/** Le lien correspond-il à la page affichée (chemin et paramètres) ? */
function correspond(href: string, chemin: string, params: URLSearchParams): boolean {
  const [p, q = ""] = href.split("?");
  if (p !== chemin) return false;
  const attendus = new URLSearchParams(q);
  const utiles = [...params.keys()].filter((k) => !["page", "q", "k", "id", "version"].includes(k));
  if (utiles.length !== [...attendus.keys()].length) return false;
  return [...attendus.entries()].every(([k, v]) => params.get(k) === v);
}

const dansModule = (m: Module, chemin: string) => (m.href === "/" ? chemin === "/" : chemin === m.href || chemin.startsWith(m.href + "/"));

export function Navigation({ conflits, supreme, permissions }: { conflits?: number; supreme: boolean; permissions: string[] }) {
  const chemin = usePathname();
  const params = useSearchParams();
  const permis = (d: string | null) => d === null || supreme || (d !== "supreme" && permissions.includes(d));
  const courant = GROUPES.flatMap((g) => g.modules).find((m) => dansModule(m, chemin))?.id;
  const [ouverts, setOuverts] = useState<Set<string>>(() => new Set(courant ? [courant] : []));

  // Le module de la page affichée s'ouvre seul.
  useEffect(() => {
    if (courant) setOuverts((o) => (o.has(courant) ? o : new Set([...o, courant])));
  }, [courant]);

  const basculer = (id: string) => setOuverts((o) => {
    const n = new Set(o);
    if (n.has(id)) n.delete(id);
    else n.add(id);
    return n;
  });

  return (
    <div className="arbre">
      {GROUPES.map((g, i) => {
        const modules = g.modules.filter((m) => permis(m.droit));
        if (modules.length === 0) return null;
        return (
          <div className="groupe-nav" key={i}>
            {g.titre && <div className="groupe">{g.titre}</div>}
            {modules.map((m) => {
              const actif = dansModule(m, chemin);
              const ouvert = ouverts.has(m.id);
              const Icone = m.icone;
              const badge = m.id === "conflits" && conflits ? <span className="compteur">{conflits > 999 ? "999+" : conflits}</span> : null;
              if (!m.sous) {
                return (
                  <Link key={m.id} href={m.href} className="module" aria-current={actif ? "page" : undefined}>
                    <Icone size={18} strokeWidth={1.7} aria-hidden /><span>{m.nom}</span>{badge}
                  </Link>
                );
              }
              return (
                <div key={m.id} className={`module-bloc${ouvert ? " ouvert" : ""}${actif ? " actif" : ""}`}>
                  <button type="button" className="module" aria-expanded={ouvert} aria-controls={`sous-${m.id}`} onClick={() => basculer(m.id)}>
                    <Icone size={18} strokeWidth={1.7} aria-hidden /><span>{m.nom}</span>{badge}
                    <ChevronDown size={15} className="chevron" aria-hidden />
                  </button>
                  <div className="sous" id={`sous-${m.id}`}>
                    <div>
                      {m.sous.map((s) => (
                        <Link key={s.href} href={s.href} tabIndex={ouvert ? 0 : -1} className={s.ajout ? "ajout" : undefined} aria-current={correspond(s.href, chemin, params) ? "page" : undefined}>
                          {s.nom}
                        </Link>
                      ))}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}
