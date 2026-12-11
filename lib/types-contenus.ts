/**
 * Description des contenus modifiables dans la console (saints, papes, prières, citations).
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */
import type { Champ } from "@/components/FormulaireFiche";

export interface TypeContenu {
  id: "saints" | "papes" | "prieres" | "citations";
  titre: string;
  singulier: string;
  nouveau?: string;
  suppression: boolean;
  filtres: { valeur: string; libelle: string }[];
  champs: Champ[];
}

const image = (dossier: string): Champ[] => [
  { nom: "imageUrl", libelle: "Image", type: "image", dossier, aide: "Envoyez un fichier ou collez une adresse https. Vide : l'image collectée est gardée.", largeur: "pleine" },
  { nom: "imageAuteur", libelle: "Auteur de l'image" },
  { nom: "imageLicence", libelle: "Licence de l'image", aide: "Ex. : Domaine public, CC BY-SA 4.0" },
  { nom: "imageSource", libelle: "Page source de l'image", type: "url", largeur: "pleine" },
];

const FILTRES_COMMUNS = [
  { valeur: "", libelle: "Tous" },
  { valeur: "modifies", libelle: "Modifiés" },
  { valeur: "ajoutes", libelle: "Ajoutés" },
];

export const TYPES: Record<string, TypeContenu> = {
  saints: {
    id: "saints",
    titre: "Saints",
    singulier: "saint",
    nouveau: "Nouveau saint",
    suppression: true,
    filtres: [...FILTRES_COMMUNS, { valeur: "sans-biographie", libelle: "Sans biographie" }, { valeur: "sans-image", libelle: "Sans image" }, { valeur: "supprimes", libelle: "Supprimés" }],
    champs: [
      { nom: "nom", libelle: "Nom", requis: true },
      { nom: "statut", libelle: "Statut", type: "liste", options: [{ valeur: "saint", libelle: "Saint" }, { valeur: "bienheureux", libelle: "Bienheureux" }, { valeur: "vénérable", libelle: "Vénérable" }, { valeur: "serviteur de Dieu", libelle: "Serviteur de Dieu" }] },
      { nom: "description", libelle: "Description courte", largeur: "pleine", aide: "Une ligne : « vierge et martyre », « évêque de Myre »…" },
      { nom: "naissance", libelle: "Naissance", aide: "AAAA ou AAAA-MM-JJ" },
      { nom: "mort", libelle: "Mort", aide: "AAAA ou AAAA-MM-JJ" },
      { nom: "fetes", libelle: "Fête(s)", aide: "MM-JJ, séparées par des virgules (ex. 12-13)", largeur: "pleine" },
      { nom: "biographieTexte", libelle: "Biographie", type: "grande-zone", aide: "Texte actuellement publié. Paragraphes séparés par une ligne vide ; une ligne « # Titre » crée un intertitre. Si vous le modifiez, votre version remplace celle de Wikipédia." },
      ...image("saints"),
    ],
  },
  papes: {
    id: "papes",
    titre: "Papes",
    singulier: "pape",
    suppression: false,
    filtres: [...FILTRES_COMMUNS.slice(0, 2), { valeur: "sans-biographie", libelle: "Sans biographie" }, { valeur: "sans-image", libelle: "Sans image" }],
    champs: [
      { nom: "description", libelle: "Description courte", largeur: "pleine" },
      { nom: "nomCivil", libelle: "Nom de naissance" },
      { nom: "naissance", libelle: "Naissance", aide: "AAAA ou AAAA-MM-JJ" },
      { nom: "mort", libelle: "Mort", aide: "AAAA ou AAAA-MM-JJ" },
      { nom: "biographieTexte", libelle: "Biographie", type: "grande-zone", aide: "Texte actuellement publié. Paragraphes séparés par une ligne vide. Si vous le modifiez, votre version remplace celle de Wikipédia." },
      ...image("papes"),
    ],
  },
  prieres: {
    id: "prieres",
    titre: "Prières",
    singulier: "prière",
    nouveau: "Nouvelle prière",
    suppression: true,
    filtres: [...FILTRES_COMMUNS, { valeur: "supprimes", libelle: "Supprimées" }],
    champs: [
      { nom: "titre", libelle: "Titre", requis: true },
      {
        nom: "categorie",
        libelle: "Catégorie",
        type: "liste",
        requis: true,
        options: [
          { valeur: "usuelles", libelle: "Prières usuelles" },
          { valeur: "mariales", libelle: "Prières à la Vierge Marie" },
          { valeur: "eucharistiques", libelle: "Saint-Sacrement" },
          { valeur: "esprit-saint", libelle: "Esprit Saint" },
          { valeur: "penitence", libelle: "Pénitence" },
          { valeur: "saints", libelle: "Prières aux saints" },
          { valeur: "Prières, litanies et hymnes (Wikisource)", libelle: "Litanies et hymnes" },
          { valeur: "Prières communes (Compendium)", libelle: "Prières communes (Compendium)" },
        ],
      },
      { nom: "francais", libelle: "Texte français", type: "grande-zone", aide: "Strophes ou paragraphes séparés par une ligne vide." },
      { nom: "latin", libelle: "Texte latin", type: "zone" },
      { nom: "reference", libelle: "Référence", aide: "Ex. : Mt 6, 9-13" },
      { nom: "source", libelle: "Source" },
      { nom: "aRelire", libelle: "Texte à relire avant publication", type: "case" },
    ],
  },
  citations: {
    id: "citations",
    titre: "Citations",
    singulier: "citation",
    nouveau: "Nouvelle citation",
    suppression: true,
    filtres: [...FILTRES_COMMUNS, { valeur: "supprimes", libelle: "Supprimées" }],
    champs: [
      { nom: "auteurNom", libelle: "Auteur", requis: true, aide: "Ex. : Thérèse de Lisieux" },
      { nom: "auteur", libelle: "Identifiant de l'auteur", aide: "Facultatif : Q… (saint Wikidata) ou identifiant du pape (ex. jean-paul-ii), pour l'afficher sur sa fiche." },
      { nom: "texte", libelle: "Citation", type: "zone", requis: true },
      { nom: "reference", libelle: "Référence", requis: true, aide: "Œuvre, chapitre, édition, page." },
      { nom: "oeuvre", libelle: "Œuvre" },
    ],
  },
};

/** Biographie (éléments titre / paragraphe) → texte modifiable dans le formulaire. */
export function biographieEnTexte(b: unknown): string {
  const elements = (b as { elements?: { type?: string; texte?: string; numero?: string }[] } | null)?.elements ?? [];
  return elements
    .filter((e) => e.texte && e.texte.trim())
    .map((e) => (e.type === "titre" ? `# ${e.texte!.trim()}` : `${e.numero ? `${e.numero}. ` : ""}${e.texte!.trim()}`))
    .join("\n\n");
}
