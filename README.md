# AutoLoc · ESPRIT

Plateforme de location automobile en Tunisie développée dans le cadre d’un projet académique à **ESPRIT**. Le site et l’espace de gestion utilisent les 25 opérations REST de [l’API Spring Boot AutoLoc](https://github.com/Drakenfly1/autoloc_api/tree/c194dffae870d748c656d8c9f70e1298fff07e36).

## Aperçu

Captures de Chromium avec le serveur Spring Boot en fonctionnement et des données de démonstration fictives.

### Accueil et recherche

![Page d’accueil et recherche par ville, catégorie et dates](docs/accueil.png)

### Catalogue, fiche et agences

![Véhicules disponibles dès l’ouverture du catalogue](docs/fleet.png)

![Fiche véhicule avec agence et calcul du montant](docs/car.png)

![Agences et véhicules disponibles sur place](docs/agences.png)

### Réservation avec contrat

![Demande de réservation avec tarif journalier, durée et montant total](docs/reservation.png)

### Tableau de bord

![Indicateurs et histogramme des réservations sur sept jours](docs/dashboard.png)

![Liste paginée des réservations sans filtre](docs/bookings.png)

![Détail de la réservation accessible depuis une ligne](docs/booking.png)

### Supervision

![Lecture en base, temps de réponse, démarrage Spring et historique des tests](docs/supervision.png)

### Swagger UI intégré

![Documentation Spring interactive avec paramètres issus de la base](docs/swagger.png)

### Version mobile

<img src="docs/mobile.png" alt="Recherche de véhicule sur téléphone" width="320">

## Lancer le projet

Utiliser Node.js 22.12+ ou 24, npm et un JDK 17 ou 21 pour compiler l’API. Le lanceur Node.js fonctionne avec PowerShell, macOS et Linux. Le mode démo utilise une base H2 indépendante de phpMyAdmin.

Depuis le répertoire frontend, installer les dépendances.

```bash
npm ci
```

### Sous Windows avec une base déjà importée dans phpMyAdmin

Vérifier le nom de la base sélectionnée dans phpMyAdmin avec `SELECT DATABASE(), COUNT(*) FROM reservation;`. Une nouvelle importation peut écraser les tables. Fermer le processus Spring précédent pour libérer le port 8081. Dans PowerShell, à la racine du dépôt **autoloc_api**, mettre à jour la branche main et lancer Spring avec le nom de la base et le port de MariaDB locaux.

```powershell
git pull --ff-only origin main
$env:SPRING_DATASOURCE_URL = "jdbc:mariadb://127.0.0.1:3307/autoloc_db"
.\mvnw.cmd clean spring-boot:run
```

Dans un autre terminal à la racine du frontend, utiliser `npm run dev`. Le serveur Spring lancé directement permet de consulter les traces dans son terminal. Pour les étapes de démarrage intégrées au dashboard, voir le lancement par JAR plus bas.

- [Liste des réservations côté Spring](http://localhost:8081/api/reservations) et [via Vite](http://localhost:5173/api/reservations) doivent renvoyer une liste JSON. Une liste vide est une réponse valide.
- **No static resource reservations** indique une route absente du serveur interrogé. Contrôler que le code compilé inclut `CatalogueController` (commit `c194dff` ou ultérieur). Si seul Vite échoue, vérifier `API_ORIGIN` puis redémarrer Vite. La sonde interroge désormais les agences du même contrôleur.
- Pour utiliser la base importée, lancer une seule instance Spring. Réserver `npm run demo` à la démonstration H2.

### Jeu de données MariaDB ou MySQL

[Le fichier SQL de démonstration](demo/autoloc_exemple.sql) crée une base **autoloc_exemple** distincte. Les dix tables contiennent des données fictives avec 8 agences, 34 véhicules, 48 clients, 737 réservations et 572 paiements. Les départs s’étendent de juin 2026 à août 2027. Aucun dossier de client réel n’est nécessaire.

1. Importer le fichier une seule fois depuis l’onglet **Importer** du serveur phpMyAdmin, avec un compte autorisé à créer une base. Conserver la base habituelle.
2. Mettre à jour le dépôt Spring, puis compiler avec `bash mvnw -DskipTests package` ou `.\mvnw.cmd -DskipTests package` sous Windows. Les nouvelles routes de lecture nécessitent la version **c194dff** ou ultérieure.
3. Renseigner `SPRING_DATASOURCE_URL` dans la configuration d’exécution de Spring ou dans le terminal qui lance le serveur. Exemple pour MariaDB sous PowerShell, en adaptant le port et en conservant ses identifiants locaux.

```powershell
$env:SPRING_DATASOURCE_URL = "jdbc:mariadb://127.0.0.1:3307/autoloc_exemple"
npm run spring
```

Pour MySQL, utiliser le préfixe `jdbc:mysql://` et le port du serveur. Lancer `npm run dev` dans un deuxième terminal du frontend. Choisir **Véhicules → Voir la fiche**, puis les dates et **Réserver**. Le client **3** existe dans le jeu SQL. Après validation, la demande apparaît dans **Tableau de bord → Réservations**. Le client 1 des instructions H2 ci-dessous appartient à une autre base.

### Avec votre serveur Spring et sa base existante

Pour voir les étapes de démarrage en direct, utiliser le JAR Spring compilé avec sa configuration habituelle et lancer deux terminaux depuis le frontend. Le premier lance Spring avec les paramètres de connexion du backend. Le deuxième lance Vite.

```bash
# Terminal 1. Exporter API_JAR avec le chemin absolu si le dépôt n’est pas voisin.
npm run spring
```

```bash
# Terminal 2
npm run dev
```

Si le serveur tourne déjà, lancer uniquement Vite. La sonde et Swagger fonctionnent aussi avec une API distante. Vite relaie les requêtes `/api` vers `http://127.0.0.1:8081`. Pour un autre serveur, définir son origine sans le suffixe `/api`.

```bash
API_ORIGIN=http://127.0.0.1:8081 npm run dev
```

Le serveur doit déjà disposer de clients, d’agences et de véhicules. Il n’expose pas de création de client ni de gestion du parc par REST.

### Démonstration autonome avec Spring et H2

Pour tester sans toucher à MySQL, compiler l’API dans un dossier voisin. Si elle existe déjà, réutiliser le dépôt et son JAR. La version testée est le commit `c194dff`.

```bash
git clone https://github.com/Drakenfly1/autoloc_api.git ../autoloc_api
(cd ../autoloc_api && bash mvnw -DskipTests package)
npm run demo
```

Le script lance le JAR Spring sur le port 8081 avec H2 sur disque, en mode de compatibilité MySQL. Il télécharge le pilote H2 depuis Maven Central et vérifie son empreinte SHA-256. Le jeu de données [demo/data.sql](demo/data.sql) est chargé au premier démarrage. Les écritures persistent dans `../.autoloc/demo.mv.db`. Pour une autre base de démonstration, définir `AUTOLOC_STATE` avec un nouveau dossier privé accessible aux deux processus, hors du répertoire servi. Les tests utilisent leur propre dossier temporaire. Pour choisir un JAR ailleurs, exporter `API_JAR` avec son chemin absolu. Les fichiers JAR sont exclus de Git.

Dans un autre terminal, lancer `npm run dev` puis ouvrir l’adresse indiquée par Vite.

1. Rechercher une **Citadine** à **Tunis** avec les dates proposées.
2. Sélectionner une Polo, noter le numéro du véhicule et saisir l’identifiant client **1**. Les jours de départ et de retour sont inclus dans le calcul.
3. Ouvrir **Tableau de bord → Réservations**, puis cliquer sur la première ligne pour consulter la fiche. La recherche par date de fin reste facultative.
4. Rechercher les contrats du client **Mansour**, prénom **Amel**. Consulter les paiements, les agences et le journal local.

## Superviser et tester Spring

- **Tableau de bord → Supervision** vérifie toutes les 15 secondes, lorsque le dashboard est visible, le statut HTTP et la structure JSON de `GET /api/agences`. Cette lecture passe par Spring et JPA. Le délai maximal est de 5 secondes. **Tester maintenant** ajoute une mesure à l’historique des 24 derniers essais de la session. Un échec de cette route ne permet pas à lui seul d’identifier la cause de la panne.
- **Démarrage Spring Boot** affiche les événements du dernier lancement avec `npm run spring` ou `npm run demo`. Le lanceur ne conserve dans le fichier JSON que les étapes reconnues, avec horodatage et niveau. Vite lit ce fichier toutes les 2,5 secondes à la demande du panneau, même pendant le démarrage de Java. Les logs complets restent dans le terminal.
- **Swagger UI** charge `/api/v3/api-docs` et les ressources de Springdoc sous `/api/swagger-ui/`. Choisir par exemple **Contrats → GET /contrats/{id} → Try it out → Execute**. Le numéro est lu dans la liste des contrats. Les paramètres sont modifiables. Les requêtes sont envoyées au même domaine sous `/api`, sans validateur externe. Toute écriture impose une confirmation et affecte la base actuellement connectée.
- **Recharger** relit les contrats, paiements, clients les plus actifs et agences. Pour la réservation, Swagger propose une voiture libre sur trois jours à partir de demain. Les dates et seuils proposés sont indicatifs. En l’absence de données adaptées, compléter les champs manuellement. L’affectation d’un contrat demande les dates exactes d’une réservation unique sans contrat.

Les journaux dépendent du lanceur. Avec un serveur distant, monter son fichier filtré `boot-8081.json` en lecture seule et indiquer son chemin dans `AUTOLOC_BOOT_FILE` côté Vite. Ne jamais y mettre un journal brut. Le middleware `/_internal/startup` fonctionne avec Vite en développement et en prévisualisation. Un déploiement statique de `dist/` nécessite un service interne équivalent, protégé avec le dashboard. La démo locale H2 et la base MySQL sont indépendantes.

## Navigation et indicateurs

- **Accueil** affiche une sélection de véhicules libres aujourd’hui, à l’heure de Tunis. Le catalogue complet se trouve sur `/vehicules`. Les sélections peuvent se partager par URL, par exemple `/vehicules?categorie=SUV`.
- **Véhicules** mène à `/vehicules/:id`. La fiche indique le tarif, l’agence et le montant pour les dates choisies. Le jour de retour est inclus. Un véhicule au statut DISPONIBLE reste indisponible pendant une réservation en attente ou confirmée.
- **Agences** présente le réseau sur `/agences`, puis les coordonnées et le parc disponible sur `/agences/:id`. Le guide de location se trouve sur `/service` et la présentation du projet sur `/esprit`.
- **Vue d’ensemble** sur `/gestion/resume` compte les réservations selon leur date de départ, annulations comprises. **Aujourd’hui** répartit les départs par statut. **7 jours** affiche les six jours précédents et le jour courant. **Le mois** affiche le mois civil. Les flèches permettent de consulter les semaines ou mois voisins, notamment si la date du jour est hors du jeu de démonstration. Cliquer sur une colonne ouvre les réservations concernées. Les autres indicateurs restent globaux.
- **Gestion** donne accès à chaque liste par une URL, par exemple `/gestion/reservations`. Les lignes sont regroupées par pages de douze. Cliquer sur la ligne ou utiliser le chevron au clavier pour ouvrir les détails. Échap ferme la fiche.

## Périmètre

| Écran | Opérations Spring Boot |
| --- | --- |
| Location | Catalogue du jour, fiches véhicules et agences. Recherche par ville, catégorie et période. Réservation en attente avec création simultanée du contrat |
| Vue d’ensemble | Chiffre d’affaires par agence, clients les plus actifs, synthèse des contrats et encaissements |
| Contrats | Liste, détail par numéro, création, modification, suppression, affectation à une réservation unique par dates, recherche par client et échéance |
| Réservations | Liste complète, détail et recherche par client, véhicule et intervalle de dates de fin |
| Paiements | Consultation de la liste ou d’un paiement par numéro |
| Agences | Liste complète et filtre facultatif par montant de contrat |
| Parc, clients, employés, maintenances et équipements | Consultation, recherche locale et fiche par ligne |

Le stockage local conserve les derniers critères de recherche et les 100 dernières écritures réussies depuis ce navigateur. Ce journal est modifiable et ne remplace pas un audit serveur. Les images illustrent les catégories, car l’API ne fournit pas de photo individuelle. Les montants sont affichés en dinars tunisiens.

**Avant toute mise en ligne publique**, protéger l’accès au tableau de bord et aux routes d’administration côté serveur. Cette version de l’API n’expose aucune authentification. Le frontend revérifie la disponibilité avant l’envoi. Spring verrouille le véhicule et vérifie les chevauchements avant de créer le contrat d’une réservation active.

## Validation et captures

```bash
npm run build
npx playwright install chromium
npm test
```

Le test lance des instances isolées de Spring/H2 et Vite sur les ports 18081 et 15173. Il vérifie l’accès direct au catalogue, le rechargement d’une fiche, les trois périodes du graphique, les modales, le refus d’un chevauchement, le parcours de réservation, le refus d’un client inconnu, les opérations sur les contrats, les recherches, les paiements et le journal. Il arrête puis redémarre Spring, vérifie la persistance du contrat, exécute une requête Swagger et contrôle le préremplissage et l’annulation d’une écriture. Avec Chromium déjà installé, définir par exemple `CHROMIUM_PATH=/usr/bin/chromium` au lieu de télécharger le navigateur.

Pour renouveler les captures, lancer la démonstration et Vite sur le port 5173 puis exécuter `node demo/screenshots.mjs` et `CAPTURE=1 npm test`. Utiliser exclusivement les données fictives.

Le dossier `dist/` contient la version de production. Prévoir un reverse proxy pour `/api` et une réécriture vers `/index.html` des chemins de navigation pour permettre le rechargement direct de chaque page.

## Interface

React, React Router, TypeScript, Vite, TanStack Query, Motion, Lucide et Plus Jakarta Sans. Navigation, arrondis et barre latérale inspirés de [Miraglow](https://github.com/Drakenfly1/Miraglow). Direction visuelle inspirée des références automobiles fournies, dont la vidéo de six2eight. Illustrations automobiles générées pour AutoLoc. Animation de chargement adaptée du [composant de themrsami sur Uiverse](https://github.com/uiverse-io/galaxy/blob/main/loaders/themrsami_weak-kangaroo-79.html) sous [licence MIT](docs/Uiverse-LICENSE).
