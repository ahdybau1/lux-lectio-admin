/**
 * Accès à l'API Lux Lectio depuis le serveur de la console.
 * La clé d'administration ne quitte jamais le serveur.
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */
import "server-only";

export const API = (process.env.LUXLECTIO_API_URL ?? "http://127.0.0.1:8787").replace(/\/$/, "");
/** Adresse de l'API vue du navigateur (liens, images) : sur le serveur, l'adresse publique. */
export const API_PUBLIC = (process.env.LUXLECTIO_API_PUBLIC ?? API).replace(/\/$/, "");

export class ErreurApi extends Error {
  constructor(
    message: string,
    readonly statut: number,
  ) {
    super(message);
  }
}

async function appel<T>(chemin: string, init: RequestInit & { admin?: boolean } = {}): Promise<T> {
  const entetes: Record<string, string> = { Accept: "application/json" };
  if (init.body) entetes["Content-Type"] = "application/json";
  if (init.admin) {
    const cle = process.env.LUXLECTIO_ADMIN_KEY;
    if (!cle) throw new ErreurApi("LUXLECTIO_ADMIN_KEY n'est pas défini dans .env.local.", 500);
    entetes["x-admin-key"] = cle;
    // Le journal de l'API nomme l'administrateur réellement connecté.
    const moi = await import("./auth").then((m) => m.adminConnecte()).catch(() => null);
    entetes["x-admin-auteur"] = moi?.email ?? process.env.ADMIN_NOM ?? "console";
  }
  let r: Response;
  try {
    r = await fetch(API + chemin, { ...init, headers: { ...entetes, ...(init.headers as Record<string, string>) }, cache: "no-store" });
  } catch {
    throw new ErreurApi(`L'API ne répond pas à ${API}. Lancez-la : cd lux-lectio-api puis npm run lancer.`, 0);
  }
  const corps = (await r.json().catch(() => null)) as (T & { message?: string }) | null;
  if (!r.ok) throw new ErreurApi(corps?.message ?? `Erreur ${r.status}`, r.status);
  return corps as T;
}

/** Route d'administration (/v1/admin/...). */
export const admin = <T>(chemin: string, init?: RequestInit) => appel<T>(`/v1/admin${chemin}`, { ...init, admin: true });
/** Route publique de l'API (/v1/...). */
export const publique = <T>(chemin: string) => appel<T>(`/v1${chemin}`);

/** Exécute un appel ; renvoie l'erreur au lieu de la lever (pour l'afficher dans la page). */
export async function essayer<T>(f: () => Promise<T>): Promise<{ ok: true; v: T } | { ok: false; erreur: string }> {
  try {
    return { ok: true, v: await f() };
  } catch (e) {
    return { ok: false, erreur: e instanceof Error ? e.message : String(e) };
  }
}

export const ZONES = ["romain", "france", "afrique", "belgique", "canada", "luxembourg", "monaco", "suisse"] as const;
export const RESSOURCES = ["messes", "lectures", "laudes", "tierce", "sexte", "none", "vepres", "complies"] as const;
export const NOMS_RESSOURCES: Record<string, string> = {
  messes: "Messe",
  lectures: "Office des lectures",
  laudes: "Laudes",
  tierce: "Tierce",
  sexte: "Sexte",
  none: "None",
  vepres: "Vêpres",
  complies: "Complies",
};
export const NOMS_ZONES: Record<string, string> = {
  romain: "Romain",
  france: "France",
  afrique: "Afrique du Nord",
  belgique: "Belgique",
  canada: "Canada",
  luxembourg: "Luxembourg",
  monaco: "Monaco",
  suisse: "Suisse",
};

/** « 0 texte », « 1 texte », « 12 textes » (règle française : pluriel à partir de 2). */
export const compte = (n: number, mot: string, pluriel = `${mot}s`) => `${n.toLocaleString("fr-FR")} ${n >= 2 ? pluriel : mot}`;
