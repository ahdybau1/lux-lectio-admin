import { requireSupreme } from "@/lib/auth";
import { API } from "@/lib/api";

/** Relais vers l'API pour l'import des données : la clé d'administration ne quitte jamais le serveur. */
async function relayer(requete: Request, methode: "POST" | "PUT") {
  await requireSupreme();
  const url = new URL(requete.url);
  const etape = url.searchParams.get("etape");
  const id = url.searchParams.get("id") ?? "";
  if (id && !/^[0-9a-f-]{36}$/.test(id)) return Response.json({ message: "Envoi inconnu." }, { status: 400 });
  const chemin = etape === "debut" ? "/v1/admin/donnees/envoi" : etape === "fin" ? `/v1/admin/donnees/envoi/${id}/fin` : `/v1/admin/donnees/envoi/${id}?debut=${Number(url.searchParams.get("debut") ?? 0)}`;
  const r = await fetch(`${API}${chemin}`, {
    method: methode,
    headers: { "x-admin-key": process.env.LUXLECTIO_ADMIN_KEY ?? "", "content-type": methode === "PUT" ? "application/octet-stream" : "application/json" },
    body: methode === "PUT" ? await requete.arrayBuffer() : await requete.text(),
  });
  return new Response(await r.text(), { status: r.status, headers: { "content-type": "application/json" } });
}

export const POST = (r: Request) => relayer(r, "POST");
export const PUT = (r: Request) => relayer(r, "PUT");
