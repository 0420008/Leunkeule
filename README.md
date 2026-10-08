# 🇸🇳 Leunkeulé - Plateforme d'Échange et de Partage de Compétences au Sénégal

**Leunkeulé** (du wolof *« s'entraider, collaborer, se relier »*) est une plateforme web moderne et responsive (PWA / TWA) conçue pour mettre en relation les Sénégalais souhaitant apprendre ou enseigner diverses compétences : soutien scolaire, langues nationales (Wolof, Pulaar, Sérère), programmation, artisanat, cuisine locale, musique et arts.

---

## 🚀 Démarrage Rapide

### 1. Prérequis
- [Node.js](https://nodejs.org/) version 18 ou supérieure
- [npm](https://www.npmjs.com/) (inclus avec Node.js) ou [bun](https://bun.sh/)

### 2. Installation des dépendances
Ouvrez votre terminal dans le dossier du projet extrait :

```bash
npm install
```

### 3. Lancement en mode Développement
Pour lancer le serveur avec rechargement à chaud (Hot Reload) :

```bash
npm run dev
```

L'application sera accessible sur :  
👉 **http://localhost:3000** (ou le port indiqué dans la console)

---

## 📦 Scripts Disponibles

| Commande | Action |
|---|---|
| `npm run dev` | Lance le serveur Express + Vite en mode développement |
| `npm run build` | Compile le code React/TypeScript pour la production dans le dossier `dist/` |
| `npm run start` | Démarre le serveur Express en mode production |
| `npm run lint` | Vérifie la syntaxe TypeScript sans émettre de fichiers |
| `npm run pack:zip` | Génère l'archive ZIP complète du projet |

---

## 🏗️ Architecture du Projet

```text
leunkeule/
├── public/                     # Fichiers statiques, icônes PWA, manifest, service worker
│   ├── manifest.json           # Configuration PWA pour installation mobile/desktop
│   ├── sw.js                   # Service Worker pour mise en cache hors-ligne
│   ├── icon-192.png            # Icône application 192x192
│   ├── icon-512.png            # Icône application 512x512
│   ├── icon-maskable-512.png   # Icône adaptative Android
│   ├── .well-known/            # Vérification de domaine (assetlinks.json pour Play Store)
│   └── leunkeule-project.zip   # Archive téléchargeable du code source
├── src/                        # Code source Frontend React
│   ├── components/             # Composants réutilisables (Header, Footer, Modals, etc.)
│   ├── contexts/               # Contextes React (AuthContext, ThemeContext)
│   ├── pages/                  # Vues (Home, Marketplace, Dashboard, Messages, Admin, etc.)
│   ├── services/               # Client API (requêtes vers le serveur backend)
│   ├── types/                  # Définitions TypeScript (User, CourseOffer, Request, etc.)
│   ├── App.tsx                 # Composant racine et routage par état
│   └── main.tsx                # Point d'entrée React 18
├── server.ts                   # Serveur backend Express (API REST, Auth JWT, base de données JSON)
├── data/                       # Stockage persistant des données locales
├── package.json                # Dépendances et scripts npm
├── vite.config.ts              # Configuration Vite & Tailwind CSS
├── tsconfig.json               # Configuration TypeScript
└── README.md                   # Ce fichier de documentation
```

---

## ✨ Fonctionnalités Incluses

1. **Authentification Sécurisée** : Inscription, Connexion, Hashage des mots de passe (bcrypt), sessions JWT avec persistance locale.
2. **Gestion de Profils Multi-Rôles** : Enseignant, Apprenant, ou les deux.
3. **Offres de Cours & Demandes** : Création, modification, filtrage par matière, niveau, ville (Dakar, Thiès, Saint-Louis, Touba, etc.), quartier, et tarif en FCFA.
4. **Messagerie en Temps Réel** : Conversations directes entre apprenants et professeurs avec accusés de lecture et horodatages.
5. **Avis & Recommandations** : Système de notation par étoiles et commentaires vérifiés.
6. **Favoris & Tableau de Bord** : Gestion personnalisée des cours sauvegardés et des demandes actives.
7. **Panneau d'Administration** : Modération des utilisateurs, validation/suspension d'offres et d'annonces.
8. **Thème Clair / Sombre** : Mode sombre soigné et adapté aux environnements à faible luminosité.
9. **Compatibilité Mobile PWA & Google Play Store (TWA)** : Installable directement sur smartphone et prête pour packaging Android via Bubblewrap / Digital Asset Links.

---

## 📱 Déploiement sur Google Play Store (TWA / Bubblewrap)

Le projet intègre déjà tous les prérequis Google Play Store :
- Fichier `public/manifest.json` valide avec icônes maskable.
- Service Worker `public/sw.js` pour la conformité PWA.
- Fichier `public/.well-known/assetlinks.json` pour la validation de domaine Trusted Web Activity.

Pour générer l'Android App Bundle (`.aab`) pour la Google Play Console :
```bash
npx @bubblewrap/cli init --manifest=https://votre-domaine.com/manifest.json
npx @bubblewrap/cli build
```

---

## 📄 Licence
Ce projet a été développé sur mesure pour **Leunkeulé Sénégal**. Tous droits réservés.
"# Leunkeule" 
