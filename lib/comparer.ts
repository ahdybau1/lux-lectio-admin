/**
 * Comparaison de deux versions d'un texte, partie par partie.
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */
import { libelle } from "./cles";

export interface Partie {
  chemin: string;
  libelle: string;
  a: string;
  b: string;
  differe: boolean;
}

const sansHtml = (t: string) =>
  t.replace(/<br\s*\/?>/gi, "\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&#39;|&rsquo;/g, "’").replace(/[ \t]+/g, " ").trim();

function feuilles(v: unknown, chemin: string[] = [], res = new Map<string, { libelle: string; texte: string }>()) {
  if (typeof v === "string") {
    const dernier = chemin.at(-1) ?? "";
    const parent = chemin.slice(0, -1).filter((x) => !/^\d+$/.test(x)).at(-1);
    res.set(chemin.join("."), { libelle: [parent ? libelle(parent) : null, libelle(dernier)].filter(Boolean).join(" · "), texte: sansHtml(v) });
  } else if (Array.isArray(v)) {
    v.forEach((x, i) => {
      const type = x && typeof x === "object" && typeof (x as Record<string, unknown>).type === "string" ? ((x as Record<string, unknown>).type as string) : String(i);
      feuilles(x, [...chemin, type], res);
    });
  } else if (v && typeof v === "object") {
    for (const [k, x] of Object.entries(v)) if (k !== "type") feuilles(x, [...chemin, k], res);
  }
  return res;
}

export function comparer(a: unknown, b: unknown): Partie[] {
  const fa = feuilles(a);
  const fb = feuilles(b);
  const chemins = [...new Set([...fa.keys(), ...fb.keys()])];
  return chemins.map((c) => {
    const x = fa.get(c)?.texte ?? "";
    const y = fb.get(c)?.texte ?? "";
    return { chemin: c, libelle: fa.get(c)?.libelle ?? fb.get(c)?.libelle ?? c, a: x, b: y, differe: x.replace(/\s+/g, " ") !== y.replace(/\s+/g, " ") };
  });
}

export type LigneDiff =
  | { type: "pareil"; a: string }
  | { type: "change"; a: string; b: string }
  | { type: "retire"; a: string }
  | { type: "ajoute"; b: string }
  | { type: "saut"; n: number };

/** Différence ligne par ligne (plus longue sous-suite commune), lignes identiques regroupées. */
export function diffLignes(a: string, b: string, contexte = 1): LigneDiff[] {
  const x = a.split("\n").map((l) => l.trim()).filter(Boolean);
  const y = b.split("\n").map((l) => l.trim()).filter(Boolean);
  const n = x.length;
  const m = y.length;
  const t: number[][] = Array.from({ length: n + 1 }, () => new Array<number>(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) t[i]![j] = x[i] === y[j] ? t[i + 1]![j + 1]! + 1 : Math.max(t[i + 1]![j]!, t[i]![j + 1]!);
  const brut: LigneDiff[] = [];
  let i = 0;
  let j = 0;
  while (i < n || j < m) {
    if (i < n && j < m && x[i] === y[j]) {
      brut.push({ type: "pareil", a: x[i]! });
      i++;
      j++;
    } else if (i < n && j < m && t[i + 1]![j]! === t[i]![j + 1]!) {
      brut.push({ type: "change", a: x[i]!, b: y[j]! });
      i++;
      j++;
    } else if (j < m && (i >= n || t[i]![j + 1]! >= t[i + 1]![j]!)) {
      brut.push({ type: "ajoute", b: y[j]! });
      j++;
    } else {
      brut.push({ type: "retire", a: x[i]! });
      i++;
    }
  }
  // Ne garder que `contexte` lignes identiques autour de chaque changement.
  const garder = brut.map((l, k) => l.type !== "pareil" || brut.slice(Math.max(0, k - contexte), k + contexte + 1).some((v) => v.type !== "pareil"));
  const res: LigneDiff[] = [];
  let saut = 0;
  brut.forEach((l, k) => {
    if (garder[k]) {
      if (saut) res.push({ type: "saut", n: saut });
      saut = 0;
      res.push(l);
    } else saut++;
  });
  if (saut) res.push({ type: "saut", n: saut });
  return res;
}

/** Mots communs / différents entre deux lignes, pour surligner ce qui change. */
export function diffMots(a: string, b: string): { a: { t: string; d: boolean }[]; b: { t: string; d: boolean }[] } {
  const x = a.split(/(\s+)/);
  const y = b.split(/(\s+)/);
  const t: number[][] = Array.from({ length: x.length + 1 }, () => new Array<number>(y.length + 1).fill(0));
  for (let i = x.length - 1; i >= 0; i--) for (let j = y.length - 1; j >= 0; j--) t[i]![j] = x[i] === y[j] ? t[i + 1]![j + 1]! + 1 : Math.max(t[i + 1]![j]!, t[i]![j + 1]!);
  const ra: { t: string; d: boolean }[] = [];
  const rb: { t: string; d: boolean }[] = [];
  let i = 0;
  let j = 0;
  while (i < x.length || j < y.length) {
    if (i < x.length && j < y.length && x[i] === y[j]) {
      ra.push({ t: x[i]!, d: false });
      rb.push({ t: y[j]!, d: false });
      i++;
      j++;
    } else if (j < y.length && (i >= x.length || t[i]![j + 1]! >= t[i + 1]![j]!)) rb.push({ t: y[j++]!, d: true });
    else ra.push({ t: x[i++]!, d: true });
  }
  return { a: ra, b: rb };
}
