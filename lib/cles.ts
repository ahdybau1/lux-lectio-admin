/**
 * Titre lisible d'une clé de texte (avent-semaine-2-jeudi → « Jeudi, 2e semaine de l'Avent »).
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */

const JOURS: Record<string, string> = { lundi: "Lundi", mardi: "Mardi", mercredi: "Mercredi", jeudi: "Jeudi", vendredi: "Vendredi", samedi: "Samedi", dimanche: "Dimanche" };
const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const ord = (n: string) => (Number(n) === 1 ? "1re" : `${Number(n)}e`);
const cap = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);

export function titreDeCle(cle: string): string {
  let m: RegExpExecArray | null;
  if ((m = /^veille-(.+)$/.exec(cle))) return `Veille de : ${titreDeCle(m[1]!)}`;
  if ((m = /^to-dimanche-(\d+)-([ABC])$/.exec(cle))) return `${ord(m[1]!)} dimanche du Temps ordinaire (année ${m[2]})`;
  if ((m = /^to-semaine-(\d+)-(\w+?)(?:-(I|II))?$/.exec(cle))) return `${JOURS[m[2]!] ?? cap(m[2]!)}, ${ord(m[1]!)} semaine du Temps ordinaire${m[3] ? ` (année ${m[3]})` : ""}`;
  if ((m = /^avent-dimanche-(\d)-([ABC])$/.exec(cle))) return `${ord(m[1]!)} dimanche de l'Avent (année ${m[2]})`;
  if ((m = /^avent-semaine-(\d)-(\w+)$/.exec(cle))) return `${JOURS[m[2]!] ?? cap(m[2]!)}, ${ord(m[1]!)} semaine de l'Avent`;
  if ((m = /^avent-(\d{1,2})-decembre(?:-(\w+))?$/.exec(cle))) return `${m[1]} décembre (Avent)${m[2] ? `, ${m[2]}` : ""}`;
  if ((m = /^careme-cendres-(\w+)$/.exec(cle))) return m[1] === "mercredi" ? "Mercredi des Cendres" : `${JOURS[m[1]!] ?? cap(m[1]!)} après les Cendres`;
  if ((m = /^careme-dimanche-(\d)-([ABC])$/.exec(cle))) return `${ord(m[1]!)} dimanche de Carême (année ${m[2]})`;
  if ((m = /^careme-semaine-(\d)-(\w+)$/.exec(cle))) return `${JOURS[m[2]!] ?? cap(m[2]!)}, ${ord(m[1]!)} semaine de Carême`;
  if ((m = /^paques-dimanche-(\d)-([ABC])$/.exec(cle))) return `${ord(m[1]!)} dimanche de Pâques (année ${m[2]})`;
  if ((m = /^paques-semaine-(\d)-(\w+)$/.exec(cle))) return `${JOURS[m[2]!] ?? cap(m[2]!)}, ${ord(m[1]!)} semaine de Pâques`;
  if ((m = /^paques-octave-(\w+)$/.exec(cle))) return `${JOURS[m[1]!] ?? cap(m[1]!)} dans l'octave de Pâques`;
  if ((m = /^semaine-sainte-(\w+)$/.exec(cle))) return `${JOURS[m[1]!] ?? cap(m[1]!)} saint`;
  if ((m = /^noel-(\d{1,2})-janvier$/.exec(cle))) return `${m[1]} janvier (temps de Noël)`;
  if ((m = /^apres-epiphanie-(\w+)$/.exec(cle))) return `${JOURS[m[1]!] ?? cap(m[1]!)} après l'Épiphanie`;
  if ((m = /^saint-(.+?)(?:-dimanche-([ABC]))?$/.exec(cle))) return `Sanctoral : ${m[1]!.replace(/-/g, " ")}${m[2] ? ` (dimanche, année ${m[2]})` : ""}`;
  if (cle === "samedi-vierge-marie") return "Samedi : mémoire de la Vierge Marie";
  if ((m = /^(\d{2})-(\d{2})$/.exec(cle))) return `${Number(m[2])} ${MOIS[Number(m[1]) - 1]}`;
  return cap(cle.replace(/-([ABC])$/, " (année $1)").replace(/-/g, " "));
}

/** Libellés des champs des textes AELF. */
export const LIBELLES: Record<string, string> = {
  lecture_1: "Première lecture",
  lecture_2: "Deuxième lecture",
  lecture_3: "Troisième lecture",
  psaume: "Psaume",
  cantique: "Cantique",
  evangile: "Évangile",
  sequence: "Séquence",
  epitre: "Épître",
  titre: "Titre",
  ref: "Référence",
  reference: "Référence",
  contenu: "Texte",
  texte: "Texte",
  intro_lue: "Introduction lue",
  refrain_psalmique: "Refrain",
  ref_refrain: "Référence du refrain",
  verset_evangile: "Verset d'acclamation",
  ref_verset: "Référence du verset",
  nom: "Nom",
  introduction: "Introduction",
  hymne: "Hymne",
  antienne_invitatoire: "Antienne de l'invitatoire",
  psaume_invitatoire: "Psaume invitatoire",
  pericope: "Parole de Dieu",
  repons: "Répons",
  intercession: "Intercession",
  notre_pere: "Notre Père",
  oraison: "Oraison",
  benediction: "Bénédiction",
  cantique_mariale: "Cantique de Marie",
  cantique_zacharie: "Cantique de Zacharie",
  cantique_symeon: "Cantique de Syméon",
  auteur: "Auteur",
  editeur: "Éditeur",
};

export function libelle(cle: string): string {
  if (LIBELLES[cle]) return LIBELLES[cle]!;
  const m = /^(antienne|psaume|cantique)_(\d+)$/.exec(cle);
  if (m) return `${cap(m[1]!)} ${m[2]}`;
  return cap(cle.replace(/_/g, " "));
}
