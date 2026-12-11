import Link from "next/link";
import { BookMarked, CircleUser, FilePlus2, GitCompare, HandCoins, HandHeart, Megaphone, Sparkles, Users } from "lucide-react";
import { admin, essayer, publique, API_PUBLIC } from "@/lib/api";
import { Erreur, messageClair } from "@/components/Erreur";
import { supabase } from "@/lib/supabase";
import { Courbe } from "@/components/Courbe";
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

const ACTIONS: Record<string, string> = { valider: "Validé", brouillon: "Brouillon", annuler: "Correction annulée", masquer: "Masqué" };
const nombre = (n: number) => n.toLocaleString("fr-FR");

function salutation() {
  const h = Number(new Intl.DateTimeFormat("fr-FR", { timeZone: "Europe/Rome", hour: "numeric" }).format(new Date()));
  return h < 5 || h >= 18 ? "Bonsoir" : "Bonjour";
}

export default async function TableauDeBord() {
  const moi = await requireAdmin();
  const s = await supabase();
  const date = new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Rome" }).format(new Date());
  const [etat, sante, base, jour] = await Promise.all([
    essayer(() => admin<Etat>("/etat")),
    essayer(() => publique<{ status: string }>("/etat")),
    s.rpc("stats_admin"),
    essayer(() => publique<{ celebration: { name: string; colors: string[] }; options?: { name: string }[] }>(`/calendrier/jour/${date}?calendrier=fr`)),
  ]);
  const st = base.data as { utilisateurs: number; actifs7: number; actifs30: number; soutiensActifs: number; intentionsEnAttente: number; parJour: { jour: string; n: number }[] } | null;
  if (!etat.ok) return (<><div className="titre-page"><h1>Tableau de bord</h1></div><Erreur message={etat.erreur} /></>);
  const e = etat.v;
  const totalTextes = Object.values(e.textes).reduce((a, b) => a + b, 0);
  // Nom écrit « Nom Prénom(s) » : le prénom usuel est le deuxième mot (sinon le premier).
  const mots = moi.nom.split(/\s+/).filter(Boolean);
  const prenom = (mots.length >= 3 ? mots[1] : mots[0]) ?? moi.nom;
  const raccourcis = [
    { droit: "textes", href: "/textes/nouveau", nom: "Ajouter un texte", icone: FilePlus2 },
    { droit: "conflits", href: "/conflits", nom: "Résoudre les conflits", icone: GitCompare },
    { droit: "saints", href: "/contenus/saints?filtre=sans-biographie", nom: "Compléter les saints", icone: Sparkles },
    { droit: "bible", href: "/bible", nom: "Relire la Bible", icone: BookMarked },
    { droit: "annonces", href: "/annonces?nouveau=1", nom: "Publier une annonce", icone: Megaphone },
    { droit: "comptes", href: "/comptes?nouveau=1", nom: "Créer un compte", icone: CircleUser },
  ].filter((r) => peut(moi, r.droit as never)).slice(0, 4);
  return (
    <>
      <div className="accueil">
        <section className="accueil-hero">
          <div>
            <div className="surtitre">Tableau de bord</div>
            <h1>{salutation()}, {prenom}</h1>
            <p>{moi.supreme ? "Vous avez la main sur tout Lux Lectio : textes, contenus, communauté et administrateurs." : "Voici l'état des modules qui vous sont confiés."}</p>
          </div>
          {jour.ok && (
            <div className="jour"><i className={`pastille c-${jour.v.celebration.colors[0] ?? "green"}`} aria-hidden />{jour.v.celebration.name}</div>
          )}
        </section>
        <div className="raccourcis">
          {raccourcis.map((r) => (
            <Link key={r.href} href={r.href} className="raccourci">
              <span className="tuile"><r.icone size={18} aria-hidden /></span>
              <strong>{r.nom}</strong>
            </Link>
          ))}
        </div>
      </div>

      <div className="grille" style={{ "--cols": 4 } as React.CSSProperties}>
        <section className="carte kpi"><div className="kpi-tete"><span className="meta">Actifs sur 7 jours</span><span className="tuile"><Users size={17} aria-hidden /></span></div><div className="stat">{st ? nombre(st.actifs7) : "—"}</div><span className="meta">{st ? `${nombre(st.utilisateurs)} comptes au total` : "Base injoignable"}</span></section>
        <section className="carte kpi"><div className="kpi-tete"><span className="meta">Soutiens actifs</span><span className="tuile"><HandCoins size={17} aria-hidden /></span></div><div className="stat">{st ? nombre(st.soutiensActifs) : "—"}</div><span className="meta">abonnements en cours</span></section>
        <section className="carte kpi"><div className="kpi-tete"><span className="meta">Intentions à relire</span><span className="tuile"><HandHeart size={17} aria-hidden /></span></div><div className="stat">{st ? nombre(st.intentionsEnAttente) : "—"}</div><span className="meta">avant publication</span></section>
        <section className="carte kpi"><div className="kpi-tete"><span className="meta">Conflits AELF</span><span className="tuile"><GitCompare size={17} aria-hidden /></span></div><div className="stat">{nombre(e.conflits.aResoudre)}</div><span className="meta">sur {nombre(e.conflits.total)} conflits</span></section>
      </div>

      <section className="carte">
        <div className="kpi-tete"><h2 style={{ margin: 0 }}>Utilisateurs actifs · 30 jours</h2><span className="meta">{st ? `${nombre(st.actifs30)} actifs sur 30 jours` : "Base de données injoignable"}</span></div>
        <Courbe points={st?.parJour ?? []} />
      </section>

      <div className="grille" style={{ "--cols": 3 } as React.CSSProperties}>
        <section className="carte kpi"><span className="meta">Textes liturgiques</span><div className="stat">{nombre(totalTextes)}</div><span className="meta">{e.zones.length} zones chargées</span></section>
        <section className="carte kpi"><span className="meta">Corrections validées</span><div className="stat">{nombre(e.corrections.validees)}</div><span className="meta">{nombre(e.corrections.brouillons)} brouillon{e.corrections.brouillons >= 2 ? "s" : ""} en attente</span></section>
        <section className="carte kpi"><span className="meta">Saints et bienheureux</span><div className="stat">{nombre(e.saints.total)}</div><span className="meta">{nombre(e.saints.sansBiographie)} sans biographie</span></section>
      </div>

      <div className="grille">
        <section className="carte">
          <h2>À faire</h2>
          {peut(moi, "conflits") && <Link className="ligne" href="/conflits"><span className="tuile"><GitCompare size={16} aria-hidden /></span><div className="corps"><strong>Conflits AELF</strong><div className="meta">Versions différentes d&apos;un même texte selon les années</div></div><span className="fin">{nombre(e.conflits.aResoudre)}</span></Link>}
          {peut(moi, "textes") && <Link className="ligne" href="/textes?filtre=brouillons"><span className="tuile"><FilePlus2 size={16} aria-hidden /></span><div className="corps"><strong>Brouillons à valider</strong><div className="meta">Corrections pas encore servies par l&apos;API</div></div><span className="fin">{nombre(e.corrections.brouillons)}</span></Link>}
          {peut(moi, "saints") && <Link className="ligne" href="/contenus/saints?filtre=sans-biographie"><span className="tuile"><Sparkles size={16} aria-hidden /></span><div className="corps"><strong>Saints sans biographie</strong><div className="meta">sur {nombre(e.saints.total)} saints et bienheureux</div></div><span className="fin">{nombre(e.saints.sansBiographie)}</span></Link>}
          {peut(moi, "intentions") && <Link className="ligne" href="/intentions"><span className="tuile"><HandHeart size={16} aria-hidden /></span><div className="corps"><strong>Intentions à relire</strong><div className="meta">Déposées par les utilisateurs</div></div><span className="fin">{st ? nombre(st.intentionsEnAttente) : "—"}</span></Link>}
        </section>
        <section className="carte">
          <h2>État du service</h2>
          <div className="ligne"><span className={`point ${sante.ok ? "ok" : "ko"}`} /><div className="corps"><strong>API Lux Lectio</strong><div className="meta">{API_PUBLIC}</div></div><span className="meta">{sante.ok ? "en ligne" : "injoignable"}</span></div>
          <div className="ligne"><span className={`point ${e.zones.length ? "ok" : "ko"}`} /><div className="corps"><strong>Textes liturgiques</strong><div className="meta">{e.zones.length ? e.zones.join(", ") : "aucune zone chargée"}</div></div></div>
          <div className="ligne"><span className={`point ${e.contenus ? "ok" : "ko"}`} /><div className="corps"><strong>Bible, magistère, saints</strong><div className="meta">{e.contenus ? "contenus chargés" : "contenus absents"}</div></div></div>
          <div className="ligne"><span className={`point ${base.error ? "ko" : "ok"}`} /><div className="corps"><strong>Base de données</strong><div className="meta">{base.error ? messageClair(base.error.message) : "Supabase · comptes, intentions, soutiens"}</div></div></div>
        </section>
      </div>

      {peut(moi, "journal") && <section className="carte">
        <div className="kpi-tete"><h2>Dernières corrections</h2><Link className="meta" href="/journal">Tout le journal</Link></div>
        {e.historique.length === 0 ? (
          <p className="vide">Aucune correction pour l&apos;instant.</p>
        ) : (
          <table className="tableau">
            <thead><tr><th>Date</th><th>Action</th><th>Texte</th><th>Zone</th><th>Par</th></tr></thead>
            <tbody>
              {e.historique.map((h, i) => (
                <tr key={i}>
                  <td>{new Date(h.date).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</td>
                  <td><span className={`etat ${h.action === "valider" ? "ok" : h.action === "brouillon" ? "attente" : "neutre"}`}>{ACTIONS[h.action] ?? h.action}</span></td>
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
