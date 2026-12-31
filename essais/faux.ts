// Remplace le moteur pour les essais : il note chaque scène au lieu de dessiner à l'écran.
export type Fabrique = (m: any) => any;
export class Moteur { r = (globalThis as any).__r; tactile = (globalThis as any).__tact; pause = false; constructor() {} ajoute(el: HTMLElement, fab: Fabrique) { const l = (globalThis as any).__scenes, p = { el, fab, regles: {} }; el.setAttribute('data-sc', String(l.length)); l.push(p); return { regle: (o: object) => { Object.assign(p.regles, o); }, enleve() {} }; } gerbe() {} ferme() {} }
