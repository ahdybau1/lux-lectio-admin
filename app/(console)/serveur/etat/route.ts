import { requireSupreme } from "@/lib/auth";
import { admin } from "@/lib/api";

export async function GET() {
  await requireSupreme();
  try {
    return Response.json(await admin("/serveur"));
  } catch (e) {
    return Response.json({ message: (e as Error).message }, { status: 502 });
  }
}
