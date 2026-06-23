# AgriDoc 🌿

Diagnostic des maladies des plantes par photo, pour les agriculteurs de la région de l'Oriental (Maroc). Comptes utilisateurs, historique personnel, chat communautaire par culture, et lecture vocale des résultats.

**100% gratuit** : IA via l'API Gemini (Google, free tier sans carte bancaire), base de données SQLite locale, lecture vocale via la Web Speech API du navigateur.

## Fonctionnalités

- 📷 **Diagnostic par photo** : upload/capture, analyse IA, traitement conseillé en FR/AR
- 🔊 **Lecture vocale du diagnostic** : en français, arabe standard, ou arabe avec voix marocaine — pour les utilisateurs qui ne lisent pas facilement
- 🔐 **Comptes utilisateurs** : inscription/connexion par email + mot de passe, avec **vérification que le domaine de l'email existe réellement** (rejette les adresses inventées)
- 🕘 **Historique personnel** : chaque diagnostic est sauvegardé et consultable, avec relecture vocale et suppression possible
- 💬 **Chat communautaire en temps réel** : 5 salons thématiques (Général, Blé & Orge, Olivier, Agrumes, Maraîchage) via WebSocket
- 🍃 **Habillage visuel nature** : fond d'écran illustré (feuilles, champs, olivier, blé) en SVG léger, sans dépendance externe

## Stack

- **Frontend** : React + Vite
- **Backend** : Node.js / Express + WebSocket (`ws`)
- **Base de données** : SQLite via le module natif `node:sqlite`
- **Auth** : mots de passe hashés (`bcryptjs`), sessions JWT (`jsonwebtoken`), vérification de domaine email par requête DNS MX (module natif `node:dns`)
- **IA** : API Gemini (Google), modèle `gemini-2.5-flash`, capacité vision — gratuit
- **Lecture vocale** : Web Speech API (native au navigateur, gratuite, aucune clé API)

## ⚠️ Prérequis : Node.js 22.5 ou plus récent

