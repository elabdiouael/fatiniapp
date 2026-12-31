# Zeffelys, site 2D

React 19, Vite, TypeScript, Three.js r188, Zustand. `npm install`, puis `npm run dev` ou `npm run build` (page `dist/index.html` autonome et dossiers `dist/i` des images et `dist/m` des modèles).

- `src/donnees.ts` : packs, pièces, prix, textes des pièces. Ce qui porte `exemple: true` est inventé : corriger, puis passer à `false` pour enlever l'étoile.
- `src/magasin.ts` : sélection gardée dans le navigateur, total, phase de la lune.
- `src/ui` : `App.tsx` (rubriques), `Barre.tsx` et `voile.ts` (barre du haut : un fil d'or calculé comme une vraie corde, des niches, le rideau du menu, la moto qui marque l'avancée), `Phrase.tsx` (la phrase qui se lit au défilement), `Reservation.tsx` (billet, calendrier, demande), `pieces.tsx` (titres et leurs mouvements, boutons, prix, compteur, icônes).
- `src/scene/moteur.ts` : une seule toile pour toute la page ; chaque `<Scene>` reçoit `vu` (entrée), le temps (repos) et `hov`, `x`, `y` (survol). Sur téléphone, la scène au centre de l'écran compte comme survolée. La finesse baisse seule si l'appareil peine.
- `src/scene/modeles.ts` : lecture des objets faits dans Blender (`public/m/*.glb`), matières par lettre, peloton de motos. Si un modèle manque, la page marche sans lui et le titre revient en texte.
- `src/scene/*` : fond, hero (allée, palais, huit motos, lettres d'or), portes (motos ou voiture derrière), cortege (dix motos), autos (plateau tournant, petits objets de la phrase), effets (hublot, orgue, étincelles, fumée), garde et cordon, film et drone, surprises (canon, robot, bulles), final (billet, lune, emblème).
- `blender/` : scripts Python (module `bpy` 5.3.1) qui fabriquent tout : `moto.py`, `palais.py`, `objets.py`, `sprites.py`, outils communs dans `forge.py`, `kit.py`, `formes.py`. La moto est un dessin original, sans marque.
- `essais/` : rendu de la page sans navigateur (jsdom, WeasyPrint, headless-gl) : `node page.mjs largeur hauteur préfixe y0,y1`.
- `outils/images.py` : images tirées de l'affiche et des publications Instagram, agrandies (Real-ESRGAN) et détourées (IS-Net). `outils/v1` garde les images de la première version, plus utilisées.

Maquette : aucune demande n'est envoyée, aucune disponibilité n'est vérifiée. Voitures : modèles CC BY 4.0, auteurs dans `CREDITS`, à garder affichés.
