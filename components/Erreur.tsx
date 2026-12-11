import { CircleAlert } from "lucide-react";

export function Erreur({ message }: { message: string }) {
  return (
    <p className="avis erreur" role="alert" style={{ display: "flex", gap: 8, alignItems: "flex-start" }}>
      <CircleAlert size={18} strokeWidth={1.75} aria-hidden style={{ flex: "none", marginTop: 1 }} />
      <span>{message}</span>
    </p>
  );
}
