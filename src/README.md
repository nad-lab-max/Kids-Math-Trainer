# 🧮 Kids Math Trainer

Une application web éducative pour aider les enfants à **maîtriser les additions et soustractions** grâce à la **répétition espacée (SRS)** et à l’algorithme **FSRS (Free Spaced Repetition Scheduler)**.

Développée avec **Vite + React + Tailwind CSS + Firebase**, elle offre un entraînement ludique, progressif et personnalisé — 10 minutes par jour suffisent pour renforcer la mémoire mathématique !

---

## 🚀 Fonctionnalités principales

### 🎯 Objectif pédagogique

Apprentissage fluide des **tables d’addition et de soustraction** (1 à 10), sans opérations triviales avec zéro.

### ⏳ Répétition espacée (SRS)

- Implémente une version simplifiée de l’algorithme **FSRS**.
- Les cartes sont révisées en fonction de la difficulté perçue et du temps de réponse de l’enfant.
- L’application classe automatiquement chaque réponse comme :
  - ❌ _Faux_
  - 😬 _Difficile_
  - 🙂 _Moyen_
  - 👏 _Facile_

### 📊 Progression par niveaux

- Niveau 1 : sommes ≤ 5
- Niveau 2 : sommes ≤ 10
- Niveau 3 : sommes ≤ 20
- Niveau 4 : toutes les opérations

Une **barre de progression** indique la maîtrise du niveau actuel.

### 👧 Multi-profils sans mot de passe

- Connexion simple par **pseudo** (ex : “Emma”, “Léo”).
- Chaque joueur a sa progression séparée.
- Bouton “🔄 Changer de joueur” pour repasser à l’écran d’accueil.

### ☁️ Sauvegarde et synchronisation

- Données enregistrées localement (LocalStorage).
- Synchro automatique avec **Firestore (Firebase)**.
- Sécurité renforcée : chaque pseudo ne peut accéder qu’à ses propres données.

### 🔐 Règles Firestore de production

```js
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    match /players/{playerId} {
      // Accès restreint à l'utilisateur correspondant
      allow read, write: if request.resource.id == playerId;
    }
  }
}
```

📈 Temps de session journalier

10 minutes par défaut (modifiable).

Timer visuel (00:00 / 10:00) pour encourager la régularité.

🧰 Stack technique
Technologie Usage
Vite Environnement de développement rapide
React Interface utilisateur interactive
Tailwind CSS Design minimal et responsive
TypeScript Sécurité de typage et clarté du code
Firebase / Firestore Sauvegarde cloud sécurisée
FSRS Algorithme de répétition espacée personnalisé
📂 Structure du projet
src/
├── components/
│ └── MathTrainer.tsx # Interface principale de l'entraînement
├── hooks/
│ └── useSRS.ts # Logique de répétition espacée (FSRS)
├── services/
│ └── storage.ts # Sauvegarde et chargement (local + cloud)
├── fsrs-lite.ts # Implémentation simplifiée de FSRS
├── types.ts # Types et constantes globales
├── App.tsx # Point d’entrée React (pseudo + profils)
└── main.tsx # Bootstrap de l’application

⚙️ Installation et exécution
1️⃣ Cloner le projet
git clone https://github.com/<ton-repo>/kids-math-trainer.git
cd kids-math-trainer

2️⃣ Installer les dépendances
npm install

3️⃣ Lancer le serveur local
npm run dev

Le projet sera accessible sur :
👉 http://localhost:5173

🔥 Configuration Firebase

1️⃣ Crée un projet Firebase sur https://console.firebase.google.com

2️⃣ Active Firestore Database en mode Production
3️⃣ Copie la config Firebase dans src/services/storage.ts :

const firebaseConfig = {
apiKey: "...",
authDomain: "...firebaseapp.com",
projectId: "...",
};

4️⃣ Vérifie ou publie les règles de sécurité ci-dessus.

🧮 Algorithme FSRS (simplifié)

Chaque carte possède un “score de stabilité” (S) et de “difficulté” (D).
À chaque révision, ces valeurs sont ajustées selon :

la justesse (bonne ou mauvaise réponse),

la rapidité de réponse,

et la rétention souhaitée (90% par défaut).

Les cartes “faciles” reviennent moins souvent, les “difficiles” reviennent plus vite.

🧱 Fonctionnalités prévues (Roadmap)

Mode multiplication / division

Mode entraînement libre (sans SRS)

Compteur de jours consécutifs

Export / import de profil

Mode enseignant (suivi de plusieurs élèves)

Intégration Google Analytics

Ajout de sons et animations ludiques

🧑‍💻 Auteur

Créé avec ❤️ par Nad32

Pour encourager les enfants à apprendre les mathématiques avec plaisir et mémoire durable !

🪪 Licence

Ce projet est distribué sous licence MIT.
Tu peux l’utiliser, le modifier et le redistribuer librement.
