/** Fichier CSV lisible par Excel (séparateur « ; », BOM UTF-8 pour les accents). */
export function csv(entetes: string[], lignes: (string | number | null | undefined)[][]): string {
  const cellule = (v: string | number | null | undefined) => {
    const t = v === null || v === undefined ? "" : String(v);
    // Évite qu'un tableur exécute une formule glissée dans une cellule.
    const sur = /^[=+\-@\t\r]/.test(t) ? `'${t}` : t;
    return /[;"\n\r]/.test(sur) ? `"${sur.replace(/"/g, '""')}"` : sur;
  };
  return "﻿" + [entetes, ...lignes].map((l) => l.map(cellule).join(";")).join("\r\n");
}

export function reponseCsv(nom: string, contenu: string): Response {
  return new Response(contenu, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="${nom}"`, "cache-control": "no-store" } });
}
