c’est une version légère de FSRS adaptée au calcul mental.

1. Le modèle de carte

Chaque “carte” (un calcul) a des champs clés :

a, b, op, answer → l’exercice lui-même

S = stabilité (en jours) — plus S est grand, plus on peut attendre longtemps avant la prochaine révision

D = difficulté (≈ 1..10) — plus D est grand, plus l’item est difficile

reps, lapses — nb de révisions et d’oublis

dueAt — échéance (timestamp) de la prochaine révision

seenCount, correctCount — pour mesurer la maîtrise par niveau

Au tout début, S ≈ 0.5 jour, D ≈ 6, et dueAt = now() (révision immédiate possible).

2. Création du “deck”

Le deck est généré en fonction de la config :

numberRange (par défaut 10) → toutes les paires 1..N

includeAddition, includeSubtraction

On évite les soustractions négatives (a ≥ b).

3. Notion de niveau (pédagogique)

Les niveaux ne sont pas FSRS, c’est un gating pédagogique par difficulté du calcul :

difficultyScore(card) = a + b

LEVEL_THRESHOLDS = [5, 10, 20, ∞]

Niveau 1 : a+b ≤ 5

Niveau 2 : a+b ≤ 10

Niveau 3 : a+b ≤ 20

Niveau 4 : tout le reste
Le niveau courant est config.unlockedLevel (0 → Niv 1, 1 → Niv 2, …).

Déblocage d’un niveau

On calcule la maîtrise du niveau : une carte est “maîtrisée” si elle a été vue ≥ 3 fois et ≥ 80 % de bonnes réponses.
Si ≥ 80 % des cartes du niveau courant sont maîtrisées → on débloque le niveau suivant.

4. Sélection de la prochaine carte

On filtre les cartes du niveau courant. Puis :

on prend d’abord celles échéantes (dueAt ≤ now) → tirage au hasard pour varier,

s’il n’y en a pas, on prend l’item avec la probabilité de rappel la plus basse (donc le plus “fragile” à ce moment-là).

La probabilité de rappel R est calculée (façon FSRS) à partir du temps écoulé depuis la dernière révision et de la stabilité S. Intuitivement, R décroît quand le temps passe; plus S est grand, plus R décroît lentement.

5. Notation automatique (0..3)

Quand l’élève répond, tu convertis en un rating FSRS:

0 = Again → mauvaise réponse

1 = Hard → correct mais lent (~ > 12 s)

2 = Good → correct moyen (~ ≤ 6–12 s)

3 = Easy → correct et rapide (~ ≤ 3 s)

Ce rating est envoyé à fsrs.update(...) avec le temps de réponse (en secondes) et le taux de rétention visé (par défaut desiredRetention = 0.9).

6. Mise à jour FSRS (S, D, dueAt)

fsrs.update(card, rating, elapsedSec, desiredRetention) renvoie une carte mise à jour :

S (stabilité) augmente surtout pour les bonnes réponses (plus si “Easy”, moins si “Hard”),

D (difficulté) s’ajuste selon le rating,

dueAt (prochaine échéance) est recalculé pour viser la proba de rappel ≈ desiredRetention au moment de la prochaine révision
(idée FSRS : on choisit un intervalle tel que la proba de se souvenir à cette date soit ~ 90 % si desiredRetention=0.9, avec un plancher minIntervalHours pour éviter des intervalles trop courts).

Conséquences :

Mauvaise réponse (0) → stabilité baisse/peu progresse, l’item revient très vite.

Bonne & rapide (3) → stabilité grimpe fortement → intervalle beaucoup plus long.

7. Feedback & minuterie

Après la réponse :

si c’est faux → message rouge + bonne réponse affichée pendant 2–3 s

si c’est bon → “👏 Bravo !” pendant ~1 s

Pendant le feedback, le minuteur du jour est en pause (on ne “mange” pas le temps de session pendant la lecture du feedback).

Le minuteur journalier incrémente sessionSecondsToday jusqu’à atteindre minutesPerDay \* 60.

8. Statistiques de session

reviewedToday, correctToday → incrémentés à chaque réponse.

timeDoneStr / timeTotalStr, progressPctDay → pilotent l’UI de progression du jour.

9. Persistance

LocalStorage à chaque modif (immédiat).

Cloud Firestore de façon throttlée (par ex. toutes les ~10 s) pour éviter l’erreur “Write stream exhausted”.

Écriture immédiate (bypass du throttle) sur les moments importants : déblocage de niveau, fin de session, fermeture d’onglet (flush).

Comment raisonner avec ça (exemples)

Un item facile et répondu très vite → rating=3 → S ↑↑ → prochaine révision lointaine.

Un item raté → rating=0 → S faible → revient vite, jusqu’à ce que la succession de bonnes réponses augmente S.

Tu débloques Niv 2 seulement quand ~80 % des cartes du Niv 1 sont maîtrisées (≥ 3 vues et ≥ 80 % correctes). C’est indépendant du SRS pur : c’est une barrière pédagogique pour contrôler la difficulté des calculs rencontrés.
