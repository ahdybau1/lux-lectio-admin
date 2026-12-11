import Link from "next/link";
import { admin, essayer, publique, API } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { supabase } from "@/lib/supabase";
import { Courbe } from "@/components/Courbe";
import { messageClair } from "@/components/Erreur";
import { peut, requireAdmin } from "@/lib/auth";

interface Etat {
  zones: string[];
  textes: Record<string, number>;
  conflits: { total: number; aResoudre: number };
  corrections: { validees: number; brouillons: number };
  saints: { total: number; sansBiographie: number };
  contenus: boolean;
  historique: { date: string; action: string; zone: string; ressource: string; cle: string; auteur: string }[];
}

const ACTIONS: Record<string, string> = { valider: "Validé", brouillon: "Brouillon", annuler: "Correction annulée" };
const nombre = (n: number) => n.toLocaleString("fr-FR");

export default async function TableauDeBord() {
  const moi = await requireAdmin();
  const s = await supabase();
  const [etat, sante, base] = await Promise.all([essayer(() => admin<Etat>("/etat")), essayer(() => publique<{ status: string }>("/health")), s.rpc("stats_admin")]);
  const st = base.data as { utilisateurs: number; actifs7: number; actifs30: number; soutiensActifs: number; intentionsEnAttente: number; parJour: { jour: string; n: number }[] } | null;
  if (!etat.ok) return (<><div className="titre-page"><h1>Tableau de bord</h1></div><Erreur message={etat.erreur} /></>);
  const e = etat.v;
  const totalTextes = Object.values(e.textes).reduce((a, b) => a + b, 0);
  return (
    <>
      <div className="titre-page">
        <h1>Tableau de bord</h1>
        <span className="meta">Vue d&apos;ensemble</span>
      </div>
      <div className="grille" style={{ "--cols": 4 } as React.CSSProperties}>
        <section className="carte"><div className="meta">Utilisateurs actifs (7 jours)</div><div className="stat">{st ? nombre(st.actifs7) : "—"}</div></section>
        <section className="carte"><div className="meta">Soutiens actifs</div><div className="stat">{st ? nombre(st.soutiensActifs) : "—"}</div></section>
        <section className="carte"><div className="meta">Intentions en attente</div><div className="stat">{st ? nombre(st.intentionsEnAttente) : "—"}</div></section>
        <section className="carte"><div className="meta">Conflits à résoudre</div><div className="stat">{nombre(e.conflits.aResoudre)}</div></section>
      </div>
      <section className="carte">
        <h2>Utilisateurs actifs · 30 jours</h2>
        <div className="meta">{st ? `${nombre(st.utilisateurs)} comptes · ${nombre(st.actifs30)} actifs sur 30 jours` : "Base de données injoignable"}</div>
        <Courbe points={st?.parJour ?? []} />
      </section>
      <div className="grille" style={{ "--cols": 3 } as React.CSSProperties}>
        <section className="carte"><div className="meta">Textes liturgiques (toutes zones)</div><div className="stat">{nombre(totalTextes)}</div></section>
        <section className="carte"><div className="meta">Corrections validées</div><div className="stat">{nombre(e.corrections.validees)}</div></section>
        <section className="carte"><div className="meta">Saints sans biographie</div><div className="stat">{nombre(e.saints.sansBiographie)}</div></section>
      </div>
      <div className="grille">
        <section className="carte">
          <h2>À faire</h2>
          {peut(moi, "conflits") && <Link className="ligne" href="/conflits"><div className="corps"><strong>Conflits AELF</strong><div className="meta">Versions différentes d&apos;un même texte selon les années</div></div><span className="fin">{nombre(e.conflits.aResoudre)}</span></Link>}
          {peut(moi, "textes") && <Link className="ligne" href="/textes?filtre=brouillons"><div className="corps"><strong>Brouillons à valider</strong></div><span className="fin">{nombre(e.corrections.brouillons)}</span></Link>}
          {peut(moi, "saints") && <Link className="ligne" href="/contenus/saints?filtre=sans-biographie"><div className="corps"><strong>Saints sans biographie</strong><div className="meta">sur {nombre(e.saints.total)} saints et bienheureux</div></div><span className="fin">{nombre(e.saints.sansBiographie)}</span></Link>}
          {peut(moi, "intentions") && <Link className="ligne" href="/intentions"><div className="corps"><strong>Intentions à relire</strong></div><span className="fin">{st ? nombre(st.intentionsEnAttente) : "—"}</span></Link>}
        </section>
        <section className="carte">
          <h2>État du service</h2>
          <div className="ligne"><div className="corps"><strong>API</strong><div className="meta">{API}</div></div><span className={`point ${sante.ok ? "ok" : "ko"}`} title={sante.ok ? "en ligne" : "injoignable"} /></div>
          <div className="ligne"><div className="corps"><strong>Textes liturgiques</strong><div className="meta">{e.zones.length ? `${e.zones.length} zones : ${e.zones.join(", ")}` : "aucune zone chargée"}</div></div><span className={`point ${e.zones.length ? "ok" : "ko"}`} /></div>
          <div className="ligne"><div className="corps"><strong>Bible, magistère, saints</strong></div><span className={`point ${e.contenus ? "ok" : "ko"}`} /></div>
          <div className="ligne"><div className="corps"><strong>Base de données (comptes, intentions, soutiens)</strong><div className="meta">{base.error ? messageClair(base.error.message) : "Supabase · Lux Lectio"}</div></div><span className={`point ${base.error ? "ko" : "ok"}`} /></div>
        </section>
      </div>
      {peut(moi, "journal") && <section className="carte">
        <h2>Dernières actions</h2>
        {e.historique.length === 0 ? (
          <p className="vide">Aucune correction pour l&apos;instant.</p>
        ) : (
          <table className="tableau">
            <thead><tr><th>Date</th><th>Action</th><th>Texte</th><th>Zone</th><th>Par</th></tr></thead>
            <tbody>
              {e.historique.map((h, i) => (
                <tr key={i}>
                  <td>{new Date(h.date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td>{ACTIONS[h.action] ?? h.action}</td>
                  <td><Link href={`/textes/${h.zone}/${h.ressource}/${h.cle}`}><code>{h.ressource}/{h.cle}</code></Link></td>
                  <td>{h.zone}</td>
                  <td>{h.auteur}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>}
    </>
  );
}
