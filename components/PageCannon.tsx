import Script from "next/script";

export default function PageCannon() {
  return <>
    <button id="canon-start" className="page-cannon-start" data-museum-page hidden>Canon sur la page</button>
    <div id="canon-layer" hidden>
      <canvas id="canon-view" tabIndex={0} aria-label="Flèches pour viser, Espace pour tirer, L pour le laser, Échap pour quitter." />
      <aside id="canon-console" aria-label="Commandes du canon">
        <div className="canon-counts"><strong><span id="canon-score">0</span> pts</strong><span id="canon-count" /><span id="canon-best" /></div>
        <p id="canon-feedback" role="status" />
        <label className="canon-scroll">Défiler <input id="canon-scroll" type="range" min="0" max="1000" defaultValue="0" /></label>
        <div className="canon-actions">
          <button id="canon-weapon" aria-pressed="false">Laser de feu</button>
          <button id="canon-sound" aria-pressed="true">Son activé</button>
          <button id="canon-stop">Quitter</button>
        </div>
      </aside>
    </div>
    <Script src="/arcade/canon.js" strategy="afterInteractive" />
  </>;
}