Ce projet utilise `node:sqlite`. Vérifie ta version :
```bash
node -v
```
Si nécessaire, mets à jour depuis [nodejs.org](https://nodejs.org) (version LTS).

## Comment fonctionne la vérification d'email (point important)

Quand quelqu'un s'inscrit, le serveur :
1. Vérifie que le format de l'email est correct (présence d'un `@`, d'un domaine, etc.)
2. Fait une requête DNS pour vérifier que le **domaine** (la partie après le `@`) a un enregistrement MX, c'est-à-dire qu'il peut réellement recevoir des emails

Cela bloque les adresses avec un domaine inventé (ex: `test@xyzinventefaux123.com`), sans pour autant envoyer un vrai email de confirmation (qui demanderait un service payant ou un nom de domaine personnel — voir la section "Aller plus loin" en bas).

## Lecture vocale : comment ça marche

Le bouton "Écouter le diagnostic" utilise la synthèse vocale **déjà intégrée au navigateur** de l'utilisateur (aucune installation, aucune clé API). Trois choix sont proposés :
- **Français**
- **Arabe** (voix arabe standard)
- **Darija (voix marocaine)** — utilise le texte arabe standard lu avec la voix `ar-MA` quand le navigateur/téléphone la propose ; sinon il retombe sur la meilleure voix arabe disponible

**Note pour la démo** : la disponibilité des voix dépend de l'appareil et du système (Windows, Android, iOS ont chacun leurs propres voix installées). Teste sur le téléphone/ordinateur qui servira à la démo avant le jour J, et si la voix "ar-MA" n'est pas trouvée sur cet appareil, l'app retombe automatiquement sur une voix arabe générique plutôt que de planter.

## Obtenir ta clé API Gemini (gratuite, 2 minutes)

1. Va sur **[aistudio.google.com](https://aistudio.google.com)**
2. Connecte-toi avec un compte Google
3. **"Get API key"** → **"Create API key"**
4. Copie la clé (commence par `AIza...`)

Ne configure pas de facturation sur le projet Google Cloud associé pour rester sur le free tier.

## Lancer le projet en local

### 1. Installer les dépendances
```bash
npm install
```

### 2. Configurer les variables d'environnement
```bash
cp .env.example .env
```
Édite `.env` :
```
GEMINI_API_KEY=AIzaxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
JWT_SECRET=choisis_une_phrase_secrete_random_ici
PORT=3001
```

### 3. Lancer le backend (terminal 1)
```bash
npm run server
```

### 4. Lancer le frontend (terminal 2)
```bash
npm run dev
```
Ouvre l'URL affichée (en général `http://localhost:5173`).

---

## 🚀 Déployer AgriDoc pour le rendre accessible en ligne (lien + téléphone)

On va utiliser **Render.com**, gratuit, qui supporte Node.js et WebSocket nativement.

### Étape 1 — Mettre le projet sur GitHub

Render déploie depuis un dépôt Git. Si tu n'as pas encore mis ce projet sur GitHub :

```bash
cd agridoc
git init
git add .
git commit -m "Premier commit AgriDoc"
```

Crée un nouveau dépôt sur [github.com/new](https://github.com/new), puis :
```bash
git remote add origin https://github.com/TON_USERNAME/agridoc.git
git branch -M main
git push -u origin main
```

### Étape 2 — Créer un compte Render

Va sur **[render.com](https://render.com)** → inscription gratuite (avec GitHub, c'est le plus rapide).

### Étape 3 — Déployer avec le fichier `render.yaml` (déjà inclus dans le projet)

1. Dans le tableau de bord Render, clique sur **"New +"** → **"Blueprint"**
2. Connecte ton dépôt GitHub `agridoc`
3. Render détecte automatiquement le fichier `render.yaml` à la racine du projet et propose la configuration
4. Avant de valider, il te demandera de renseigner la variable **`GEMINI_API_KEY`** (la seule non générée automatiquement) — colle ta clé Gemini
5. Clique sur **"Apply"** / **"Create"**

Render va automatiquement :
- Installer les dépendances et builder le frontend (`npm install && npm run build`)
- Démarrer le serveur (`npm run start`)
- Créer un disque persistant pour la base de données SQLite (donc tes utilisateurs et leur historique survivent aux redéploiements)
- Générer une URL publique du type `https://agridoc.onrender.com`

### Étape 4 — Si tu préfères une config manuelle (sans `render.yaml`)

1. **"New +"** → **"Web Service"**
2. Connecte ton dépôt GitHub
3. Renseigne :
   - **Build Command** : `npm install && npm run build`
   - **Start Command** : `npm run start`
   - **Plan** : Free
4. Dans **"Environment"**, ajoute les variables :
   - `GEMINI_API_KEY` = ta clé Gemini
   - `JWT_SECRET` = une phrase aléatoire de ton choix
5. Dans **"Disks"**, ajoute un disque :
   - **Mount Path** : `/opt/render/project/src/server/db`
   - **Size** : 1 GB (largement suffisant)
6. Clique sur **"Create Web Service"**

### Étape 5 — Accéder à l'app

Une fois le déploiement terminé (quelques minutes), Render affiche une URL publique (ex: `https://agridoc-xxxx.onrender.com`). Cette URL fonctionne :
- Depuis n'importe quel ordinateur avec un navigateur
- **Depuis un téléphone**, en ouvrant simplement ce lien dans Chrome/Safari mobile — pas besoin d'installer d'application

**Astuce pour le jour du hackathon** : génère un QR code de cette URL (sur [qr-code-generator.com](https://www.qr-code-generator.com/) ou équivalent) pour que le jury puisse scanner et tester directement sur leur propre téléphone.

### ⚠️ Limite du plan gratuit Render à connaître

Le plan gratuit met le service en veille après 15 minutes d'inactivité, et le réveil prend 30-60 secondes au premier accès suivant. Pour ta démo live, ouvre l'app **quelques minutes avant** ton passage pour qu'elle soit déjà "réveillée".

---

## Structure du projet

```
agridoc/
├── render.yaml             # Configuration de déploiement Render
├── server/
│   ├── index.js             # Serveur principal (API REST + WebSocket + fichiers statiques)
│   ├── auth.js               # Inscription, connexion, middleware JWT
│   ├── emailValidation.js    # Vérification de domaine email (DNS MX)
│   ├── chat.js                # Logique WebSocket du chat par salon
│   └── db/
│       └── database.js        # Initialisation SQLite + schéma des tables
├── src/
│   ├── App.jsx                  # Orchestrateur principal (navigation, état connecté)
│   ├── App.css                  # Tous les styles (identité visuelle "terroir")
│   ├── i18n.js                   # Traductions FR / AR
│   ├── context/
│   │   └── AuthContext.jsx       # État d'authentification global (React Context)
│   ├── hooks/
│   │   └── useSpeech.js           # Hook de synthèse vocale (Web Speech API)
│   ├── components/
│   │   ├── SpeakResultButton.jsx  # Bouton "écouter le diagnostic" avec choix de langue
│   │   └── NatureBackground.jsx   # Fond d'écran SVG thème nature
│   └── views/
│       ├── AuthView.jsx           # Connexion / inscription
│       ├── ScannerView.jsx        # Scan de plante (diagnostic IA)
│       ├── HistoryView.jsx        # Historique personnel des diagnostics
│       └── ChatView.jsx            # Chat temps réel par salon
├── .env.example
└── package.json
```

## Modèle de données (SQLite)

- **users** : id, email, password_hash, pseudo, created_at
- **diagnoses** : id, user_id, plante_identifiee, etat, maladie_fr/ar, confiance, symptomes_fr/ar, traitement_fr/ar, urgence, prevention_fr/ar, image_data, created_at
- **chat_messages** : id, room, user_id, pseudo, content, created_at

## Aller plus loin (après le hackathon)

- **Vrai email de confirmation** : nécessite un nom de domaine personnel (~10$/an) vérifié sur un service comme Resend, pour envoyer un email à n'importe quelle adresse (pas seulement la tienne).
- **Vraie synthèse darija** : des services spécialisés existent (ex: FineVoice, SpeechGen) mais sont payants — utile si le projet continue après le hackathon.
- **Carte de propagation des maladies** par zone géographique.
- **Export PDF de l'historique** pour un technicien agricole.

## Limite de responsabilité

Cet outil est une aide à la décision, pas un substitut à un avis d'expert agricole — mentionné dans le footer de l'app.
