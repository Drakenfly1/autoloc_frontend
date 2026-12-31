# AutoLoc · ESPRIT

Plateforme de location automobile en Tunisie développée dans le cadre d’un projet académique à **ESPRIT**. Le site et l’espace de gestion utilisent les 16 opérations REST de [l’API Spring Boot AutoLoc](https://github.com/Drakenfly1/autoloc_api/tree/97f396a71316706d1726147480438f45deb8a9c6).

## Aperçu

Captures de Chromium avec le serveur Spring Boot en fonctionnement et des données de démonstration fictives.

### Accueil et recherche

![Page d’accueil avec formulaire de recherche et quatre catégories de véhicules](docs/accueil.png)

### Réservation avec contrat

![Demande de réservation avec tarif journalier, durée et montant total](docs/reservation.png)

### Tableau de bord

![Espace de gestion avec revenus des agences, clients et contrats](docs/dashboard.png)

### Version mobile

<img src="docs/mobile.png" alt="Recherche de véhicule sur téléphone" width="320">

## Lancer le projet

Utiliser Node.js 22.12+ ou 24, npm et un JDK 17 ou 21 pour compiler l’API. Les instructions de démonstration utilisent Bash, curl et sha256sum.

Depuis le répertoire frontend, installer les dépendances.

```bash
npm ci
```

### Avec votre serveur Spring et MySQL

Démarrer l’API avec sa configuration MySQL, puis exécuter `npm run dev`. Vite relaie les requêtes `/api` vers `http://127.0.0.1:8081`. Pour un autre serveur, définir son origine sans le suffixe `/api`.

```bash
API_ORIGIN=http://127.0.0.1:8081 npm run dev
```

Le serveur doit déjà disposer de clients, d’agences et de véhicules. Il n’expose pas de création de client ni de gestion du parc par REST.

### Démonstration autonome avec Spring et H2

Pour tester sans toucher à MySQL, compiler l’API dans un dossier voisin. Si elle existe déjà, réutiliser le dépôt et son JAR. La version testée est le commit `97f396a`.

```bash
git clone https://github.com/Drakenfly1/autoloc_api.git ../autoloc_api
(cd ../autoloc_api && bash mvnw -DskipTests package)
npm run demo
```

Le script lance le JAR Spring sur le port 8081 avec H2 en mémoire, en mode de compatibilité MySQL. Il télécharge le pilote H2 depuis Maven Central et vérifie son empreinte SHA-256. Le jeu de données [demo/data.sql](demo/data.sql) est réinitialisé à chaque démarrage. Pour choisir un JAR ailleurs, exporter `API_JAR` avec son chemin absolu. Les fichiers JAR sont exclus de Git.

Dans un autre terminal, lancer `npm run dev` puis ouvrir l’adresse indiquée par Vite.

1. Rechercher une **Citadine** à **Tunis** avec les dates proposées.
2. Sélectionner une Polo, noter le numéro du véhicule et saisir l’identifiant client **1**. Les jours de départ et de retour sont inclus dans le calcul.
3. Retrouver la réservation dans **Tableau de bord → Réservations** avec le numéro de client, celui du véhicule et une période incluant la date de retour.
4. Rechercher les contrats du client **Mansour**, prénom **Amel**. Consulter les paiements, les agences et le journal local.

## Périmètre

| Écran | Opérations Spring Boot |
| --- | --- |
| Location | Recherche par ville, catégorie et période. Réservation en attente avec création simultanée du contrat |
| Vue d’ensemble | Chiffre d’affaires par agence, clients les plus actifs, synthèse des contrats et encaissements |
| Contrats | Liste, détail par numéro, création, modification, suppression, affectation à une réservation unique par dates, recherche par client et échéance |
| Réservations | Recherche par client, véhicule et intervalle de dates de fin |
| Paiements | Consultation de la liste ou d’un paiement par numéro |
| Agences | Recherche des agences ayant un contrat supérieur à un montant donné |

Le stockage local conserve les derniers critères de recherche et les 100 dernières écritures réussies depuis ce navigateur. Ce journal est modifiable et ne remplace pas un audit serveur. Les images illustrent les catégories, car l’API ne fournit pas de photo individuelle. Les montants sont affichés en dinars tunisiens.

**Avant toute mise en ligne publique**, protéger l’accès au tableau de bord et aux routes d’administration côté serveur. Cette version de l’API n’expose aucune authentification. Le frontend revérifie la disponibilité avant l’envoi. Une garantie contre deux réservations simultanées nécessite un contrôle transactionnel côté serveur.

## Validation et captures

```bash
npm run build
npx playwright install chromium
npm test
```

Le test lance des instances isolées de Spring/H2 et Vite sur les ports 18081 et 15173. Il exerce le parcours de réservation, le refus d’un client inconnu, les opérations sur les contrats, les recherches, les paiements et le journal. Avec Chromium déjà installé, définir par exemple `CHROMIUM_PATH=/usr/bin/chromium` au lieu de télécharger le navigateur.

Pour renouveler les captures, lancer la démonstration et Vite sur le port 5173 puis exécuter `node demo/screenshots.mjs` et `CAPTURE=1 npm test`. Utiliser exclusivement les données fictives.

Le dossier `dist/` contient la version de production. Prévoir un reverse proxy pour `/api` sur l’hébergement cible.

## Interface

React, TypeScript, Vite, TanStack Query, Motion, Lucide et Plus Jakarta Sans. Direction visuelle inspirée des références automobiles fournies, dont la vidéo de six2eight. Illustrations automobiles générées pour AutoLoc. Animation de chargement adaptée du [composant de themrsami sur Uiverse](https://github.com/uiverse-io/galaxy/blob/main/loaders/themrsami_weak-kangaroo-79.html) sous [licence MIT](docs/Uiverse-LICENSE).
