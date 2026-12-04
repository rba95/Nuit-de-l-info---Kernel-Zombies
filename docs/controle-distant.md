## Ajouter le MCP à ChatGPT ou Claude

Le serveur MCP du projet est accessible à l’adresse :

`https://nuit-de-l-info-kernel-zombies.vercel.app/mcp`

### ChatGPT

1. Ouvrir ChatGPT sur le Web et accéder à **Plugins**.
2. Cliquer sur **+**, puis **Add custom MCP server**.
3. Nommer la connexion, par exemple `Kernel Zombies`.
4. Dans **Connection**, coller l’URL MCP ci-dessus.
5. Choisir l’authentification proposée par ChatGPT, puis confirmer l’ajout.
6. Dans une conversation, sélectionner le plugin et demander par exemple :  
   `Appelle etat_jeux et indique quels mini-jeux sont disponibles.`

La disponibilité des serveurs MCP personnalisés dépend du forfait et des autorisations de l’espace de travail. [Guide officiel ChatGPT](https://help.openai.com/en/articles/12584461-connecting-custom-mcp-servers-in-chatgpt)

### Claude

1. Ouvrir les **Settings** de Claude, puis **Connectors**.
2. Choisir **Add custom connector**.
3. Nommer la connexion `Kernel Zombies`.
4. Coller l’URL MCP ci-dessus et terminer la configuration.
5. Dans une conversation, activer le connecteur et demander par exemple :  
   `Utilise etat_jeux pour vérifier l’état du casse-briques et du canon.`

Claude doit pouvoir joindre le serveur via HTTPS. [Documentation officielle des connecteurs Claude](https://support.anthropic.com/en/articles/11175166-getting-started-with-custom-connectors-using-remote-mcp)

### Vérifier la connexion

Demander à l’assistant d’appeler `etat_jeux`. Une réponse avec l’état du navigateur et des jeux confirme que la connexion fonctionne. Si l’outil n’apparaît pas, vérifier que le connecteur est activé dans la conversation et que l’URL se termine bien par `/mcp`.


# Contrôle distant des deux jeux

## Démonstration jury : de zéro à une partie pilotée par Kernel

### Avant la présentation

1. Vérifier que le projet Vercel dispose de `KV_REST_API_URL` et `KV_REST_API_TOKEN` (ou de leurs équivalents `UPSTASH_REDIS_REST_URL` et `UPSTASH_REDIS_REST_TOKEN`) dans l'environnement de déploiement. Le jeton en écriture est nécessaire ; le jeton lecture seule ne peut pas piloter les jeux.
2. Vérifier que le déploiement expose bien `POST /api/remote` et que le serveur MCP `/mcp` annonce `etat_jeux` et `commander_jeu`.
3. Ouvrir le site dans le navigateur qui restera visible pendant la démo. Pour une démo devant le jury, connecter Kernel au serveur MCP public du site, puis ouvrir le panneau **Contrôle distant Kernel** en bas à droite.

### Appairer le navigateur

1. Cliquer **Autoriser le contrôle**. Le navigateur crée une session temporaire et affiche une clé de jeu.
2. Transmettre cette clé à Kernel dans le chat, comme un secret temporaire. Ne pas la projeter, la coller dans le dépôt, ni la mettre dans une URL.
3. Demander à Kernel `etat_jeux` avec la clé. Il doit répondre `connected: true` et `state.visible: true` avant tout pilotage.

### Script de démonstration prêt à lire

Les exemples ci-dessous sont les requêtes à adresser à Kernel dans le chat. La réponse à une commande confirme sa mise en file ; demander ensuite `etat_jeux` pour vérifier l'accusé et l'effet observé.

**1. Présenter l'état :**

```text
Appelle etat_jeux avec ma clé. Dis-moi si le navigateur est connecté et visible,
et si le casse-briques ou le canon est déjà lancé.
```

**2. Faire bouger la raquette :**

```text
Avec ma clé, commande le jeu casse : start en mode detente, vise x=0.25,
puis x=0.75, puis x=0.5. À chaque commande, attends l'accusé dans etat_jeux.
```

**3. Démarrer puis arrêter la partie :**

```text
Lance la balle avec casse/launch, lis l'état et le score, puis mets en pause
avec casse/pause. Vérifie que le jeu est en pause.
```

**4. Démontrer les trois armes du canon :**

```text
Démarre le canon. Vise x=0.4, y=0.35, sélectionne plasma et tire.
Vise x=0.6, y=0.35, sélectionne laser et tire.
Vise x=0.5, y=0.5, sélectionne mega et tire.
Lis etat_jeux après les commandes et confirme le nom de l'arme et les accusés.
Arrête le canon à la fin.
```

**5. Montrer la sécurité :**

```text
Lis une dernière fois l'état et donne le numéro du dernier accusé.
Je vais couper le contrôle depuis le navigateur.
```

Cliquer ensuite **Couper le contrôle** ou **Arrêt du contrôle distant**. Une nouvelle lecture de l'état avec cette clé doit échouer : la révocation est immédiate.

### Ce que le jury doit retenir

Kernel ne reçoit pas une vidéo ou les identifiants du compte. Il envoie des actions bornées (`aim`, `launch`, `pause`, `weapon`, `fire`) à une session temporaire ; le navigateur exécute lui-même le jeu et renvoie l'état et les accusés. Le transport passe par Redis, ce qui permet au serveur MCP et au navigateur de communiquer malgré les instances serverless. L'onglet doit rester visible. La boucle est asynchrone, avec une latence réseau ; ce n'est pas du contrôle image par image.

### Plan B pendant la présentation

- Si `connected` vaut `false`, garder le panneau ouvert et vérifier que Redis répond sur la prévisualisation ou la production.
- Si `state.visible` vaut `false`, remettre l'onglet du jeu au premier plan.
- Si l'outil `commander_jeu` n'apparaît pas, actualiser la connexion du serveur MCP après le déploiement.
- Si une action échoue, lire `state.results` : le champ `error` indique la raison (jeu arrêté, état incompatible, onglet masqué ou commande expirée).
- Pour reprendre après une révocation ou une expiration de 15 minutes, cliquer à nouveau **Autoriser le contrôle** et partager la nouvelle clé temporaire.

### Sécurité après la démo

Cliquer **Couper le contrôle** et renouveler le jeton Upstash en écriture si celui-ci a été exposé pendant la préparation. Ne jamais intégrer les clés Redis au prompt, au code client, à une capture ou au dépôt.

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

- 19 tests Node réussis (moteurs existants, MCP catalogue et jeux, validation des commandes, transport et erreurs REST).
- TypeScript et compilation de production Next.js réussis.
- Test Edge headless sur la compilation de production : casse-briques (démarrage, visée, lancement, pause/reprise, arrêt), canon (visée, trois armes et tirs, défilement, arrêt), accusés et coupure locale. **Transport Redis simulé dans ce test.**
- Test d'intégration réel sur la prévisualisation Vercel : appairage, séparation des rôles, file Redis concurrente, accusés, révocation, puis commandes MCP vers les deux jeux dans Edge. Tous réussis.
- Vérifier séparément la disponibilité des variables Redis en Production avant de présenter la version du domaine principal.
