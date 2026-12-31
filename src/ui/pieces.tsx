import { createContext, useContext, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { Fabrique, Moteur } from '../scene/moteur';

export const Toile = createContext<Moteur | null>(null);
const v = (o: Record<string, string | number>) => o as CSSProperties;

/** Un cadre de la page où Three.js dessine. `parent` : les gestes sont lus sur le cadre qui l'entoure. */
export function Scene({ fab, className = '', regle, label, parent, children }: { fab: Fabrique; className?: string; regle?: Record<string, unknown>; label?: string; parent?: boolean; children?: ReactNode }) {
  const el = useRef<HTMLDivElement>(null), mo = useContext(Toile), h = useRef<ReturnType<Moteur['ajoute']> | null>(null), cle = JSON.stringify(regle ?? {});
  useEffect(() => { if (!mo || !el.current) return; h.current = mo.ajoute(el.current, fab, parent ? el.current.parentElement! : undefined); h.current.regle(JSON.parse(cle)); return () => { h.current?.enleve(); h.current = null; }; }, [mo]); // la scène ne se refait pas quand ses réglages changent
  useEffect(() => { h.current?.regle(JSON.parse(cle)); }, [cle]);
  return <div ref={el} className={`scene ${className}`} role={label ? 'img' : undefined} aria-label={label} aria-hidden={label ? undefined : true}>{children}</div>;
}

export type Jeu = 'phares' | 'battant' | 'moities' | 'moteur' | 'portiere' | 'feu' | 'danse' | 'point' | 'surgit' | 'lune';
/**
 * Un titre dont les lettres jouent ce que dit la phrase : la porte s'ouvre lettre par lettre, le moteur les fait vibrer, le feu les ronge, la danse les emporte.
 * Chacun a trois états : il arrive, il vit, il répond au curseur (--p : proximité, --s : côté du curseur). Deuxième ligne en italique d'or, comme dans les publications de la marque.
 */
export function Titre({ l1, l2, jeu, as: B = 'h2', className = '' }: { l1: string; l2?: string; jeu: Jeu; as?: 'h1' | 'h2' | 'h3'; className?: string }) {
  const el = useRef<HTMLHeadingElement>(null), pos = useRef<{ e: HTMLElement; x: number; y: number }[]>([]), n = l1.length + (l2?.length ?? 0);
  const mesure = () => { pos.current = [...el.current!.querySelectorAll<HTMLElement>('.l')].map((e) => { const r = e.getBoundingClientRect(); return { e, x: r.left + r.width / 2, y: r.top + r.height / 2 }; }); };
  let i = 0; const ligne = (t: string, c: string) => <span className={c} aria-hidden>{t.split(' ').map((m, k) => <span className="m" key={k}>{[...m].map((x, j) => { const q = i++; return <span className="l" key={j} data-l={x} style={v({ '--i': q, '--c': Math.abs(q - n / 2).toFixed(1), '--h': ((q * 7919) % 97) / 97, '--k': ((q * 104729) % 89) / 89 })}>{x}</span>; })}</span>)}</span>;
  return <B ref={el} data-a data-txt className={`titre t-${jeu} ${className}`} aria-label={l2 ? `${l1} ${l2}` : l1} onPointerEnter={mesure}
    onPointerMove={(e) => { if (!pos.current.length) mesure(); for (const p of pos.current) { const d = Math.hypot(p.x - e.clientX, (p.y - e.clientY) * 0.8); p.e.style.setProperty('--p', Math.max(0, 1 - d / 170).toFixed(3)); p.e.style.setProperty('--s', Math.max(-1, Math.min(1, (e.clientX - p.x) / 220)).toFixed(3)); } }}
    onPointerLeave={() => { for (const p of pos.current) { p.e.style.removeProperty('--p'); p.e.style.removeProperty('--s'); } pos.current = []; }}>{ligne(l1, 'l1')}{l2 && ligne(l2, 'l2')}</B>;
}

const suit = (e: React.PointerEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--x', `${e.clientX - r.left}px`); e.currentTarget.style.setProperty('--y', `${e.clientY - r.top}px`); };
/** `or` se remplit comme un métal coulé ; `meche` brûle son contour comme une mèche ; `plein` marque ce qui est déjà choisi. */
export function Bouton({ genre = 'meche', gerbe = '#f0c060', fait, href, children, ...p }: { genre?: 'or' | 'meche'; gerbe?: string; fait?: boolean; href?: string; children: ReactNode; onClick?: () => void; type?: 'submit' | 'button'; 'aria-label'?: string; 'aria-pressed'?: boolean }) {
  const mo = useContext(Toile), c = { className: `bt ${genre} ${fait ? 'fait' : ''}`, 'data-a': true, onPointerMove: suit };
  const clic = (e: React.MouseEvent<HTMLElement>) => { const r = e.currentTarget.getBoundingClientRect(); mo?.gerbe(r.left + r.width / 2, r.top + r.height / 2, gerbe, 110); p.onClick?.(); };
  return href ? <a {...c} href={href} onClick={clic}><span>{children}</span></a> : <button type="button" {...p} {...c} onClick={clic}><span>{children}</span></button>;
}

/** Le prix roule comme un compteur ; l'étoile signale un prix d'exemple. */
export function Prix({ n, exemple, grand, unite }: { n: number; exemple?: boolean; grand?: boolean; unite?: string }) {
  const t = n.toLocaleString('fr-FR').replace(/\s/g, ' ');
  return <span data-a className={`prix ${grand ? 'grand' : ''}`} role="text" aria-label={`${t} dirhams${unite ? ` par ${unite}` : ''}${exemple ? ', prix d’exemple' : ''}`}><span aria-hidden>{[...t].map((c, i) => c === ' ' ? <i className="es" key={t.length - i} /> : <span className="ch" key={t.length - i} style={v({ '--n': c, '--i': i })}><b>{'0123456789'.split('').map((x) => <i key={x}>{x}</i>)}</b></span>)}<em> DH{exemple && <sup>*</sup>}</em>{unite && <small>par {unite}</small>}</span></span>;
}

export function Compteur({ n, max, quoi, met, min = 0 }: { n: number; max: number; quoi: string; met: (n: number) => void; min?: number }) {
  return <div className="compteur" data-a role="group" aria-label={`Nombre : ${quoi}`}><button type="button" onClick={() => met(Math.max(min, n - 1))} disabled={n <= min} aria-label={`Moins : ${quoi}`}><svg fill="none" stroke="#f0c060" strokeWidth={2} viewBox="0 0 24 24"><path d="M5 12h14" /></svg></button><output key={n}>{n}</output><button type="button" onClick={() => met(Math.min(max, n + 1))} disabled={n >= max} aria-label={`Plus : ${quoi}`}><svg fill="none" stroke="#f0c060" strokeWidth={2} viewBox="0 0 24 24"><path d="M5 12h14M12 5v14" /></svg></button></div>;
}

export const Logo = ({ entier, c = '#f0c060' }: { entier?: boolean; c?: string }) => <svg className="logo" fill={c} stroke="none" viewBox={entier ? '0 0 200 196' : '40 0 120 142'} aria-hidden><g className="lo-c"><path d="M70 40 63 14Q75 24 83 24 92 17 100 3 108 17 117 24 125 24 137 14L130 40Z" /></g><path className="lo-z" d="M64 50H142V54L85 131Q112 139 128 124L139 108 143 109 139 138H57V134L114 55H94Q76 56 69 73L65 72Z" />{entier && <text x="100" y="186" textAnchor="middle" textLength="186">ZEFFELYS</text>}</svg>;

const TRACES: Record<string, ReactNode> = {
  moto: <><g className="ic-r"><circle cx="13" cy="34" r="9" /><path d="M13 25v18M4 34h18" /></g><g className="ic-r"><circle cx="43" cy="34" r="9" /><path d="M43 25v18M34 34h18" /></g><path d="M13 34 22 20h14l7 14M22 20l-4-6h-5M36 20l5-7M24 34h11l3-10" /></>,
  auto: <g className="ic-a"><path d="M4 34v-8q0-3 4-4l7-2 7-9q1-2 4-2h12q3 0 5 2l6 9q4 1 4 5v9h-5M15 34h20M4 34h2" /><circle cx="11" cy="35" r="4.500" /><circle cx="42" cy="35" r="4.500" /></g>,
  flamme: <g className="ic-f"><path d="M28 5q13 13 13 25 0 14-13 14T15 30q0-7 6-12 1 6 4 7 5-8 3-20Z" /><path className="ic-f2" d="M28 28q6 5 6 10 0 6-6 6t-6-6q0-5 6-10Z" /></g>,
  garde: <g className="ic-g"><path d="M28 5 46 11v13q0 14-18 21Q10 38 10 24V11Z" /><path className="ic-g2" d="m20 24 6 6 11-12" /></g>,
  film: <g className="ic-v"><path d="M6 19h32v23H6ZM38 27l12-6v19l-12-6" /><path className="ic-v2" d="M6 19 4 11l31-7 2 8Z" /></g>,
};
export const Icone = ({ i }: { i: string }) => <svg fill="none" stroke="#f0c060" strokeWidth={2} className="ic" viewBox="0 0 56 50" aria-hidden>{TRACES[i]}</svg>;

/** Montre chaque élément marqué `data-a` quand il entre à l'écran, y compris ceux qui arrivent plus tard. */
export function useEntrees() {
  useEffect(() => {
    const montre = (e: Element) => { (e as HTMLElement).dataset.vu = '1'; };
    const io = typeof IntersectionObserver === 'undefined' ? null : new IntersectionObserver((l) => { for (const x of l) if (x.isIntersecting) { montre(x.target); io!.unobserve(x.target); } }, { threshold: 0.12, rootMargin: '0px 0px -5% 0px' });
    const cherche = () => document.querySelectorAll('[data-a]:not([data-vu])').forEach((e) => (io ? io.observe(e) : montre(e)));
    cherche(); const mu = new MutationObserver(cherche); mu.observe(document.body, { childList: true, subtree: true });
    return () => { io?.disconnect(); mu.disconnect(); };
  }, []);
}
