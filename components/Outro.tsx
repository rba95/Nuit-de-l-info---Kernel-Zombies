import Split from "./Split";

export default function Outro() {
  return (
    <footer className="outro">
      <p className="mono">Sortie du musée</p>
      <p className="outro-big" data-split>
        <Split text="L’avenir est une" /> <em>pièce manquante.</em>
      </p>
      <div className="outro-foot mono">
        <span>Nuit de l’Info 2026 · 20ᵉ édition</span>
        <span>Archives : faits sourcés · Images : Wikimedia Commons, crédits sur chaque pièce · 2046 : fiction prospective</span>
        <a href="#contenu">Revenir en haut ↑</a>
      </div>
    </footer>
  );
}
