import { describe, expect, it } from "vitest";
import { comparer, diffLignes, diffMots } from "./comparer";
import { titreDeCle } from "./cles";

describe("comparaison des versions", () => {
  it("ne montre que la ligne changée, avec une ligne de contexte", () => {
    const a = ["un", "deux", "trois", "quatre", "Parole du Seigneur."].join("\n");
    const b = ["un", "deux", "trois", "quatre", "Parole du Seigneur Dieu."].join("\n");
    expect(diffLignes(a, b)).toEqual([{ type: "saut", n: 3 }, { type: "pareil", a: "quatre" }, { type: "change", a: "Parole du Seigneur.", b: "Parole du Seigneur Dieu." }]);
  });
  it("surligne les mots ajoutés", () => {
    const m = diffMots("Parole du Seigneur.", "Parole du Seigneur Dieu.");
    expect(m.b.filter((x) => x.d).map((x) => x.t).join("")).toContain("Dieu.");
  });
  it("compare deux messes partie par partie, sans le HTML", () => {
    const a = { messes: [{ lectures: [{ type: "evangile", contenu: "<p>Heureux<br />les pauvres</p>" }] }] };
    const b = { messes: [{ lectures: [{ type: "evangile", contenu: "<p>Heureux<br />les doux</p>" }] }] };
    const p = comparer(a, b).filter((x) => x.differe);
    expect(p).toHaveLength(1);
    expect(p[0]!.libelle).toBe("Évangile · Texte");
    expect(p[0]!.a).toBe("Heureux\nles pauvres");
  });
});

describe("titres des clés", () => {
  it("rend les clés lisibles", () => {
    expect(titreDeCle("avent-semaine-2-jeudi")).toBe("Jeudi, 2e semaine de l'Avent");
    expect(titreDeCle("to-dimanche-07-B")).toBe("7e dimanche du Temps ordinaire (année B)");
    expect(titreDeCle("to-semaine-02-lundi-I")).toBe("Lundi, 2e semaine du Temps ordinaire (année I)");
    expect(titreDeCle("veille-noel")).toBe("Veille de : Noel");
  });
});
