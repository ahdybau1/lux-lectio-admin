import { requireDroit } from "@/lib/auth";
import { chargerJournal, filtrerJournal } from "@/lib/journal";
import { csv, reponseCsv } from "@/lib/csv";

export async function GET(requete: Request) {
  const moi = await requireDroit("journal");
  const p = Object.fromEntries(new URL(requete.url).searchParams);
  const { lignes } = await chargerJournal(moi, 5000);
  const f = filtrerJournal(lignes, p);
  const jour = new Date().toISOString().slice(0, 10);
  return reponseCsv(`journal-lux-lectio-${jour}.csv`, csv(["Date", "Action", "Objet", "Où", "Par"], f.map((l) => [new Date(l.date).toLocaleString("fr-FR"), l.action, l.cible, l.ou, l.par])));
}
