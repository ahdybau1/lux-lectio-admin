import { randomBytes } from "node:crypto";

/** Mot de passe provisoire lisible et solide (18 caractères). */
export function motDePasseProvisoire(): string {
  const a = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const b = randomBytes(18);
  let t = "";
  for (let i = 0; i < 18; i++) t += a[b[i]! % a.length];
  return `${t.slice(0, 6)}-${t.slice(6, 12)}-${t.slice(12)}`;
}
