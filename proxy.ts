/**
 * Rafraîchit la session Supabase à chaque requête et renvoie vers la connexion sans session.
 *
 * Copyright (c) 2026 Ahoufack Dylanne Baudouin. Tous droits réservés.
 */
import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

export async function proxy(requete: NextRequest) {
  let reponse = NextResponse.next({ request: requete });
  const url = process.env.SUPABASE_URL;
  const cle = process.env.SUPABASE_PUBLISHABLE_KEY;
  if (!url || !cle) {
    // Sans Supabase, personne n'entre : seule la page de connexion (qui explique quoi faire) reste visible.
    if (requete.nextUrl.pathname.startsWith("/connexion")) return reponse;
    const vers = requete.nextUrl.clone();
    vers.pathname = "/connexion";
    vers.search = "";
    return NextResponse.redirect(vers);
  }
  const s = createServerClient(url, cle, {
    cookies: {
      getAll: () => requete.cookies.getAll(),
      setAll: (liste) => {
        for (const { name, value } of liste) requete.cookies.set(name, value);
        reponse = NextResponse.next({ request: requete });
        for (const { name, value, options } of liste) reponse.cookies.set(name, value, options);
      },
    },
  });
  const { data } = await s.auth.getUser();
  if (!data.user && !requete.nextUrl.pathname.startsWith("/connexion")) {
    const vers = requete.nextUrl.clone();
    vers.pathname = "/connexion";
    vers.search = "";
    return NextResponse.redirect(vers);
  }
  return reponse;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|fonts/|logo/).*)"],
};
