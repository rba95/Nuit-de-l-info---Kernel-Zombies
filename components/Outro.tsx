import Link from "next/link";
import Split from "./Split";

export default function Outro() {
  return (
    <footer className="outro corners">
      <p className="kicker">Sortie du musée</p>
      <p className="outro-big" data-split>
        <Split text="L’avenir est une" /> <em>pièce manquante.</em>
      </p>
      <div className="outro-foot mono">
        <span>Kernel Zombies · Nuit de l’Info 2026</span>
        <span>Archives sourcées · images Wikimedia Commons · 2046 : fiction prospective</span>
        <Link href="/#hall">Retour au hall ↑</Link>
      </div>
    </footer>
  );
}
