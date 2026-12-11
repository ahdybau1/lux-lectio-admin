import { CircleAlert } from "lucide-react";

/** Messages techniques fréquents, traduits en français clair. */
export function messageClair(m: string): string {
  if (/fetch failed|ENOTFOUND|ECONNREFUSED|ETIMEDOUT|network/i.test(m)) return "La base de données Supabase ne répond pas. Vérifiez la connexion Internet, puis rechargez la page.";
  if (/JWT|session|not authenticated/i.test(m)) return "Session expirée : reconnectez-vous.";
  if (/permission denied|42501|row-level security/i.test(m)) return "Action refusée : vous n'avez pas le droit sur ce module.";
  return m;
}

export function Erreur({ message }: { message: string }) {
  return (
    <p className="avis erreur" role="alert" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
      <CircleAlert size={18} strokeWidth={1.75} aria-hidden style={{ flex: "none", marginTop: 1 }} />
      <span>{messageClair(message)}</span>
    </p>
  );
}
