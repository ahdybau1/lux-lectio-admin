import type { Champ } from "@/components/FormulaireFiche";

export const GENRES = ["Encyclique", "Exhortation apostolique", "Exhortation apostolique post-synodale", "Constitution apostolique", "Lettre apostolique", "Motu proprio", "Bulle", "Lettre", "Constitution", "Déclaration", "Décret", "Document", "Texte conciliaire (à vérifier)"];

export const CHAMPS_DOCUMENT: Champ[] = [
  { nom: "titre", libelle: "Titre", requis: true, largeur: "pleine" },
  { nom: "genre", libelle: "Genre", type: "liste", options: GENRES.map((g) => ({ valeur: g, libelle: g })) },
  { nom: "date", libelle: "Date", aide: "AAAA-MM-JJ" },
  { nom: "langue", libelle: "Langue", type: "liste", options: [["fr", "Français"], ["la", "Latin"], ["it", "Italien"], ["en", "Anglais"], ["es", "Espagnol"], ["pt", "Portugais"], ["de", "Allemand"]].map(([v, l]) => ({ valeur: v!, libelle: l! })) },
  { nom: "source", libelle: "Source" },
  { nom: "droits", libelle: "Droits", aide: "Ex. : © Libreria Editrice Vaticana" },
  { nom: "texte", libelle: "Texte du document", type: "grande-zone", aide: "Paragraphes séparés par une ligne vide. « 12. … » garde le numéro ; « # Titre » crée un intertitre. Si vous ne touchez pas au texte, il reste tel quel." },
];

/** Empreinte du texte affiché : le texte n'est envoyé que s'il a été modifié. */
export function empreinteTexte(t: string): string {
  let h = 2166136261;
  for (let i = 0; i < t.length; i++) h = Math.imul(h ^ t.charCodeAt(i), 16777619);
  return `${t.length}-${(h >>> 0).toString(36)}`;
}
