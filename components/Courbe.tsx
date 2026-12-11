/** Courbe des utilisateurs actifs par jour sur 30 jours (SVG, sans bibliothèque). */
export function Courbe({ points }: { points: { jour: string; n: number }[] }) {
  const jours: { jour: string; n: number }[] = [];
  const parJour = new Map(points.map((p) => [p.jour, p.n]));
  for (let i = 29; i >= 0; i--) {
    const d = new Date(Date.now() - i * 86400000).toISOString().slice(0, 10);
    jours.push({ jour: d, n: parJour.get(d) ?? 0 });
  }
  const max = Math.max(1, ...jours.map((j) => j.n));
  const L = 760, H = 170, G = 25;
  const x = (i: number) => G + (i * (L - 2 * G)) / 29;
  const y = (n: number) => H - 15 - (n / max) * (H - 40);
  const chemin = jours.map((j, i) => `${i ? "L" : "M"}${x(i).toFixed(1)} ${y(j.n).toFixed(1)}`).join(" ");
  const aire = `${chemin} L${x(29).toFixed(1)} ${H - 15} L${x(0).toFixed(1)} ${H - 15} Z`;
  return (
    <>
      <svg width="100%" height={H} viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" role="img" aria-label="Utilisateurs actifs par jour sur 30 jours">
        <defs>
          <linearGradient id="aire-courbe" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stopColor="#8a2a78" stopOpacity="0.28" /><stop offset="1" stopColor="#8a2a78" stopOpacity="0" /></linearGradient>
        </defs>
        <g stroke="#ece4da" strokeDasharray="3 5">{[0.25, 0.5, 0.75, 1].map((f) => <path key={f} d={`M${G} ${y(max * f)}H${L - G}`} />)}<path d={`M${G} ${H - 15}H${L - G}`} /></g>
        <path d={aire} fill="url(#aire-courbe)" className="courbe-aire" />
        <path d={chemin} fill="none" stroke="#6b1a5f" strokeWidth={2.5} strokeLinejoin="round" pathLength={1} className="courbe-trait" />
        {jours.map((j, i) => <circle key={j.jour} cx={x(i)} cy={y(j.n)} r={3} fill="#fffdfa" stroke="#6b1a5f" strokeWidth={1.5} className="courbe-point"><title>{`${new Date(j.jour).toLocaleDateString("fr-FR")} : ${j.n}`}</title></circle>)}
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between" }} className="meta"><span>J−30</span><span>J−20</span><span>J−10</span><span>Aujourd&apos;hui</span></div>
    </>
  );
}
