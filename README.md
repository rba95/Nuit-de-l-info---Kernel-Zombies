# Les Archives de demain

Le musée de l’innovation scientifique et technologique, de **2006 à 2046**, par **Kernel Zombies** pour la Nuit de l’Info 2026.

Cette version réunit le site de Rayane (direction artistique, nœud de mémoire, vitrines animées, carnet, défi, API) et celui de Georges (plan interactif, cinq portes, frise, faille temporelle, réserve 2046).

## Lancer le musée

Avec Node.js 20 ou plus récent :

```sh
npm install
npm run dev
```

Ouvrez **http://localhost:3000/**. Pour la version de production : `npm run build` puis `npm start`.

## Le parcours

- **Hall** : le nœud de mémoire (Canvas) et la jauge **Mémoire 2046**. Elle commence à 84 % et baisse quand le visiteur est inactif. Elle remonte à 100 % quand il ouvre une vitrine, garde un souvenir ou ravive une création.
- **Visite guidée** : trois étapes, de James Webb à la carte des refuges frais.
- **Plan du musée** : plan interactif, cinq portes et la faille vers la réserve 2046.
- **Cinq salles** (`/salle/cosmos`, `vivant`, `numerique`, `matiere`, `planete`) : 38 archives réelles sourcées.
- **Frise** : toutes les archives en galerie horizontale. La frise latérale permet de sauter à une année.
- **La Faille** puis la **Réserve 2046** : 11 créations imaginées qui s’effacent si on ne les ravive pas. Le visiteur peut déposer la sienne.
- **Atelier** : carnet de visite exportable et défi « À quelle date ? ».

Chaque pièce s’ouvre en **vitrine** (`#piece-webb`, `#etape-1`…). Huit vitrines ont une scène animée avec une tête de lecture.

## Visiter au clavier

- **Tab** et **Entrée** pour choisir une vitrine, **←** et **→** pour passer à la précédente ou à la suivante, **Échap** pour fermer.
- Avec le réglage de réduction des mouvements, les animations s’affichent directement à leur état final et la galerie horizontale devient une grille.

## API

| Route GET | Résultat |
| --- | --- |
| `/api/vitrines` | Période, nombre de vitrines et catalogue chronologique |
| `/api/vitrines?salle=cosmos` | Archives d’une salle (`cosmos`, `vivant`, `numerique`, `matiere`, `planete`) |
| `/api/vitrines?salle=avenir` | Créations imaginées pour 2046 |
| `/api/vitrines/webb` | Cartel et données d’une vitrine |

Une salle inconnue renvoie `400`. Une vitrine inconnue renvoie `404`.

## Modifier le projet

| Fichier | Contenu |
| --- | --- |
| `lib/museum.ts` | Salles, archives, créations 2046, vitrines animées, parcours guidé |
| `lib/scenes.ts` | Nœud de mémoire et scènes Canvas des vitrines |
| `app/page.tsx` | Le hall et toutes ses sections |
| `app/salle/[slug]/page.tsx` | Les pages des salles |
| `app/api/vitrines/` | L’API |
| `components/` | Vitrine, plan, frise latérale, réserve 2046, carnet, défi, animations |
| `app/globals.css` | Direction artistique |

Les images des archives viennent de Wikimedia Commons, avec leur crédit dans chaque vitrine.

## Casse-site en première personne

Ouvrir **Casse-site FPS** dans le hall, ou **Entrer en FPS dans cette salle** sur une page de salle. La galerie relie le hall, les cinq salles et la réserve selon les passages du plan. Au clavier, ZQSD ou WASD déplacent le visiteur et les flèches orientent la vue. La souris permet de regarder, le clic ou Espace de tirer et L de sélectionner le laser. Sur mobile, les boutons déplacent le visiteur et un glissement oriente la vue.

Après un tir sur une porte ou une œuvre, appuyer sur Échap puis **Voir l’impact sur le site**. La trace est stockée par surface à des coordonnées relatives. Elle reste au même endroit dans les deux vues, même après un redimensionnement ou un rechargement du même onglet. Le sol, le plafond et les murs de circulation servent de décor. Les anciens modes canon et casse-briques restent accessibles dans [l’arcade](public/arcade/index.html).

Depuis l’accueil ou une salle, **Canon sur la page** permet également de tirer sur le site entier, au canon ou au laser, jusqu’à obtenir une page blanche. Le curseur **Défiler** donne accès au reste de la page pendant le jeu. Échap termine la manche.
