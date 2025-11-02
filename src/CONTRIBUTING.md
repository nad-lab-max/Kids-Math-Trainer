# 🤝 Contribuer à Kids Math Trainer

Merci de ton intérêt pour **Kids Math Trainer** !  
Ce projet vise à aider les enfants à apprendre les additions et soustractions de manière ludique et intelligente grâce à la **répétition espacée (SRS)** et à l’algorithme **FSRS**.

Ce document explique comment installer le projet, proposer des améliorations, et maintenir une cohérence dans le code et le style.

---

## 🚀 Objectif du projet

Créer une application éducative :

- Simple et intuitive pour les enfants.
- Basée sur des principes scientifiques de mémorisation (FSRS).
- Facilement extensible (autres opérations, suivi des progrès, profils multiples…).

---

## 🧰 Stack technique

| Outil                    | Rôle                                                        |
| ------------------------ | ----------------------------------------------------------- |
| **Vite**                 | Environnement de build rapide pour React                    |
| **React (TypeScript)**   | Interface principale                                        |
| **Tailwind CSS**         | Design responsive et lisible                                |
| **Firebase (Firestore)** | Stockage cloud sécurisé                                     |
| **FSRS-lite**            | Implémentation locale de l’algorithme de répétition espacée |

---

## 🧑‍💻 Installation du projet

### 1️⃣ Cloner le dépôt

```bash
git clone https://github.com/<ton-repo>/kids-math-trainer.git
cd kids-math-trainer
2️⃣ Installer les dépendances
bash
Copier le code
npm install
3️⃣ Lancer le serveur local
bash
Copier le code
npm run dev
L’application sera disponible sur :
👉 http://localhost:5173

🧱 Structure du projet
bash
Copier le code
src/
 ├── components/
 │    └── MathTrainer.tsx      # Interface principale du jeu
 ├── hooks/
 │    └── useSRS.ts            # Logique de répétition espacée FSRS
 ├── services/
 │    └── storage.ts           # Sauvegarde locale + Firestore
 ├── fsrs-lite.ts              # Modèle FSRS simplifié
 ├── types.ts                  # Types globaux et constantes
 ├── App.tsx                   # Gestion des profils (pseudo)
 └── main.tsx                  # Point d’entrée React / Tailwind
✨ Principes de contribution
Coder proprement

TypeScript strict (pas de any sans raison).

Pas de logique complexe dans les composants d’interface (placer dans hooks).

Fonctions pures dès que possible.

Suivre le style Tailwind

Utiliser des classes Tailwind pour tout le style.

Pas de CSS global ni d’inline-style inutile.

Nommer clairement

MathTrainer = composant UI principal.

useSRS = logique du scheduler FSRS.

storage.ts = gestion persistance (local + cloud).

Écrire des commits lisibles

Format recommandé :

makefile
Copier le code
feat: ajout du mode multiplication
fix: correction du blocage au chargement des cartes
refactor: simplification de useSRS.ts
docs: amélioration du README
Toujours en français ou en anglais, mais de manière cohérente.

🧩 Ajout de fonctionnalités
Avant de soumettre une nouvelle fonctionnalité :

Créer une branche dédiée

bash
Copier le code
git checkout -b feat/nom-fonctionnalite
Tester localement

Vérifier que npm run dev démarre sans erreur.

Tester avec plusieurs pseudos (ex : emma, leo…).

Mettre à jour la documentation

Ajouter ou modifier le README.md si nécessaire.

Si la fonctionnalité touche Firestore, indiquer les nouvelles règles de sécurité.

Soumettre une Pull Request

Décrire clairement le but et le fonctionnement.

Mentionner les fichiers principaux modifiés.

🔐 Sécurité et confidentialité
Aucun mot de passe ni donnée personnelle n’est stocké.

Les profils sont identifiés uniquement par un pseudo local.

Firestore est protégé par des règles de sécurité strictes :

js
Copier le code
allow read, write: if request.resource.id == playerId;
Ne jamais partager de clés Firebase publiques dans un dépôt public.

📈 Roadmap de développement
 Mode multiplication / division

 Suivi des séries (streaks)

 Tableau de bord enseignant

 Interface sonore et animations

 Intégration Google Analytics

 Système de badges / récompenses

 Mode hors-ligne complet (PWA)

🧠 Bonnes pratiques de code
Utiliser des hooks React pour toute logique d’état.

Toujours découper le code long (>200 lignes) en modules.

Commenter brièvement les blocs FSRS pour garder la logique claire.

Ne jamais mélanger logique et présentation.

🤝 Crédits
Créé avec ❤️ par [Ton Nom / Pseudo]
Contributions bienvenues via Pull Requests !

📜 Licence
Ce projet est distribué sous licence MIT.
Tu peux l’utiliser, le modifier et le redistribuer librement.

“On apprend mieux en s’amusant — surtout avec des maths !” 🧮
```
