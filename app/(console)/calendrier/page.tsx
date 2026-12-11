import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { CalendarDays, Sparkles } from "lucide-react";
import { essayer, publique, NOMS_RESSOURCES, NOMS_ZONES, ZONES } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { Puces } from "@/components/Puces";

const CALENDRIER: Record<string, string> = { romain: "aelf-romain", france: "fr", afrique: "aelf-afrique", belgique: "be", canada: "ca", luxembourg: "lu", monaco: "mc", suisse: "ch" };
const MOIS = ["Janvier", "Février", "Mars", "Avril", "Mai", "Juin", "Juillet", "Août", "Septembre", "Octobre", "Novembre", "Décembre"];
const RANGS: Record<string, string> = { solemnity: "Solennité", feast: "Fête", memorial: "Mémoire", optional_memorial: "Mémoire facultative", weekday: "Férie", sunday: "Dimanche", commemoration: "Commémoraison" };

interface Jour { date: string; celebration: { name: string; rank: string; colors: string[] }; options: { name: string }[] }
interface JourApi {
  jour: { nom: string; rang: string; couleurs: string[]; options: { nom: string; rang: string }[]; reporteDu: string | null };
  ressources: Record<string, { cle: string | null; disponible: boolean; surLaFerie: string | null }>;
}

const iso = (d: Date) => d.toISOString().slice(0, 10);

export default async function PageCalendrier({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  await requireDroit("calendrier");
  const p = await searchParams;
  const zone = ZONES.includes(p.zone as never) ? p.zone! : "romain";
  const annee = Number(p.annee) || new Date().getFullYear();
  const jour = p.jour && /^\d{4}-\d{2}-\d{2}$/.test(p.jour) ? p.jour : iso(new Date());
  const [an, detail] = await Promise.all([
    essayer(() => publique<Jour[]>(`/calendar/year/${annee}?calendar=${CALENDRIER[zone]}`)),
    essayer(() => publique<JourApi>(`/jour/${jour}?zone=${zone}&textes=0`)),
  ]);
  const params = { zone, annee: String(annee) };
  const parDate = new Map(an.ok ? an.v.map((j) => [j.date, j]) : []);
  const lien = (d: string) => `/calendrier?${new URLSearchParams({ zone, annee: String(annee), jour: d })}`;
  return (
    <>
      <div className="titre-page">
        <h1>Calendrier</h1>
        <span className="meta">Calendrier liturgique calculé par le moteur, zone par zone</span>
      </div>
      <Puces base="/calendrier" params={params} nom="zone" options={ZONES.map((z) => ({ valeur: z, libelle: NOMS_ZONES[z]! }))} />
      <Puces base="/calendrier" params={{ zone, jour }} nom="annee" options={[annee - 1, annee, annee + 1].map((a) => ({ valeur: String(a), libelle: String(a) }))} />
      {!an.ok ? (
        <Erreur message={an.erreur} />
      ) : (
        <div className="deux-colonnes" style={{ gridTemplateColumns: "minmax(0,1fr) 320px" }}>
          <div className="annee">
            {MOIS.map((nom, m) => {
              const premier = new Date(Date.UTC(annee, m, 1));
              const decalage = (premier.getUTCDay() + 6) % 7;
              const nb = new Date(Date.UTC(annee, m + 1, 0)).getUTCDate();
              return (
                <section className="mois" key={nom}>
                  <h3>{nom}</h3>
                  <div className="jours">
                    {["L", "M", "M", "J", "V", "S", "D"].map((l, i) => <span className="lettre" key={i}>{l}</span>)}
                    {Array.from({ length: decalage }, (_, i) => <span key={`v${i}`} />)}
                    {Array.from({ length: nb }, (_, i) => {
                      const d = iso(new Date(Date.UTC(annee, m, i + 1)));
                      const j = parDate.get(d);
                      const couleur = j?.celebration.colors[0] ?? "green";
                      const fete = j && ["solemnity", "feast"].includes(j.celebration.rank);
                      return (
                        <Link key={d} href={lien(d)} className={`${d === jour ? "choisi" : ""} ${fete ? "fete" : ""}`} title={j?.celebration.name}>
                          {i + 1}
                          <i className={`c-${couleur}`} />
                        </Link>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
          <aside className="collant">
            <section className="carte">
              <h2>{new Date(jour + "T12:00:00").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</h2>
              {!detail.ok ? (
                <Erreur message={detail.erreur} />
              ) : (
                <>
                  <div className="ligne">
                    <span className="tuile"><CalendarDays size={18} strokeWidth={1.75} aria-hidden /></span>
                    <div className="corps"><strong>{detail.v.jour.nom}</strong><div className="meta">{RANGS[detail.v.jour.rang] ?? detail.v.jour.rang} · {detail.v.jour.couleurs.join(", ")}{detail.v.jour.reporteDu ? ` · reportée du ${detail.v.jour.reporteDu}` : ""}</div></div>
                  </div>
                  {detail.v.jour.options.map((o) => (
                    <div className="ligne" key={o.nom}>
                      <span className="tuile"><Sparkles size={18} strokeWidth={1.75} aria-hidden /></span>
                      <div className="corps"><strong>{o.nom}</strong><div className="meta">{RANGS[o.rang] ?? o.rang}</div></div>
                    </div>
                  ))}
                  <h3>Textes de ce jour</h3>
                  {Object.entries(detail.v.ressources).map(([r, x]) => (
                    <div className="ligne" key={r}>
                      <div className="corps">
                        <strong>{NOMS_RESSOURCES[r] ?? r}</strong>
                        <div className="meta"><code>{x.cle ?? "aucune clé"}</code>{x.surLaFerie ? ` (sur la férie ${x.surLaFerie})` : ""}</div>
                      </div>
                      {x.cle && x.disponible ? (
                        <Link className="fin" href={`/textes/${zone}/${r}/${x.cle}`}>Modifier</Link>
                      ) : (
                        <span className="etat attente">Manquant</span>
                      )}
                    </div>
                  ))}
                </>
              )}
            </section>
          </aside>
        </div>
      )}
    </>
  );
}
