# Zeffelys, site 2D

React 19, Vite, TypeScript, Three.js r188, Zustand. `npm install`, puis `npm run dev` ou `npm run build` (page `dist/index.html` autonome et dossiers `dist/i` des images et `dist/m` des modèles).

- `src/donnees.ts` : packs, pièces, prix, textes des pièces. Ce qui porte `exemple: true` est inventé : corriger, puis passer à `false` pour enlever l'étoile.
- `src/magasin.ts` : sélection gardée dans le navigateur, total, phase de la lune.
- `src/ui` : `App.tsx` (rubriques), `Hero.tsx`, `Entete.tsx`, `bab.ts` et `entete.css` (barre du haut : ouverte en haut de page, elle se referme au défilement en plaque avec un arc central ; `bab.ts` dessine la forme et place les mots, `t` de 0 à 1), `Reservation.tsx` (billet, lune, calendrier, demande), `pieces.tsx` (cadre `Scene`, prix, compteur, fiches), `lettres.tsx` (titres lettre par lettre avec une entrée par rubrique, graisse qui monte sous le curseur, `Cadre` : bord de plaque qui se soulève en arc sous le curseur), `fond.ts` (fond interactif : zellige dont les pièces pivotent et prennent l'or dans le sillage du curseur ; sur téléphone, une main invisible se promène).
- `src/luxe.css` : couleurs, boutons `.btn`, hero ; `src/page.css` : le reste de la page.
- `src/scene/arrivee.ts` : le hero, avec sa propre toile. Phantom sur un plateau tournant, enfilade d'arcs (`arcade.ts`, géométrie et lumière calculées), sol poli qui renvoie la vraie image de la scène, tirage photo (`image.ts` : halo, courbe de film, grain). La caméra suit le curseur, puis passe sous le premier arc au défilement. Attention : dans ce modèle de Phantom, la matière `z_avant` est le capot, et `z_lentille` les phares.
- `src/scene/atelier.ts` : un seul moteur pour toutes les autres scènes. Il dessine celles qui sont à l'écran (reflet du sol, halo, tirage) et copie l'image dans la toile de chaque `<Scene>`. Chaque scène reçoit `vu` (entrée), le temps (repos), `hov`, `x`, `y` (survol). La finesse baisse seule si l'appareil peine.
- `src/scene/rubriques.ts` : alcôves des trois packs, cortège, plateau des voitures, lune. `spectacle.ts` : les quatre effets, chacun avec sa place et sa caméra (mot ou initiales écrits dans le ciel, allée de flammes, voûte d'étincelles, rond de fumée des motos). `tournage.ts` : le drone tourne, vise et photographie ; l'atelier tire vraiment l'image de sa place et envoie l'événement `photo` à la page. `ronde.ts` : poteaux et cordons qui suivent deux lumières. `feu.ts` : flammes, étincelles, feu d'artifice, écriture, fumée.
- `src/scene/motos.ts` : la custom et la café racer, dessinées en code (dessins de la maison, sans marque) ; la sport vient de `public/m/moto*.glb`.
- Le sol de chaque scène ondule sous le curseur (`uRo` dans `arrivee.ts`, `onde` dans `atelier.ts`).
- `src/scene/modeles.ts` : lecture des objets de `public/m/*.glb`, matières par lettre. Si la 3D manque, la page marche avec les images de `public/i`.
- `blender/` : scripts Python (module `bpy` 5.3.1) qui fabriquent nos objets : `moto.py`, `palais.py`, `objets.py`, `sprites.py`, outils communs dans `forge.py`, `kit.py`, `formes.py`. Le site n'utilise plus que la moto, le drone et les poteaux. La moto est un dessin original, sans marque.
- `essais/sansimage.mjs` : retire les images d'un modèle de voiture.
- `?essai` dans l'adresse arrête la boucle et donne `arrivee.saute(s)`, `atelier.saute(s)` et `bab.etat()`, pour avancer les scènes à la main.
- `outils/images.py` : images tirées de l'affiche et des publications Instagram, agrandies (Real-ESRGAN) et détourées (IS-Net). `outils/v1` garde les images de la première version, plus utilisées.

Maquette : aucune demande n'est envoyée, aucune disponibilité n'est vérifiée. Voitures : modèles CC BY 4.0, auteurs dans `CREDITS`, à garder affichés.
