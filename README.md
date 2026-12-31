# Zeffelys, site 2D

React 19, Vite, TypeScript, Three.js r188, Zustand. `npm install`, puis `npm run dev` ou `npm run build` (page `dist/index.html` autonome et dossier `dist/i` des images).

- `src/donnees.ts` : packs, pièces, prix, textes des pièces. Ce qui porte `exemple: true` est inventé : corriger, puis passer à `false` pour enlever l'étoile.
- `src/magasin.ts` : sélection gardée dans le navigateur, total, phase de la lune.
- `src/ui` : `App.tsx` (rubriques), `Reservation.tsx` (billet, calendrier, demande), `pieces.tsx` (titres, boutons, prix, compteur, icônes).
- `src/scene/moteur.ts` : une seule toile pour toute la page ; chaque `<Scene>` reçoit `vu` (entrée), le temps (repos) et `hov`, `x`, `y` (survol). Sur téléphone, la scène au centre de l'écran compte comme survolée. La finesse baisse seule si l'appareil peine.
- `src/scene/*` : fond (cordes de lumière), hero, portes (packs), cortege, plateau (voitures), effets (hublot, orgue, étincelles, fumée), garde et cordon, film et drone, surprises, final (billet, lune, emblème).
- `outils/images.py` : images tirées de l'affiche et des publications Instagram, agrandies (Real-ESRGAN) et détourées (IS-Net).

Maquette : aucune demande n'est envoyée, aucune disponibilité n'est vérifiée. Voitures : modèles CC BY 4.0, auteurs dans `CREDITS`, à garder affichés.
