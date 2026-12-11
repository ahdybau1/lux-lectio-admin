/** Squelette affiché pendant le chargement d'une page. */
export default function Chargement() {
  return (
    <div className="squelette" aria-busy="true" aria-label="Chargement">
      <i className="titre" />
      <i style={{ width: "60%" }} />
      <div className="grille" style={{ "--cols": 3 } as React.CSSProperties}><i className="bloc" /><i className="bloc" /><i className="bloc" /></div>
      <i className="bloc" style={{ height: 260 }} />
    </div>
  );
}
