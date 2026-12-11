"use server";

import { redirect } from "next/navigation";
import { checkPassword, closeSession, openSession } from "@/lib/auth";

export interface Etat {
  ok?: string;
  erreur?: string;
}

export async function connexion(_: Etat, donnees: FormData): Promise<Etat> {
  if (!process.env.ADMIN_PASSWORD) return { erreur: "ADMIN_PASSWORD n'est pas défini dans .env.local." };
  if (!checkPassword(String(donnees.get("motdepasse") ?? ""))) {
    await new Promise((r) => setTimeout(r, 700)); // ralentit les essais en série
    return { erreur: "Mot de passe incorrect." };
  }
  await openSession();
  redirect("/");
}

export async function deconnexion(): Promise<void> {
  await closeSession();
  redirect("/connexion");
}
