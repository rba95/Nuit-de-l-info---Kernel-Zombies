# Les Archives de demain — Kernel Zombies (Nuit de l'Info 2026)

Contrôle distant des jeux : [tutoriel jury de A à Z](docs/controle-distant.md#demonstration-jury--de-zero-a-une-partie-pilotee-par-kernel), configuration et outils MCP.

[![TPS CI/CD — Kaizen Quality Gate](https://github.com/rba95/Nuit-de-l-info---Kernel-Zombies/actions/workflows/tps-quality.yml/badge.svg)](https://github.com/rba95/Nuit-de-l-info---Kernel-Zombies/actions/workflows/tps-quality.yml)
[![Quality Gate Status](https://sonarcloud.io/api/project_badges/measure?project=rba95_Nuit-de-l-info---Kernel-Zombies&metric=alert_status)](https://sonarcloud.io/summary/new_code?id=rba95_Nuit-de-l-info---Kernel-Zombies)
[![Coverage](https://sonarcloud.io/api/project_badges/measure?project=rba95_Nuit-de-l-info---Kernel-Zombies&metric=coverage)](https://sonarcloud.io/summary/new_code?id=rba95_Nuit-de-l-info---Kernel-Zombies)

**Site en ligne :** https://nuit-de-l-info-kernel-zombies.vercel.app  
**Serveur MCP public :** https://nuit-de-l-info-kernel-zombies.vercel.app/mcp

**Les Archives de demain** est un musée interactif entièrement en 2D retraçant 40 ans d'avancées scientifiques, écologiques et technologiques (**2006 – 2046**), réalisé par l'équipe **Kernel Zombies** pour la **Nuit de l'Info 2026**.

---

## Sujet national & Défis relevés

| Sujet / Défi | Problématique | Réponse implémentée par Kernel Zombies |
| :--- | :--- | :--- |
| **Sujet national — Nuit de l'Info 2026**<br>*Le Musée des réussites de l'Humanité (2006–2046)* | *« Vous revenez de 2046 et vos souvenirs s'effacent. »* Faire découvrir les découvertes marquantes (2006–2026) et les futurs souhaitables (2034–2046) via une interface éditoriale vivante. | **Musée 2D complet** : **TimeGlobe** interactif `2006 ↔ 2046` (`TimeGlobe.tsx`), table documentaire **« Archives de l'humanité »** avec loupe optique & comparateur Avant/Après (`ArchivesTable.tsx`), **5 salles** (`/salle/[slug]`), vitrines à phases zoomables (`VitrineDialog.tsx`), jauge **Mémoire 2046**, **Réserve 2046** participative et carnet exportable. |
| **Défi officiel « Casse-site »**<br>[Fiche du défi](https://www.nuitdelinfo.com/defis/01a21886-6d95-7ee9-972f-0a2a1b2b027d) | Intégrer un casse-site / casse-briques ludique, réactif et rejouable directement au cœur du musée, sans casser la lisibilité. | **Casse-site 2D (`/#casse-site`)** (`CasseSite.tsx`, `casse-engine.js`) révélant une archive cachée sous la mise en page, avec rebond différentié (centre stabilisant / bords directionnels), briques volatiles en réaction en chaîne, commandes clavier/souris/tactiles + **mode Canon sur la page** (3 armes, combos, correction du bug de coordonnées dans le défilement horizontal `canon-coords.js`). |
| **Défi Red Bull — « Prends tes ailes ! »**<br>[Fiche du défi](https://www.nuitdelinfo.com/defis/01a22c65-1a7a-7ec5-af15-6634b2c866b0) | Maintenir la consommation mémoire du navigateur strictement sous le plafond de **300 Mo** tout au long de la visite et des jeux, sans fuites mémoire. | **Compteur RAM Red Bull temps réel** fixe et indestructible en haut à droite (`MemoryBar.tsx` + `public/redbull-logo.svg`, protégé au-dessus du mode canon). Pools fixes de particules (`80`) et d'ondes (`10`), libération des boucles `requestAnimationFrame` et timers : pic mesuré sous Edge headless (CDP) à **`8,46 Mo`** JS heap après 3 relances consécutives. |
| **Défi Toyota — TPS**<br>*Toyota Production System (Kaizen & Quality Gate)* | Appliquer les principes TPS (*Jidoka*, amélioration continue, non-régression) via une chaîne CI/CD automatisée, des tests couverts et un Quality Gate sain. | **Pipeline GitHub Actions** ([`.github/workflows/tps-quality.yml`](.github/workflows/tps-quality.yml)) exécutant à chaque push/PR : `npm install`, **13 tests unitaires & régression** (`95,28 %` de couverture ligne), génération **LCOV** (`coverage/lcov.info`), build Next.js, contrôle TypeScript et analyse **SonarQube Cloud** (`Quality Gate : Passed`, `sonar-project.properties`). <br>**Dépôt inscrit et évalué par l'usine qualité Toyota :** [OEOEOEDZ/archives-de-demain](https://github.com/OEOEOEDZ/archives-de-demain) (fichier d'appel officiel, Quality Gate SonarCloud vert, `main` protégée, méthode détaillée dans [`docs/tps.md`](https://github.com/OEOEOEDZ/archives-de-demain/blob/main/docs/tps.md), suivi en direct sur le [leaderboard](https://haingue.github.io/nuitdelinfo2026/)). |
| **Défi MCP / Assistant IA & Cybersécurité** | Permettre à un assistant IA (VS Code, Cursor, Claude…) d'explorer le catalogue du musée de façon fiable et sécurisée. | **Serveur MCP Streamable HTTP** exposé sur `POST /mcp` + API REST `/api/vitrines` avec 3 outils typés Zod (`lister_salles`, `rechercher_objets`, `consulter_objet`), plus branche dédiée `feat/mcp-cyberg-security` (durcissement DevSecOps). |

---

## Démarrage rapide

Prérequis : **Node.js 20+** et **npm** ([nodejs.org](https://nodejs.org/)).

### Option 1 — Scripts automatiques (installation + build + lancement)

- **Windows :** double-cliquez sur `start.bat` (ou lancez dans un terminal) :
  ```bat
  start.bat          :: installe les dependances, compile si besoin et demarre sur :3000
  start.bat dev      :: installe et demarre en mode developpement
  start.bat rebuild  :: force une recompilation puis demarre
  ```
- **macOS / Linux :**
  ```sh
  ./start.sh         # installe, compile et demarre en production sur http://localhost:3000
  ./start.sh dev     # installe et demarre en mode developpement
  PORT=3001 ./start.sh
  ```

### Option 2 — Commandes npm

```sh
npm run setup        # npm install --no-audit --no-fund && npm run build
npm start            # démarre le serveur de production sur http://localhost:3000
```

En développement à chaud : `npm run dev`.

---

## Visite et fonctionnalités 2D

- **Hall & Globe temporel (`2006 ↔ 2046`) :** globe terrestre interactif en nuage de points (`components/TimeGlobe.tsx`) synchronisé avec un curseur chronologique. Glisser vers la gauche revient vers 2006, glisser vers la droite avance vers 2046 tout en affichant l'archive marquante correspondante.
- **Compteur mémoire temps réel Red Bull :** barre fixe en haut à droite (`components/MemoryBar.tsx` + `public/redbull-logo.svg`) affichant la RAM JS utilisée en temps réel sur un plafond de `300 Mo`, protégée au-dessus du mode canon (`pointer-events: none`, `z-index` supérieur) pour rester immobile et intacte même sous les tirs.
- **Table de consultation « Archives de l'humanité » :** section documentaire (`components/ArchivesTable.tsx`, `lib/archives.ts`) équipée d'une loupe optique (`×1,5` à `×3,2`), d'un comparateur Avant/Après interactif et d'annotations dépliables, avec retour rapide sur mobile.
- **Plan du musée & 5 salles :** accès aux salles **Cosmos**, **Vivant**, **Numérique**, **Matière** et **Planète** (`/salle/[slug]`), et ouverture de chaque pièce en vitrine modale (`components/VitrineDialog.tsx`) avec lecteur de phases (`01`, `02`, `03`) et zoom d'inspection.
- **« Vingt ans qui ont compté » & Canon sur la page :** défilement horizontal avec tirs ancrés au repère de chaque section (`public/arcade/canon-coords.js` + `public/arcade/canon.js`), 3 armes (**Plasma**, **Laser**, **Méga-Onde**), multiplicateur de combo et cibles bonus.
- **Casse-site 2D (`/#casse-site`) :** casse-briques rejouable intégré à la page (`components/CasseSite.tsx` + `public/arcade/casse-engine.js`) où le visiteur détruit la mise en page pour révéler une archive cachée. Rebond différentié (centre stabilisant / bords directionnels), briques volatiles en réaction en chaîne, commandes clavier (`←`/`→`/`Espace`/`R`/`Échap`), souris et tactiles.
- **La Faille, Réserve 2046 & Atelier :** jauge **Mémoire 2046** dans l'en-tête, dépôt de créations dans la réserve 2046, carnet de visite exportable et quiz « À quelle date ? ».

---

## Mesures & Vérifications

- **Tests & couverture (`node --test --experimental-test-coverage tests/*.test.js`) :**
  - **13 / 13 tests réussis**, **95,28 %** de couverture ligne (`mcp-tools.mjs` : `100,00 %`, `canon-coords.js` : `88,17 %`, `casse-engine.js` : `95,83 %`).
  - Test de régression ciblé (`tests/canon-transition.test.js`) sur la conservation des trajectoires de projectiles lors du passage au défilement horizontal, des allers-retours rapides et sur les éléments épinglés.
- **Benchmark mémoire (Edge headless via CDP) :**
  - Chargement initial : `7,21 Mo` JS heap (`6,57 Mo` CDP)
  - Consultation des Archives : `7,27 Mo` JS heap (`5,98 Mo` CDP)
  - En partie Casse-site : `8,38 Mo` JS heap (`6,97 Mo` CDP)
  - Après 3 relances consécutives : **`8,46 Mo` max** (`7,12 Mo` CDP, `4 324` nœuds DOM)

---

## API REST & Serveur MCP

| Endpoint | Description |
| --- | --- |
| `GET /api/vitrines` | Période, total et catalogue chronologique complet |
| `GET /api/vitrines?salle=cosmos` | Filtre par salle (`cosmos`, `vivant`, `numerique`, `matiere`, `planete`, `avenir`) |
| `GET /api/vitrines/[id]` | Fiche détaillée d'une vitrine (ex. `/api/vitrines/webb`) |
| `POST /mcp` | Serveur MCP Streamable HTTP (`kernel-zombies-museum`) |

Outils exposés sur `/mcp` (et configurés dans `.vscode/mcp.json`) :
- `lister_salles`
- `rechercher_objets` (`mots_cles`, `salle`)
- `consulter_objet` (`id`)

---

## Architecture du dépôt

| Chemin | Rôle |
| --- | --- |
| `app/page.tsx`, `app/layout.tsx`, `app/globals.css` | Pages Next.js 16, métadonnées et direction artistique 2D |
| `app/salle/[slug]/page.tsx` | Pages statiques des 5 salles du musée |
| `app/api/vitrines/`, `app/mcp/` | Routes API REST et serveur MCP HTTP |
| `components/TimeGlobe.tsx` | Globe terrestre interactif `2006 ↔ 2046` |
| `components/ArchivesTable.tsx`, `lib/archives.ts` | Table de consultation documentaire avec loupe et comparateur |
| `components/CasseSite.tsx`, `public/arcade/casse-engine.js` | Casse-site 2D et moteur physique / collisions |
| `components/PageCannon.tsx`, `public/arcade/canon.js`, `public/arcade/canon-coords.js` | Mode Canon sur la page et projection par repère |
| `components/MemoryBar.tsx`, `public/redbull-logo.svg` | Compteur RAM temps réel Red Bull fixe au-dessus du canon |
| `tests/casse-engine.test.js`, `tests/canon-transition.test.js`, `tests/mcp-tools.test.js` | Suite de 13 tests unitaires, MCP et régression |
| `start.bat`, `start.sh` | Scripts d'installation et de démarrage clé en main |

### Branches Git
- `main` : version finale complète (2D, MCP, défis Red Bull / Casse-site / Toyota TPS).
- `feat/mcp-cyberg-security` : commits de durcissement sécurité MCP / DevSecOps (`yacine`).
- `archive/*` : historique conservé des prototypes précédents (`v1-musee-nextjs`, `v2-website-merge`, `v2-mcp-museum`, `v3-fps-3d-4-eras`).

---

## Déploiement sur Vercel

```sh
npm run setup
npx vercel login
npx vercel link --project kernel-zombies-museum
npx vercel deploy --prod
```

Les crédits iconographiques des archives (Wikimedia Commons, NASA, ESO) figurent dans chaque vitrine et sur la table des archives.
