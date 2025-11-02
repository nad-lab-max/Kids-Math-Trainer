Détail de l’algorithme FSRS simplifié

# 🧠 FSRS – Free Spaced Repetition Scheduler (version simplifiée)

Ce document explique la logique de répétition espacée utilisée dans **Kids Math Trainer**.

---

## 🎯 Objectif

Le but de FSRS est d’optimiser la révision des cartes (opérations mentales)  
pour maximiser la **rétention à long terme** tout en minimisant le **temps d’étude quotidien**.

Chaque carte d’addition/soustraction est associée à deux paramètres :

| Paramètre | Description                                                          | Valeur initiale |
| --------- | -------------------------------------------------------------------- | --------------- |
| `S`       | Stabilité de la mémoire (en jours) – combien de temps on se souvient | 0.5             |
| `D`       | Difficulté perçue de la carte                                        | 6.0             |

---

## ⚙️ Processus d’apprentissage

À chaque réponse, la carte est évaluée selon :

- la **justesse** (`correct` ou `incorrect`),
- et le **temps de réponse** (plus c’est rapide, mieux c’est).

L’algorithme attribue une **note automatique** :
| Note | Interprétation | Conditions |
|------|----------------|-------------|
| 0 | Encore (faux) | mauvaise réponse |
| 1 | Difficile | correct en > 12s |
| 2 | Moyen | correct en 6–12s |
| 3 | Facile | correct en < 6s |

---

## 🔁 Mise à jour des paramètres (simplifiée)

Pour chaque carte :

```ts
// stabilité après révision
S_new = S_old * (1 + α * rating)

// prochaine échéance
dueAt = now + S_new * β
α : facteur d’ajustement (≈ 0.1)

β : facteur de conversion jours → millisecondes

la stabilité augmente avec chaque bonne réponse,

et redescend si l’enfant se trompe.

📈 Exemple
Session	Réponse	Temps	Note	Stabilité (S)	Prochaine révision
1	Faux	—	0	0.5 → 0.3	maintenant
2	Correct	10s	2	0.3 → 0.36	+1 jour
3	Correct	4s	3	0.36 → 0.47	+2 jours
4	Correct	3s	3	0.47 → 0.61	+3 jours

Au fil du temps :

Les cartes “faciles” sont revues moins souvent.

Les cartes “fausses” reviennent rapidement.

L’entraînement devient plus efficace et personnalisé.

🧩 Références
Original FSRS Algorithm

Leitner System (1973)

Ebbinghaus Forgetting Curve

🔬 Adaptation Kids Math Trainer
Cette version FSRS est volontairement simplifiée :

temps et justesse sont les seuls critères ;

les calculs se font côté client (pas de serveur) ;

les enfants ne voient pas les “scores internes”.

👉 Résultat : apprentissage naturel, sans surcharge cognitive.
```
