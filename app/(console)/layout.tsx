import type { Metadata } from "next";
import { Suspense } from "react";
import { requireAdmin } from "@/lib/auth";
import { API, admin, essayer } from "@/lib/api";
import { Navigation } from "@/components/Navigation";
import { Coquille } from "@/components/Coquille";
import { deconnexion } from "../actions";

export const metadata: Metadata = { title: "Console" };

function initiales(nom: string) {
  return nom.split(/\s+/).filter(Boolean).slice(0, 2).map((m) => m[0]!.toUpperCase()).join("") || "AD";
}

interface Jour { celebration: { name: string; colors: string[] }; season: string }

/** Jour liturgique d'aujourd'hui (heure de Rome), affiché en haut de la console. */
async function jourLiturgique(): Promise<Jour | null> {
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
  try {
    const r = await fetch(`${API}/v1/calendrier/jour/${date}?calendrier=fr`, { next: { revalidate: 3600 } });
    return r.ok ? ((await r.json()) as Jour) : null;
  } catch {
    return null;
  }
}

export default async function ConsoleLayout({ children }: { children: React.ReactNode }) {
  const moi = await requireAdmin();
  const [etat, jour] = await Promise.all([essayer(() => admin<{ conflits: { aResoudre: number } }>("/etat")), jourLiturgique()]);
  const aujourdhui = new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Rome", weekday: "long", day: "numeric", month: "long" }).format(new Date());
  return (
    <Coquille
      compte={{ nom: moi.nom, email: moi.email, initiales: initiales(moi.nom), supreme: moi.supreme }}
      deconnexion={deconnexion}
      jour={
        <div className="jour-liturgique" title={jour?.celebration.name ?? aujourdhui}>
          <i className={`pastille c-${jour?.celebration.colors[0] ?? "green"}`} aria-hidden />
          <span><small>{aujourdhui}</small>{jour?.celebration.name ?? "Calendrier indisponible"}</span>
        </div>
      }
      barre={
        <Suspense fallback={null}>
          <Navigation conflits={etat.ok && (moi.supreme || moi.permissions.includes("conflits")) ? etat.v.conflits.aResoudre : undefined} supreme={moi.supreme} permissions={moi.permissions} />
        </Suspense>
      }
    >
      {children}
    </Coquille>
  );
}
