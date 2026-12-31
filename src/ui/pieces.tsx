import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import { dh, type Article } from '../donnees';
import { useZeffa } from '../magasin';
import type { Atelier, Fabrique } from '../scene/atelier';

export const Salle3 = createContext<Atelier | null>(null);
/** Un cadre où l'atelier dessine. `parent` : les gestes sont lus sur le bloc qui l'entoure. */
export function Scene({ fab, className = '', regle, label, parent, children }: { fab: Fabrique; className?: string; regle?: Record<string, unknown>; label: string; parent?: boolean; children?: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), toile = useRef<HTMLCanvasElement>(null), a = useContext(Salle3), h = useRef<ReturnType<Atelier['ajoute']> | null>(null), cle = JSON.stringify(regle ?? {});
  useEffect(() => { if (!a) return; const p = a.ajoute(el.current!, toile.current!, fab, parent ? el.current!.parentElement! : el.current!); h.current = p; p.regle(JSON.parse(cle)); return () => { p.enleve(); h.current = null; }; }, [a]); // la scène ne se refait pas quand ses réglages changent
  useEffect(() => { h.current?.regle(JSON.parse(cle)); }, [cle]);
  return <div ref={el} className={`sc ${className}`} role="img" aria-label={label}><canvas ref={toile} aria-hidden />{children}</div>;
}
/** Un titre en deux lignes, la seconde en italique d'or comme dans les publications de la marque. Il se lève une fois, puis ne bouge plus. */
export const Titre = ({ l1, l2 }: { l1: string; l2: string }) => <h2 className="titre" data-a><span><b>{l1}</b></span> <span><i>{l2}</i></span></h2>;
export const Prix = ({ n, exemple, unite }: { n: number; exemple?: boolean; unite?: string }) => <p className="prix"><b key={n}>{dh(n)}</b>{exemple && <sup title="Prix d’exemple">*</sup>}{unite && <small> par {unite}</small>}</p>;
export function Compteur({ n, max, quoi, met }: { n: number; max: number; quoi: string; met: (n: number) => void }) {
  const b = (d: number, t: string) => <button type="button" onClick={() => met(Math.min(max, Math.max(0, n + d)))} disabled={n + d < 0 || n + d > max} aria-label={`${t} : ${quoi}`}><svg viewBox="0 0 24 24" aria-hidden><path d={d > 0 ? 'M5 12h14M12 5v14' : 'M5 12h14'} /></svg></button>;
  return <div className="compteur" role="group" aria-label={`Nombre : ${quoi}`}>{b(-1, 'Moins')}<output key={n}>{n}</output>{b(1, 'Plus')}</div>;
}
export function Prend({ a }: { a: Article }) {
  const n = useZeffa((e) => e.choix[a.id] ?? 0), met = useZeffa((e) => e.met); if (a.max) return <Compteur n={n} max={a.max} quoi={a.unite!} met={(x) => met(a.id, x)} />;
  return <button type="button" className="btn petit" data-pris={n > 0 || undefined} aria-pressed={n > 0} aria-label={`${n ? 'Retirer' : 'Ajouter'} : ${a.nom}`} onClick={() => met(a.id, n ? 0 : 1)}>{n ? 'Ajouté' : 'Ajouter'}</button>;
}
export const Fiche = ({ a, children }: { a: Article; children?: ReactNode }) => <div className="fiche" data-a><h3>{a.nom}</h3><p>{a.detail}</p>{children}<div className="rang"><Prix n={a.prix} exemple={a.exemple} unite={a.unite} /><Prend a={a} /></div></div>;
/** Donne à un bloc la place du curseur, en pourcentage : la feuille de style s'en sert pour la lumière et l'inclinaison. */
export const suit = (e: React.PointerEvent<HTMLElement>) => { const t = e.currentTarget, r = t.getBoundingClientRect(); t.style.setProperty('--x', ((e.clientX - r.left) / r.width).toFixed(3)); t.style.setProperty('--y', ((e.clientY - r.top) / r.height).toFixed(3)); };
export const st = (o: Record<string, string | number>) => o as CSSProperties;

/** Montre chaque élément marqué `data-a` quand il entre à l'écran, y compris ceux qui arrivent plus tard. */
export function useEntrees() {
  useEffect(() => {
    const montre = (e: Element) => { (e as HTMLElement).dataset.vu = '1'; }, io = new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { montre(x.target); io.unobserve(x.target); } }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }), cherche = () => document.querySelectorAll('[data-a]:not([data-vu])').forEach((e) => io.observe(e));
    cherche(); const mu = new MutationObserver(cherche); mu.observe(document.body, { childList: true, subtree: true }); return () => { io.disconnect(); mu.disconnect(); };
  }, []);
}
