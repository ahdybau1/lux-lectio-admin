import Link from "next/link";
import { requireDroit } from "@/lib/auth";
import { admin, essayer, publique } from "@/lib/api";
import { Erreur } from "@/components/Erreur";

interface Index { traduction: string; droits: string; livres: { id: string; nom: string; testament: string; chapitres: string[] }[]; modifies: string[] }

export default async function PageBible({ searchParams }: { searchParams: Promise<{ livre?: string; corriges?: string }> }) {
  await requireDroit("bible");
  const { livre, corriges } = await searchParams;
  const [r, editions] = await Promise.all([
    essayer(() => admin<Index>("/bible")),
    essayer(() => publique<{ editions: { id: string; nom: string }[] }>("/bibles")),
  ]);
  if (!r.ok) return (<><div className="titre-page"><h1>Bible</h1></div><Erreur message={r.erreur} /></>);
  const modifies = new Set(r.v.modifies);
  const choisi = r.v.livres.find((l) => l.id === livre) ?? null;
  if (corriges) {
    const liste = r.v.modifies.map((m) => { const [l, c] = m.split("--"); return { l: r.v.livres.find((x) => x.id === l), id: l!, c: c! }; });
    return (
      <>
        <div className="titre-page"><h1>Chapitres corrigés</h1><span className="meta">{liste.length} chapitre{liste.length >= 2 ? "s" : ""} dont le texte AELF est remplacé par votre version</span></div>
        <section className="carte">
          {liste.length === 0 ? <p className="vide">Aucun chapitre corrigé pour l&apos;instant.</p> : liste.map((x) => (
            <Link key={`${x.id}-${x.c}`} className="ligne" href={`/bible/${x.id}/${x.c}`}><div className="corps"><strong>{x.l?.nom ?? x.id} {x.c}</strong><div className="meta">{x.l?.testament === "ancien" ? "Ancien Testament" : "Nouveau Testament"}</div></div><span className="origine modifie">Corrigé</span></Link>
          ))}
        </section>
      </>
    );
  }
  const nbModifies = (id: string) => r.v.livres.find((l) => l.id === id)!.chapitres.filter((c) => modifies.has(`${id}--${c}`)).length;
  return (
    <>
      <div className="titre-page">
        <h1>Bible</h1>
        <span className="meta">{r.v.traduction} — {r.v.droits} · {modifies.size} chapitre{modifies.size > 1 ? "s" : ""} corrigé{modifies.size > 1 ? "s" : ""}</span>
      </div>
      {editions.ok && <section className="carte"><h2>Éditions disponibles dans l’application</h2><ul>{editions.v.editions.map(e => <li key={e.id}>{e.nom}</li>)}</ul></section>}
      <div className="deux-colonnes" style={{ gridTemplateColumns: "minmax(0, 1fr) minmax(0, 1.2fr)" }}>
        <section className="carte">
          {["ancien", "nouveau"].map((t) => (
            <div key={t}>
              <h2>{t === "ancien" ? "Ancien Testament" : "Nouveau Testament"}</h2>
              <div className="puces" style={{ flexWrap: "wrap", marginBottom: 14 }}>
                {r.v.livres.filter((l) => (l.id === "Ps" ? "ancien" : l.testament) === t).map((l) => (
                  <Link key={l.id} href={`/bible?livre=${l.id}`} className={`puce${l.id === livre ? " choisie" : ""}`} title={`${l.chapitres.length} chapitres`}>
                    {l.nom}{nbModifies(l.id) ? ` · ${nbModifies(l.id)}` : ""}
                  </Link>
                ))}
              </div>
            </div>
          ))}
        </section>
        <section className="carte">
          {!choisi ? <p className="vide">Choisissez un livre.</p> : (
            <>
              <h2>{choisi.nom}</h2>
              <div className="chapitres">
                {choisi.chapitres.map((c) => (
                  <Link key={c} href={`/bible/${choisi.id}/${c}`} className={modifies.has(`${choisi.id}--${c}`) ? "modifie" : undefined} title={modifies.has(`${choisi.id}--${c}`) ? "Corrigé" : undefined}>{c}</Link>
                ))}
              </div>
              <p className="meta" style={{ marginTop: 10 }}>Les chapitres en couleur ont été corrigés dans la console.</p>
            </>
          )}
        </section>
      </div>
    </>
  );
}
