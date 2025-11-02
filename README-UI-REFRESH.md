# Kids Math Trainer — UI Refresh

**Mobile-first, accent bleu, fond gris très clair**. Inspiré de Simple Soroban.

## Inclus
- `src/styles/tokens.css` : variables de couleurs, typographies, classes utilitaires `.kmt-*`.
- `src/hooks/useDeviceProfile.ts` : détection basique (phone/tablet/desktop).
- Suppression des mentions : “Algorithme inspiré de FSRS” et “Données stockées en local et (si configuré) dans le cloud”.
- `index.html` : titre, meta theme-color, viewport amélioré.
- Ajouts d’attributs mobile-friendly sur le champ de **réponse** (si détecté).

## À faire côté app (si besoin)
- Envelopper l’écran d’entraînement avec :
  - wrapper: `.kmt-wrapper` → header minimal + `.kmt-main` + `.kmt-footer`
  - carte: `.kmt-card` avec `.kmt-operation`, `.kmt-answer`, `.kmt-actions`, `.kmt-feedback`

Ces changements sont **non destructifs** : le code métier reste intact.