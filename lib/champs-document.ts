import type { Champ } from "@/components/FormulaireFiche";

export const GENRES = ["Encyclique", "Exhortation apostolique", "Exhortation apostolique post-synodale", "Constitution apostolique", "Lettre apostolique", "Motu proprio", "Bulle", "Lettre", "Constitution", "Déclaration", "Décret", "Document", "Texte conciliaire (à vérifier)"];

export const CHAMPS_DOCUMENT: Champ[] = [
  { nom: "titre", libelle: "Titre", requis: true, largeur: "pleine" },
  { nom: "genre", libelle: "Genre", type: "liste", options: GENRES.map((g) => ({ valeur: g, libelle: g })) },
  { nom: "date", libelle: "Date", aide: "AAAA-MM-JJ" },
  { nom: "langue", libelle: "Langue", type: "liste", options: [["fr", "Français"], ["la", "Latin"], ["it", "Italien"], ["en", "Anglais"], ["es", "Espagnol"], ["pt", "Portugais"], ["de", "Allemand"]].map(([v, l]) => ({ valeur: v!, libelle: l! })) },
  { nom: "source", libelle: "Source" },
  { nom: "droits", libelle: "Droits", aide: "Ex. : © Libreria Editrice Vaticana" },
  { nom: "texte", libelle: "Texte du document", type: "grande-zone", aide: "Paragraphes séparés par une ligne vide. « 12. … » garde le numéro ; « # Titre » crée un intertitre. Laisser vide pour garder le texte collecté." },
];
