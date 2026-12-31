import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { PACKS, un } from './donnees';

interface Etat { pack: string | null; choix: Record<string, number>; date: string; nom: string; tel: string; ville: string; regle(o: Partial<Etat>): void; met(id: string, n: number): void }
const memoire: Record<string, string> = {};
const coffre = { getItem: (k: string) => { try { return localStorage.getItem(k); } catch { return memoire[k] ?? null; } }, setItem: (k: string, v: string) => { try { localStorage.setItem(k, v); } catch { memoire[k] = v; } }, removeItem: (k: string) => { try { localStorage.removeItem(k); } catch { delete memoire[k]; } } };
export const useZeffa = create<Etat>()(persist((set) => ({
  pack: null, choix: {}, date: '', nom: '', tel: '', ville: '',
  regle: (o) => set(o), met: (id, n) => set((e) => { const choix = { ...e.choix }; if (n > 0) choix[id] = n; else delete choix[id]; return { choix }; }),
}), { name: 'zeffelys-1', storage: createJSONStorage(() => coffre) }));

export interface Ligne { id: string; nom: string; n: number; prix: number; exemple?: boolean }
export function lignes(e: Pick<Etat, 'pack' | 'choix'>): Ligne[] {
  const p = PACKS.find((x) => x.id === e.pack), l: Ligne[] = p ? [{ id: `pack-${p.id}`, nom: `Pack ${p.nom}`, n: 1, prix: p.prix, exemple: p.exemple }] : [];
  for (const [id, n] of Object.entries(e.choix)) { const a = un(id); if (a) l.push({ id, nom: a.nom, n, prix: a.prix * n, exemple: a.exemple }); }
  return l;
}
export const total = (l: Ligne[]) => l.reduce((s, x) => s + x.prix, 0);

/** Phase de la lune à 21 h ce jour-là : 0 nouvelle, 0,5 pleine. Lune moyenne, juste à quelques heures près. */
export function phase(iso: string) { const [a, m, j] = iso.split('-').map(Number); const d = (Date.UTC(a, m - 1, j, 20) - Date.UTC(2000, 0, 6, 18, 14)) / 864e5 / 29.530588853; return d - Math.floor(d); }
export const nomPhase = (p: number) => ['Nouvelle lune', 'Premier croissant', 'Premier quartier', 'Lune gibbeuse', 'Pleine lune', 'Lune gibbeuse', 'Dernier quartier', 'Dernier croissant'][Math.round(p * 8) % 8];
export const eclairee = (p: number) => Math.round((1 - Math.cos(p * 2 * Math.PI)) * 50);
