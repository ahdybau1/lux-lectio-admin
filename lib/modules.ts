/**
 * Modules de la console. L'administrateur suprême a tout ; les autres, ce qu'il leur accorde.
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */

export const MODULES = [
  { id: "textes", nom: "Textes liturgiques", groupe: "Liturgie" },
  { id: "messe", nom: "Commentaire et prière universelle", groupe: "Liturgie" },
  { id: "conflits", nom: "Conflits AELF", groupe: "Liturgie" },
  { id: "calendrier", nom: "Calendrier", groupe: "Liturgie" },
  { id: "bible", nom: "Bible", groupe: "Liturgie" },
  { id: "saints", nom: "Saints", groupe: "Contenus" },
  { id: "papes", nom: "Papes", groupe: "Contenus" },
  { id: "magistere", nom: "Magistère", groupe: "Contenus" },
  { id: "prieres", nom: "Prières", groupe: "Contenus" },
  { id: "citations", nom: "Citations", groupe: "Contenus" },
  { id: "intentions", nom: "Intentions", groupe: "Communauté" },
  { id: "annonces", nom: "Annonces", groupe: "Communauté" },
  { id: "comptes", nom: "Comptes des utilisateurs", groupe: "Communauté" },
  { id: "soutiens", nom: "Soutiens et paiements", groupe: "Communauté" },
  { id: "journal", nom: "Journal", groupe: "Suivi" },
  { id: "cles", nom: "Clés d'API", groupe: "Suivi" },
  { id: "reglages", nom: "Réglages", groupe: "Suivi" },
] as const;

export type Module = (typeof MODULES)[number]["id"];

/** Module d'une page de contenus (/contenus/saints → saints). */
export const moduleContenu = (type: string): Module => (["saints", "papes", "prieres", "citations"].includes(type) ? (type as Module) : "saints");
