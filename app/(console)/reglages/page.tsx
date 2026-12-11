import { requireDroit } from "@/lib/auth";
import { API, admin, essayer } from "@/lib/api";
import { Erreur } from "@/components/Erreur";

export default async function PageReglages() {
  await requireDroit("reglages");
  const etat = await essayer(() => admin<{ zones: string[]; textes: Record<string, number>; contenus: boolean }>("/etat"));
  return (
    <>
      <div className="titre-page"><h1>Réglages</h1></div>
      <section className="carte" style={{ maxWidth: 760 }}>
        <h2>Connexion à l&apos;API</h2>
        <div className="ligne"><div className="corps"><strong>Adresse</strong><div className="meta">LUXLECTIO_API_URL</div></div><code>{API}</code></div>
        <div className="ligne"><div className="corps"><strong>Clé d&apos;administration</strong><div className="meta">LUXLECTIO_ADMIN_KEY (gardée sur le serveur de la console)</div></div><span className={`etat ${process.env.LUXLECTIO_ADMIN_KEY ? "ok" : "attente"}`}>{process.env.LUXLECTIO_ADMIN_KEY ? "Définie" : "Manquante"}</span></div>
        <div className="ligne"><div className="corps"><strong>Nom dans le journal</strong><div className="meta">ADMIN_NOM</div></div>{process.env.ADMIN_NOM ?? "console"}</div>
        {!etat.ok ? <Erreur message={etat.erreur} /> : (
          <>
            <h2 style={{ marginTop: 18 }}>Textes chargés par l&apos;API</h2>
            {etat.v.zones.map((z) => <div className="ligne" key={z}><div className="corps"><strong>{z}</strong></div>{etat.v.textes[z]?.toLocaleString("fr-FR")} textes</div>)}
          </>
        )}
      </section>
    </>
  );
}
