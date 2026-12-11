import { LoaderCircle } from "lucide-react";

export default function Chargement() {
  return <p className="meta" style={{ display: "flex", gap: 8, alignItems: "center" }}><LoaderCircle size={16} className="tourne" aria-hidden /> Chargement…</p>;
}
