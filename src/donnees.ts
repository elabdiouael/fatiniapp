/**
 * Tout ce qui se change sans toucher au reste du site : packs, pièces à la carte, prix, textes.
 * Vrai et confirmé par l'affiche ou la page Instagram : le Pack Signature, son prix et ses quatre éléments, les cinq familles de services, Oujda et l'Oriental.
 * Tout ce qui porte `exemple: true` est inventé pour la maquette : à corriger, puis passer à false pour enlever l'étoile.
 */
export interface Pack { id: 'nour' | 'signature' | 'sultan'; nom: string; prix: number; contient: string[]; exemple?: boolean }
export const PACKS: Pack[] = [
  { id: 'nour', nom: 'Nour', prix: 6000, contient: ['Cortège de 5 motos', 'Étincelles froides à l’entrée', 'Tapis et cordon VIP'], exemple: true },
  { id: 'signature', nom: 'Signature', prix: 10000, contient: ['Cortège de 10 motos', 'Feu d’artifice', 'Show de flammes', 'Film complet du mariage avec drone'] },
  { id: 'sultan', nom: 'Sultan', prix: 24000, contient: ['Cortège de 10 motos', 'Une voiture de luxe', 'Feu d’artifice et show de flammes', 'Quatre agents de sécurité', 'Film complet avec drone'], exemple: true },
];

export type Famille = 'motos' | 'voitures' | 'effets' | 'securite' | 'film' | 'surprises';
export interface Article { id: string; famille: Famille; nom: string; prix: number; unite?: string; max?: number; detail: string; auto?: string; exemple?: boolean }
export const ARTICLES: Article[] = [
  { id: 'moto', famille: 'motos', nom: 'Moto d’escorte', prix: 600, unite: 'moto', max: 10, detail: 'Pilote en costume et casque noirs, phares allumés du départ à l’arrivée.', exemple: true },
  { id: 'maybach', famille: 'voitures', nom: 'Mercedes-Maybach', prix: 4500, detail: 'Avec chauffeur, nœud et fleurs sur le capot.', auto: 'maybach', exemple: true },
  { id: 'phantom', famille: 'voitures', nom: 'Rolls-Royce Phantom', prix: 9000, detail: 'Avec chauffeur, pour la sortie de la mariée.', auto: 'phantom', exemple: true },
  { id: 'range', famille: 'voitures', nom: 'Range Rover Sport', prix: 2800, detail: 'Pour la famille ou les témoins.', auto: 'range', exemple: true },
  { id: 'sl300', famille: 'voitures', nom: 'Mercedes 300 SL', prix: 5500, detail: 'La classique, pour les photos du couple.', auto: 'sl300', exemple: true },
  { id: 'feu', famille: 'effets', nom: 'Feu d’artifice', prix: 3500, detail: 'Le ciel s’ouvre au moment que vous choisissez.', exemple: true },
  { id: 'flammes', famille: 'effets', nom: 'Show de flammes', prix: 2500, detail: 'Des jets de feu réglés sur votre musique d’entrée.', exemple: true },
  { id: 'etincelles', famille: 'effets', nom: 'Étincelles froides', prix: 1500, detail: 'Des fontaines de lumière de chaque côté de l’allée.', exemple: true },
  { id: 'fumigenes', famille: 'effets', nom: 'Fumigènes de couleur', prix: 120, unite: 'pièce', max: 40, detail: 'Tenus par les pilotes du cortège.', exemple: true },
  { id: 'agent', famille: 'securite', nom: 'Agent de sécurité', prix: 700, unite: 'agent', max: 12, detail: 'Costume noir et oreillette, à l’entrée et autour des mariés.', exemple: true },
  { id: 'cordon', famille: 'securite', nom: 'Accueil VIP', prix: 1200, detail: 'Tapis, cordon et hôte qui place vos invités.', exemple: true },
  { id: 'film', famille: 'film', nom: 'Film complet', prix: 3500, detail: 'Des préparatifs au départ, monté et remis aux mariés.', exemple: true },
  { id: 'drone', famille: 'film', nom: 'Images au drone', prix: 1500, detail: 'Le cortège et la salle vus d’en haut.', exemple: true },
  { id: 'confettis', famille: 'surprises', nom: 'Canon à confettis', prix: 800, detail: 'Il part sur la première danse.', exemple: true },
  { id: 'robot', famille: 'surprises', nom: 'Robot LED', prix: 1800, detail: 'Il danse avec vos invités.', exemple: true },
  { id: 'bulles', famille: 'surprises', nom: 'Bulles géantes', prix: 600, detail: 'Pour l’entrée des enfants et les photos.', exemple: true },
];
export const de = (f: Famille) => ARTICLES.filter((a) => a.famille === f);
export const un = (id: string) => ARTICLES.find((a) => a.id === id)!;

/** Couleurs de fumigène proposées : ce choix change la fumée à l'écran. */
export const FUMEES = [{ nom: 'Rose', c: '#ff5f84' }, { nom: 'Turquoise', c: '#4fe0cc' }, { nom: 'Lilas', c: '#ac8dff' }, { nom: 'Ambre', c: '#ffa24d' }];
export const SERVICES: { id: string; nom: string; icone: 'moto' | 'auto' | 'flamme' | 'garde' | 'film' }[] = [
  { id: 'cortege', nom: 'Cortèges de prestige', icone: 'moto' }, { id: 'voitures', nom: 'Voitures de luxe', icone: 'auto' }, { id: 'effets', nom: 'Effets spéciaux', icone: 'flamme' }, { id: 'securite', nom: 'Sécurité & accueil VIP', icone: 'garde' }, { id: 'films', nom: 'Films de mariage', icone: 'film' },
];
export const INSTAGRAM = 'https://www.instagram.com/zeffelys';
/** Auteurs des modèles de voitures (licence CC BY 4.0) : à garder affichés tant que ces voitures servent. */
export const CREDITS = [
  { titre: 'Mercedes-Benz Maybach 2022', auteur: 'Mpgs Studios', source: 'https://sketchfab.com/3d-models/mercedes-benz-maybach-2022-979f37a878f04b2a8d888b62ea6027e9' },
  { titre: '2022 Rolls-Royce Phantom Extended Series II', auteur: 'ig.ghazigfx', source: 'https://sketchfab.com/3d-models/2022-rolls-royce-phantom-extended-series-ii-1923bdcbc32f442e97dd49201aa2c928' },
  { titre: 'Land Rover Range Rover Sport 2023', auteur: 'Unn Interativa', source: 'https://sketchfab.com/3d-models/land-rover-range-rover-sport-2023-640826210d2a4be9ae6e638fec1e84fa' },
  { titre: 'Mercedes-Benz 300 SL Gullwing', auteur: 'Lexyc16', source: 'https://sketchfab.com/3d-models/mercedes-benz-300-sl-gullwing-505241c829c540a4921533000736904e' },
];
export const dh = (n: number) => `${n.toLocaleString('fr-FR').replace(/\s/g, '\u202f')} DH`;
