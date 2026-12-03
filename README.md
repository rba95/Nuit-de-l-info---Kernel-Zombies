# Les Archives de demain

Le musée des réussites de l’humanité, de **2006 à 2046**, par **Kernel Zombies** pour la Nuit de l’Info 2026.

Le hall présente le nœud de mémoire, une sculpture calculée dans Canvas. Les huit vitrines rassemblent cinq archives sourcées et trois fictions prospectives. Chaque vitrine propose un geste, une animation et un cartel. Le parcours conseillé relie James Webb, l’Accord de Paris et un refuge de fraîcheur imaginé pour 2046.

## Ouvrir le musée

Conservez `index.html`, `musee.css`, `musee.js`, `casse-site.css`, `casse-engine.js`, `casse-site.js` et `canon.js` dans le même dossier. Dans le projet Windows, ouvrez `C:\NuitInfo\index.html` dans le navigateur. Les illustrations, animations, filtres, cartels et les jeux fonctionnent à cette adresse, y compris hors connexion. Le catalogue est intégré au document. Les liens vers les sources historiques s’ouvrent sur le Web.

## Démarrer l’API locale

Avec Node.js 18 ou une version plus récente, ouvrez un terminal dans le dossier du musée.

```sh
node server.js
```

Ouvrez **http://127.0.0.1:5173/**. Sur cette adresse, le site charge le catalogue via l’API et utilise le catalogue intégré en cas d’indisponibilité. Le serveur lit les mêmes données que la version statique. **Ctrl+C** arrête le serveur.

| Route GET | Résultat |
| --- | --- |
| `/api/vitrines` | Période, nombre de vitrines et catalogue chronologique |
| `/api/vitrines?salle=sciences` | Vitrines de la salle Sciences |
| `/api/vitrines?salle=planete` | Vitrines de la salle Planète |
| `/api/vitrines?salle=avenir` | Vitrines des futurs possibles |
| `/api/vitrines/2` | Cartel et données de la vitrine James Webb |

```sh
curl http://127.0.0.1:5173/api/vitrines/2
```

Les réponses sont en JSON. Une salle inconnue renvoie un statut `400`. Une vitrine inconnue renvoie `404`. Le serveur écoute sur la boucle locale. Il suffit de publier les sept fichiers frontaux pour retrouver le musée et son casse-site sur GitHub Pages, sans serveur Node en production.

## Défi Capgemini : Casse-site

Le bouton **Prendre le canon** ou le lien direct `#casse-site-jouer` place le personnage de dos devant la page. Cliquez ou touchez pour ouvrir un cratère à cet endroit. Activez **Laser de feu** (L) et maintenez le tir pour brûler une bande continue. Le canon et le laser ont chacun leur son, que le bouton **Son** permet de couper.

Faites défiler le site à la molette ou avec le curseur **Défiler**, y compris sur téléphone. Au clavier, les flèches déplacent le viseur et Espace tire. Les cratères restent à leur place dans le document. Seule la surface nouvellement effacée rapporte des points. À partir de 94 % de couverture, les derniers fragments disparaissent et l’écran devient entièrement blanc. Échap ou un toucher restaure le musée. Le navigateur conserve le meilleur score.

Les dégâts utilisent les dimensions du document et les coordonnées de l’impact. Les nouvelles sections, images, fonds et textes sont couverts automatiquement. Pour conserver le jeu lors d’une refonte, gardez son bouton de lancement, son interface `#canon-layer`, ses styles et `canon.js`.

### Variante casse-briques classique

Le bouton **Casse-briques classique** ouvre le jeu de raquette en trois manches. Son lien direct est `#casse-briques-jouer`.

### Ce qu’on casse

1. **La façade** : marque, titre, navigation et pied de page sont lus dans le DOM du musée.
2. **Les vitrines** : les huit objets du catalogue, leurs dates, leurs salles et leur nature deviennent des briques.
3. **Le code source** : les noms de balises et identifiants des éléments de la page forment le dernier mur. Le bug final résiste à cinq impacts.

Les briques sont des représentations des éléments du site dans le terrain de jeu. Le musée, les sources et le carnet restent disponibles après la partie.

### Commandes et mécaniques

