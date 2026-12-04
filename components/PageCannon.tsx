import Script from "next/script";

export default function PageCannon() {
  return (
    <>
      <button id="canon-start" className="page-cannon-start" data-museum-page hidden aria-label="Casser la page avec le petit personnage">
        <span className="canon-dot" aria-hidden="true" />
        <span>Canon sur la page</span>
        <span className="challenge-logo capgemini-challenge-logo" aria-label="Défi Capgemini">
          <img src="/capgemini-logo.png" alt="Capgemini" />
        </span>
      </button>
      <div id="canon-layer" hidden>
        <canvas id="canon-view" tabIndex={0} aria-label="Flèches pour viser, Espace pour tirer, 1/2/3 ou L pour changer d’arme, Échap pour quitter." />
        <aside id="canon-console" aria-label="Commandes du canon">
          <div className="canon-counts">
            <strong>
              <span id="canon-score">0</span> pts
            </strong>
            <span id="canon-combo">Combo ×1</span>
            <span id="canon-count" />
            <span id="canon-best" />
          </div>
          <p id="canon-feedback" role="status" />
          <label className="canon-scroll">
            Défiler <input id="canon-scroll" type="range" min="0" max="1000" defaultValue="0" />
          </label>
          <div className="canon-actions">
            <button id="canon-weapon" aria-pressed="false" title="Basculer entre Plasma, Laser et Méga-Onde (L)">
              Arme : Plasma
            </button>
            <button id="canon-mega" type="button" title="Tirer une Méga-Onde explosive (B / 3)">
              Méga-Onde
            </button>
            <button id="canon-sound" aria-pressed="true">
              Son activé
            </button>
            <button id="canon-stop">Quitter</button>
          </div>
        </aside>
      </div>
      <Script src="/arcade/canon-coords.js" strategy="beforeInteractive" />
      <Script src="/arcade/canon.js" strategy="afterInteractive" />
    </>
  );
}
