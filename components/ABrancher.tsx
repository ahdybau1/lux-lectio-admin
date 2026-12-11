import { Database } from "lucide-react";

/** Écran qui dépend de la base de données (Supabase), pas encore connectée. */
export function ABrancher({ titre, ce }: { titre: string; ce: string[] }) {
  return (
    <>
      <div className="titre-page"><h1>{titre}</h1></div>
      <section className="carte" style={{ maxWidth: 720 }}>
        <div className="ligne">
          <span className="tuile"><Database size={18} strokeWidth={1.75} aria-hidden /></span>
          <div className="corps"><strong>Base de données à connecter</strong><div className="meta">Cet écran utilise les comptes de l&apos;application, gérés par Supabase.</div></div>
        </div>
        <h3>Ce qu&apos;il affichera</h3>
        <ul style={{ margin: 0, paddingLeft: 18 }}>{ce.map((x) => <li key={x} style={{ marginBottom: 4 }}>{x}</li>)}</ul>
      </section>
    </>
  );
}