| Action | Commande |
| --- | --- |
| Déplacer la raquette | Souris, glissement tactile, flèches gauche/droite, Q/A et D |
| Lancer une balle | Bouton de lancement ou Espace |
| Déclencher l’onde de choc | Espace ou bouton de l’onde quand la charge atteint 100 % |
| Mettre en pause / reprendre | P ou bouton Pause/Reprendre |
| Revenir au musée | Quitter ou Échap ; la partie est conservée en pause pendant cette visite |
| Activer les sons de synthèse | Son : non / oui, désactivés par défaut |

Les séries de quatre briques font monter le multiplicateur, jusqu’à ×5. Une brique détruite charge l’onde de 13 points. L’onde efface les quatre briques les plus proches de la balle, sans se recharger elle-même. La charge traverse les manches. Chaque manche terminée rapporte 250 points par vie restante.

Toutes les cinq briques, un bonus tombe : **Grand angle** élargit la raquette pendant 12 secondes, **Écho** donne jusqu’à trois balles, **Temps suspendu** ralentit les balles pendant 8 secondes. Attrapez-les avec la raquette. Une vie n’est perdue que quand la dernière balle sort du terrain.

**Arcade** propose trois vies et une vitesse croissante. **Balade** propose cinq vies, une raquette plus grande et une vitesse réduite. Les records sont séparés par mode et enregistrés dans le navigateur quand le stockage est disponible. La partie se met en pause en quittant l’onglet. La réduction des mouvements désactive les particules, les traînées et les secousses ; le déplacement de la balle reste nécessaire au jeu.

### Présentation en cinq minutes

- **0:00–0:40** : partir du hall du défi national, ouvrir Casse-site et expliquer « démolir pour sauvegarder les souvenirs ».
- **0:40–3:30** : jouer, montrer les éléments du vrai musée devenus des briques, un bonus et l’onde de choc. Utiliser Balade pour une démonstration plus confortable.
- **3:30–4:30** : montrer la couche de code, la reconstruction si la partie est gagnée, puis revenir au musée.
- **4:30–5:00** : rappeler les commandes tactiles/clavier, les deux modes et le fonctionnement statique sans dépendance.

### Vérification du moteur

```sh
node --test tests/casse-engine.test.js
```

Les tests couvrent les trois manches et leur source, les collisions rapides, l’angle de la raquette, les vies et la multiballe, la pause, les bonus, l’onde et le redimensionnement. Ils ne remplacent pas une vérification visuelle et tactile dans un navigateur.

## Visiter au clavier

- **Tab** et **Entrée** permettent de choisir une vitrine et d’utiliser les commandes.
- **←** et **→** passent à la vitrine précédente ou suivante. Sur la barre d’avancement, elles déplacent la tête de lecture.
- **Échap** ferme la vitrine.
- Avec le réglage de réduction des mouvements, l’animation s’affiche à son état final. La barre d’avancement permet toujours d’explorer les étapes.

La mémoire 2046 commence à **84 %** et baisse doucement quand la page est inactive. Consulter une vitrine ou ajouter un souvenir la ramène à **100 %**. Le carnet est conservé dans le stockage du navigateur quand celui-ci le permet. Son bouton de téléchargement exporte un texte avec les sources des souvenirs enregistrés.

## Modifier le projet

| Fichier | Contenu |
| --- | --- |
| `index.html` | Sections de l’exposition, cartels de secours et catalogue JSON |
| `musee.css` | Grille architecturale, repères, mise en page et adaptation mobile |
| `musee.js` | Sculpture et objets Canvas, mémoire, navigation, carnet et quiz |
| `casse-site.css` | Entrée du casse-site, terrain plein écran et adaptation mobile |
| `casse-engine.js` | Physique, collisions, manches, score, vies et bonus du casse-site |
| `casse-site.js` | Intégration DOM, affichage Canvas, commandes, sons et records locaux |
| `tests/casse-engine.test.js` | Tests du moteur avec la bibliothèque standard de Node.js |
| `server.js` | Serveur HTTP et API avec la bibliothèque standard de Node.js |

Pour retoucher un cartel, éditez l’entrée correspondante du bloc `catalogue` dans `index.html` et son texte de secours dans `<noscript>`. Les liens historiques se trouvent dans chaque cartel.
