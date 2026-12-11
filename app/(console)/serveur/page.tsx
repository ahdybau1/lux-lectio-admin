import { HardDrive, RefreshCcw, RotateCcw, Server } from "lucide-react";
import { requireSupreme } from "@/lib/auth";
import { admin, compte, essayer } from "@/lib/api";
import { Erreur } from "@/components/Erreur";
import { BoutonAction } from "@/components/BoutonAction";
import { ImportDonnees } from "@/components/ImportDonnees";
import { lancerMiseAJour, redemarrerApi } from "./actions";

interface Etat {
  node: string; demarre: string; memoire: number;
  disque: { libre: number; total: number } | null;
  dossiers: Record<string, { octets: number; fichiers: number } | null>;
  miseAJour: boolean;
}
const go = (o: number) => (o >= 1e9 ? `${(o / 1e9).toFixed(1)} Go` : `${Math.round(o / 1e6)} Mo`);
const NOMS: Record<string, string> = { textes: "Textes liturgiques", contenus: "Bible, magistère, saints…", corrections: "Corrections et clés" };

export default async function PageServeur() {
  await requireSupreme();
  const r = await essayer(() => admin<Etat>("/serveur"));
  return (
    <>
      <div className="titre-page">
        <div><h1>Serveur</h1><p className="meta" style={{ margin: "8px 0 0" }}>État, données et mises à jour du serveur qui héberge l&apos;API et la console.</p></div>
      </div>
      {!r.ok ? <Erreur message={r.erreur} /> : (
        <>
          <div className="grille" style={{ "--cols": 3 } as React.CSSProperties}>
            <section className="carte kpi"><div className="kpi-tete"><span className="meta">API démarrée</span><span className="tuile"><Server size={17} aria-hidden /></span></div><div className="stat" style={{ fontSize: 30 }}>{new Date(r.v.demarre).toLocaleString("fr-FR", { dateStyle: "short", timeStyle: "short" })}</div><span className="meta">Node {r.v.node} · mémoire {go(r.v.memoire)}</span></section>
            <section className="carte kpi"><div className="kpi-tete"><span className="meta">Disque libre</span><span className="tuile"><HardDrive size={17} aria-hidden /></span></div><div className="stat">{r.v.disque ? go(r.v.disque.libre) : "—"}</div><span className="meta">{r.v.disque ? `sur ${go(r.v.disque.total)}` : ""}</span></section>
            <section className="carte">
              <h2>Actions</h2>
              <div className="barre-actions" style={{ margin: 0 }}>
                <BoutonAction action={lancerMiseAJour} args={[]} classe="" confirmer="Récupérer la dernière version sur GitHub, compiler et redémarrer ? La console sera indisponible quelques minutes.">{r.v.miseAJour ? <><RefreshCcw size={16} aria-hidden /> Mettre à jour</> : "Mise à jour non configurée"}</BoutonAction>
                <BoutonAction action={redemarrerApi} args={[]} confirmer="Redémarrer l'API ?"><RotateCcw size={16} aria-hidden /> Redémarrer l&apos;API</BoutonAction>
              </div>
            </section>
          </div>
          <div className="deux-colonnes">
            <section className="carte">
              <h2>Importer des données</h2>
              <p className="meta">Sur ton PC, ouvre <code>lux-lectio-donnees</code>, sélectionne les dossiers <code>textes</code>, <code>contenus</code> et <code>corrections</code>, puis clic droit → <em>Compresser dans un fichier ZIP</em>. Glisse le fichier obtenu ici. Seuls les dossiers présents dans l&apos;archive sont remplacés.</p>
              <ImportDonnees />
            </section>
            <section className="carte">
              <h2>Données sur le serveur</h2>
              {Object.entries(r.v.dossiers).map(([d, t]) => (
                <div className="ligne" key={d}><span className={`point ${t ? "ok" : "ko"}`} /><div className="corps"><strong>{NOMS[d] ?? d}</strong><div className="meta"><code>{d}/</code></div></div><span className="meta">{t ? `${compte(t.fichiers, "fichier")} · ${go(t.octets)}` : "absent"}</span></div>
              ))}
            </section>
          </div>
        </>
      )}
    </>
  );
}
