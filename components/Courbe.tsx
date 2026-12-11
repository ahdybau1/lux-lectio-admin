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
  return (
    <>
      <svg width="100%" height={H} viewBox={`0 0 ${L} ${H}`} preserveAspectRatio="none" role="img" aria-label="Utilisateurs actifs par jour sur 30 jours">
        <g stroke="#e6e2dc">{[0.25, 0.5, 0.75, 1].map((f) => <path key={f} d={`M${G} ${y(max * f)}H${L - G}`} />)}<path d={`M${G} ${H - 15}H${L - G}`} /></g>
        <path d={chemin} fill="none" stroke="#5a2d6b" strokeWidth={2.5} vectorEffect="non-scaling-stroke" />
        {jours.map((j, i) => <circle key={j.jour} cx={x(i)} cy={y(j.n)} r={2.5} fill="#5a2d6b"><title>{`${new Date(j.jour).toLocaleDateString("fr-FR")} : ${j.n}`}</title></circle>)}
      </svg>
      <div style={{ display: "flex", justifyContent: "space-between" }} className="meta"><span>J−30</span><span>J−20</span><span>J−10</span><span>Aujourd&apos;hui</span></div>
    </>
  );
}
