import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { requireDroit } from "@/lib/auth";
import { admin, essayer, publique } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { EditeurAnnexes } from "@/components/EditeurAnnexes";
import type { Annexes } from "./actions";

const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet", "août", "septembre", "octobre", "novembre", "décembre"];
const NOMS_LECTURES: Record<string, string> = { lecture_1: "1re lecture", psaume: "Psaume", cantique: "Cantique", lecture_2: "2e lecture", sequence: "Séquence", evangile: "Évangile" };

interface Etat { date: string; publie: boolean; commentaire: boolean; priereUniverselle: boolean }
interface Lecture { type: string; ref?: string; titre?: string; contenu?: string }
interface JourApi {
  jour: { nom: string; couleurs: string[] };
  ressources: { messes?: { texte?: { messes?: { nom?: string; lectures: Lecture[] }[] } } };
}

const iso = (d: Date) => d.toISOString().slice(0, 10);
const aujourdhui = () => iso(new Date(Date.now() + 60 * 60 * 1000));
const sansBalises = (h: string) => h.replace(/<br\s*\/?>/gi, "\n").replace(/<\/p>/gi, "\n\n").replace(/<[^>]+>/g, "").replace(/&nbsp;/g, " ").replace(/\n{3,}/g, "\n\n").trim();

export default async function PageMesse({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireDroit("messe");
  const p = await searchParams;
  const jour = p.jour && /^\d{4}-\d{2}-\d{2}$/.test(p.jour) ? p.jour : aujourdhui();
  const mois = jour.slice(0, 7);
  const [an, m] = mois.split("-").map(Number) as [number, number];
  const [etats, annexes, detail] = await Promise.all([
    essayer(() => admin<{ jours: Etat[] }>(`/annexes?mois=${mois}`)),
    essayer(() => admin<Annexes & { date: string }>(`/annexes/${jour}`)),
    essayer(() => publique<JourApi>(`/jour/${jour}?ressources=messes`)),
  ]);
  const parDate = new Map(etats.ok ? etats.v.jours.map((e) => [e.date, e]) : []);
  const premier = new Date(Date.UTC(an, m - 1, 1));
  const decalage = (premier.getUTCDay() + 6) % 7;
  const nb = new Date(Date.UTC(an, m, 0)).getUTCDate();
  const autreMois = (delta: number) => iso(new Date(Date.UTC(an, m - 1 + delta, 1)));
  const messe = detail.ok ? detail.v.ressources.messes?.texte?.messes?.[0] : undefined;
  const existe = annexes.ok && (annexes.v.commentaire || annexes.v.priereUniverselle);
  const publies = etats.ok ? etats.v.jours.filter((e) => e.publie).length : 0;

  return (
    <>
      <div className="titre-page">
        <h1>Messe du jour</h1>
        <span className="meta">Commentaire des textes et prière universelle, rédigés et relus avant publication · {publies} jour{publies > 1 ? "s" : ""} publié{publies > 1 ? "s" : ""} en {MOIS[m - 1]}</span>
      </div>
      <div className="deux-colonnes" style={{ gridTemplateColumns: "320px minmax(0,1fr)" }}>
        <aside className="collant">
          <section className="carte mois-annexes">
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <Link className="bouton secondaire" href={`/messe?jour=${autreMois(-1)}`} aria-label="Mois précédent"><ChevronLeft size={16} aria-hidden /></Link>
              <h2 style={{ margin: 0, textTransform: "capitalize" }}>{MOIS[m - 1]} {an}</h2>
              <Link className="bouton secondaire" href={`/messe?jour=${autreMois(1)}`} aria-label="Mois suivant"><ChevronRight size={16} aria-hidden /></Link>
            </div>
            <div className="jours" style={{ marginTop: 12 }}>
              {["L", "M", "M", "J", "V", "S", "D"].map((l, i) => <span className="lettre" key={i}>{l}</span>)}
              {Array.from({ length: decalage }, (_, i) => <span key={`v${i}`} />)}
              {Array.from({ length: nb }, (_, i) => {
                const d = iso(new Date(Date.UTC(an, m - 1, i + 1)));
                const e = parDate.get(d);
                return (
                  <Link key={d} href={`/messe?jour=${d}`} className={`${d === jour ? "choisi" : ""} ${e?.publie ? "fete" : ""}`} title={e ? (e.publie ? "Publié" : "Brouillon") : "Rien de rédigé"}>
                    {i + 1}
                    <i className={e?.publie ? "c-green" : e ? "c-rose" : ""} />
                  </Link>
                );
              })}
            </div>
            <p className="meta" style={{ marginTop: 10 }}>Point vert : publié · point rose : brouillon.</p>
          </section>
          {messe && (
            <section className="carte" style={{ marginTop: 16 }}>
              <h2>Textes du jour</h2>
              {detail.ok && <p className="meta">{detail.v.jour.nom}</p>}
              {messe.lectures.map((l, k) => (
                <details key={k} className="lecture-reference">
                  <summary><strong>{NOMS_LECTURES[l.type] ?? l.type}</strong> {l.ref && <span className="meta">{l.ref}</span>}</summary>
                  {l.contenu && <p style={{ whiteSpace: "pre-line", fontFamily: "var(--reading)", lineHeight: 1.6 }}>{sansBalises(l.contenu)}</p>}
                </details>
              ))}
            </section>
          )}
        </aside>
        <div>
          <h2 style={{ marginTop: 0 }}>{new Date(jour + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h2>
          {!annexes.ok ? <Erreur message={annexes.erreur} /> : <EditeurAnnexes key={jour} date={jour} initial={existe ? annexes.v : null} />}
        </div>
      </div>
    </>
  );
}
