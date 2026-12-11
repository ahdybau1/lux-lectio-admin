import Link from "next/link";

/** Barre de filtres : chaque puce est un lien qui change un paramètre de l'adresse. */
export function Puces({ base, params, nom, options }: { base: string; params: Record<string, string | undefined>; nom: string; options: { valeur: string; libelle: string }[] }) {
  return (
    <div className="puces" role="group">
      {options.map((o) => {
        const q = new URLSearchParams(Object.entries({ ...params, [nom]: o.valeur, page: undefined }).filter(([, v]) => v) as [string, string][]);
        const actif = (params[nom] ?? "") === o.valeur;
        return (
          <Link key={o.valeur || "tous"} className="puce" aria-current={actif ? "true" : undefined} href={`${base}?${q}`}>
            {o.libelle}
          </Link>
        );
      })}
    </div>
  );
}
