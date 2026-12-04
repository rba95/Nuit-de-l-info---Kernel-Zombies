# Contrôle distant des deux jeux

Cette extension pilote le **casse-briques React** et le **canon sur la page** du site Next.js. Le serveur historique `node server.js` et la page autonome `/arcade/index.html` ne sont pas raccordés. `/fps` redirige déjà vers le casse-site : ce n'est pas un troisième moteur FPS.

## Installation

1. Configurer un Redis avec API REST compatible Upstash, accessible depuis le serveur Next.js.
2. Définir `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN` dans `.env.local` pour le développement ou dans les variables du projet Vercel. Les alias `KV_REST_API_URL` et `KV_REST_API_TOKEN` créés par l'intégration Vercel sont aussi acceptés. Utiliser le jeton d'écriture, pas `KV_REST_API_READ_ONLY_TOKEN`. Voir `.env.remote.example`. Ces secrets restent côté serveur ; ne pas utiliser de préfixe `NEXT_PUBLIC_`.
3. Installer les dépendances existantes, puis exécuter `npm test` et `npm run build`. Aucune nouvelle dépendance applicative n'est nécessaire.
4. Déployer la version modifiée, puis actualiser la liste d'outils du connecteur Kernel qui pointe vers `/mcp`. Deux outils supplémentaires doivent apparaître : `etat_jeux` et `commander_jeu`.
5. Dans le site, ouvrir **Contrôle distant Kernel** en bas à droite, cliquer **Autoriser le contrôle** et transmettre la clé temporaire à l'assistant. Garder l'onglet visible.

Le navigateur reste maître de la simulation. Les commandes sont récupérées toutes les 500 ms, plus la latence réseau ; les appels de l'assistant ajoutent leur propre latence. Ce mode convient aux actions ponctuelles, à la visée et au pilotage expérimental, pas à une garantie de réflexes à 60 images/s pour gagner au casse-briques.

## Outils MCP

Lire l'état : `etat_jeux({"session":"CLE_TEMPORAIRE"})`.

Commander : `commander_jeu({"session":"CLE_TEMPORAIRE","game":"casse","action":"start","mode":"detente"})`.

| Jeu | Actions | Paramètres |
| --- | --- | --- |
| `casse` | `start`, `stop`, `aim`, `launch`, `pause`, `resume`, `pulse`, `next` | `start` : `mode` facultatif (`arcade`, `detente`). `aim` : `x` entre 0 et 1. |
| `canon` | `start`, `stop`, `aim`, `fire`, `weapon`, `scroll` | `aim` : `x`, `y` entre 0 et 1 dans la fenêtre. `weapon` : `plasma`, `laser`, `mega`. `scroll` : `y` entre 0 et 1 dans la page. |

`fire` produit un tir ponctuel, y compris pour le laser. `pulse` exige une charge suffisante. Les actions impossibles dans l'état courant retournent un résultat d'exécution en erreur.

Une réponse à `commander_jeu` confirme la **mise en file**, pas l'exécution. Lire ensuite `etat_jeux` : `acknowledged` est le dernier identifiant traité ; `state.results` contient jusqu'aux 16 derniers résultats avec `id`, `ok` et éventuellement `error`. `connected`, `updatedAt` et `state.visible` renseignent la fraîcheur de l'état. Les coordonnées de l'état sont en pixels ; celles des commandes sont normalisées.

## API REST

Endpoint unique `POST /api/remote`, corps JSON. Toutes les réponses portent `Cache-Control: no-store`.

| Opération | Authentification Bearer | Corps |
| --- | --- | --- |
| `create` | aucune | `{"op":"create"}` |
| `exchange` | clé propriétaire (navigateur seulement) | `{"op":"exchange","ack":0,"state":{}}` |
| `read` | clé temporaire de contrôle | `{"op":"read"}` |
| `command` | clé temporaire de contrôle | `{"op":"command","command":{"game":"canon","action":"fire"}}` |
| `close` | clé propriétaire | `{"op":"close"}` |

La création renvoie `owner`, `session` et `expiresAt`. Le panneau ne partage que `session`. Le mode MCP stdio (`npm run mcp`) relaie ses commandes à cette API, sur `MUSEUM_URL`.

## Sessions et fonctionnement

- Deux secrets aléatoires distincts, hachés dans Redis ; aucun secret dans les URL, aucun stockage persistant côté navigateur.
- Expiration absolue après 15 minutes. Le bouton d'arrêt coupe immédiatement la boucle locale et demande la révocation serveur.
- File atomique dans Redis, au plus 32 commandes ; commandes expirées après 5 secondes ; refus des commandes si le navigateur n'a pas transmis d'état depuis plus de 5 secondes.
- Identifiants croissants et accusés : une réponse réseau rejouée ne réexécute pas une commande déjà traitée dans l'onglet. Une commande expirée n'est pas exécutée.
- Les commandes reçues lorsque l'onglet est masqué sont rejetées. Perte de connexion : pause du casse-briques et relâchement du tir canon.
- Environ deux échanges par seconde par session active, plus les appels du contrôleur : prévoir ce trafic dans le quota Redis et Vercel. Aucune ressource externe n'est créée automatiquement.

## Validation de cette livraison

- 18 tests Node réussis (moteurs existants, MCP catalogue, MCP jeux, validation des commandes, transport et erreurs REST).
- TypeScript et compilation de production Next.js réussis.
- Test Edge headless sur la compilation de production : casse-briques (démarrage, visée, lancement, pause/reprise, arrêt), canon (visée, trois armes et tirs, défilement, arrêt), accusés et coupure locale. **Transport Redis simulé dans ce test.**
- Aucun Redis de production configuré dans l'environnement de travail. Le test d'intégration réel reste à effectuer après configuration ; WSL local ne démarre pas faute de virtualisation. Exécuter `node --env-file=.env.local tests/remote-redis.integration.mjs` pour vérifier l'appairage, les droits séparés, la file, les accusés et la révocation.
- Aucun push GitHub ni déploiement Vercel réalisé.
