import { requireDroit } from "@/lib/auth";
import Link from "next/link";
import { admin, essayer } from "@/lib/api";
import { Erreur } from "@/components/Erreur";

interface Collections { collections: { id: string; nom: string; groupe: string; nombre: number }[] }

export default async function PageMagistere() {
  await requireDroit("magistere");
  const r = await essayer(() => admin<Collections>("/collections"));
  const groupes = r.ok ? [...new Set(r.v.collections.map((c) => c.groupe))] : [];
  return (
    <>
      <div className="titre-page"><h1>Magistère</h1><span className="meta">Documents des papes, des conciles et de la Doctrine de la Foi ; écrits des papes et des saints</span></div>
      {!r.ok ? <Erreur message={r.erreur} /> : (
        <div className="grille" style={{ "--cols": 3 } as React.CSSProperties}>
          {groupes.map((g) => (
            <section className="carte" key={g}>
              <h2>{g}</h2>
              {r.v.collections.filter((c) => c.groupe === g).map((c) => (
                <Link key={c.id} className="ligne" href={`/magistere/${c.id}`}><div className="corps"><strong>{c.nom}</strong></div><span className="fin">{c.nombre}</span></Link>
              ))}
            </section>
          ))}
        </div>
      )}
    </>
  );
}
