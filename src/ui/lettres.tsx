import { Fragment, useEffect, useId, useRef, type CSSProperties } from 'react';

/** Un texte coupé en lettres, pour les faire entrer une à une et les laisser réagir au curseur. Les mots ne se coupent pas. */
export function Lettres({ t, d = 0 }: { t: string; d?: number }) { let n = d; return <>{t.split(' ').map((m, i) => <Fragment key={i}>{i > 0 && ' '}<span className="mot">{[...m].map((c, j) => <span key={j} className="l" style={{ '--i': n++ } as CSSProperties}>{c}</span>)}</span></Fragment>)}</>; }
export type Entree = 'portes' | 'route' | 'portiere' | 'feu' | 'garde' | 'photo' | 'leve';
/** Chaque titre entre à la façon de sa rubrique, puis un éclat d'or passe sur la seconde ligne, et les lettres s'épaississent sous le curseur. */
export const Titre = ({ l1, l2, mode = 'leve' }: { l1: string; l2: string; mode?: Entree }) => <h2 className="titre" data-a data-prox data-mode={mode} aria-label={`${l1} ${l2}`}><span className="li" aria-hidden><Lettres t={l1} /></span> <span className="li or" aria-hidden><Lettres t={l2} d={l1.length} /></span></h2>;

/** Les lettres proches du curseur prennent du poids et se lèvent, comme des herbes sous le vent. */
export function useProximite() {
  useEffect(() => {
    if (!matchMedia('(hover: hover)').matches) return; let x = -999, y = -999, b = 0; const vus = new Set<HTMLElement>(), k = new WeakMap<HTMLElement, number>();
    const io = new IntersectionObserver((l) => { for (const e of l) if (e.isIntersecting) vus.add(e.target as HTMLElement); else vus.delete(e.target as HTMLElement); }), cherche = () => document.querySelectorAll<HTMLElement>('[data-prox]').forEach((e) => io.observe(e));
    const image = () => { b = 0; let bouge = false; const l: [HTMLElement, number][] = []; if (document.documentElement.hasAttribute('data-pause')) return;
      for (const t of vus) { const r = t.getBoundingClientRect(), s = parseFloat(getComputedStyle(t).fontSize) * 1.25, loin = x < r.left - s * 2 || x > r.right + s * 2 || y < r.top - s * 2 || y > r.bottom + s * 2; if (loin && !t.dataset.vif) continue; let reste = false; for (const e of t.querySelectorAll<HTMLElement>('.l')) { const a = k.get(e) ?? 0; let c = 0; if (!loin) { const q = e.getBoundingClientRect(), dx = q.left + q.width / 2 - x, dy = q.top + q.height / 2 - y; c = Math.exp(-(dx * dx + dy * dy) / (s * s)); } const n = a + (c - a) * 0.16; if (Math.abs(n - a) > 0.002) { k.set(e, n); l.push([e, n]); bouge = true; } if (n > 0.01) reste = true; } if (reste) t.dataset.vif = '1'; else delete t.dataset.vif; }
      for (const [e, n] of l) e.style.setProperty('--p', n.toFixed(3)); if (bouge) b = requestAnimationFrame(image); };
    const va = (e: PointerEvent) => { x = e.clientX; y = e.clientY; if (!b) b = requestAnimationFrame(image); }; cherche(); const mu = new MutationObserver(cherche); mu.observe(document.getElementById('racine')!, { childList: true, subtree: true }); addEventListener('pointermove', va, { passive: true }); return () => { io.disconnect(); mu.disconnect(); cancelAnimationFrame(b); removeEventListener('pointermove', va); };
  }, []);
}

/** Le bord vivant d'une plaque : sous le curseur, le filet d'or se soulève en arc et suit la main. `tient` : l'arc reste levé quand la plaque est choisie. */
export function Cadre({ tient }: { tient?: boolean }) {
  const s = useRef<SVGSVGElement>(null), id = useId().replace(/\W/g, ''), etat = useRef({ tient: false, va: () => {} });
  useEffect(() => {
    const g = s.current!, p = g.parentElement!, traits = [...g.querySelectorAll('path')], gr = g.querySelector('radialGradient')!; let k = 0, vk = 0, x = 0, vx = 0, tx = 0, ty = 0, y = 0, dans = false, b = 0, avant = 0, w = 0, h = 0;
    const dessine = () => { if (!w) return; const r = 12, a = Math.min(70, w * 0.2), H = 30 * k, c = Math.min(w - r - a - 3, Math.max(r + a + 3, x)), d = `M${r} 0L${c - a} 0C${c - a * 0.98} ${-H * 0.66} ${c - a * 0.4} ${-H * 0.74} ${c} ${-H * 1.14}C${c + a * 0.4} ${-H * 0.74} ${c + a * 0.98} ${-H * 0.66} ${c + a} 0L${w - r} 0A${r} ${r} 0 0 0 ${w} ${r}L${w} ${h - r}A${r} ${r} 0 0 0 ${w - r} ${h}L${r} ${h}A${r} ${r} 0 0 0 0 ${h - r}L0 ${r}A${r} ${r} 0 0 0 ${r} 0Z`; for (const t of traits) t.setAttribute('d', d); gr.setAttribute('cx', x.toFixed(1)); gr.setAttribute('cy', y.toFixed(1)); g.style.setProperty('--k', Math.max(0, Math.min(1, k)).toFixed(3)); };
    const pas = (ms: number) => { const dt = Math.min(0.03, Math.max(0.004, (ms - avant) / 1000)); avant = ms; const ck = dans ? 1 : etat.current.tient ? 0.72 : 0, cx = dans ? tx : etat.current.tient ? w / 2 : x; vk += ((ck - k) * 210 - vk * 17) * dt; k += vk * dt; vx += ((cx - x) * 150 - vx * 19) * dt; x += vx * dt; y += ((dans ? ty : 0) - y) * 0.2; dessine(); b = Math.abs(ck - k) + Math.abs(vk) * 0.1 + Math.abs(cx - x) * 0.02 + Math.abs(vx) * 0.004 > 0.01 ? requestAnimationFrame(pas) : 0; }, va = () => { if (!b) { avant = performance.now(); b = requestAnimationFrame(pas); } }; etat.current.va = va;
    const lit = (e: PointerEvent) => { if (e.pointerType !== 'mouse') return; const r = p.getBoundingClientRect(); tx = e.clientX - r.left; ty = e.clientY - r.top; if (!dans) { dans = true; if (k < 0.05) x = tx; } va(); }, sort = () => { dans = false; va(); }, ro = new ResizeObserver(() => { w = p.clientWidth; h = p.clientHeight; if (!x) x = w / 2; if (b) return; dessine(); if (etat.current.tient) va(); });
    ro.observe(p); p.addEventListener('pointermove', lit); p.addEventListener('pointerleave', sort); return () => { ro.disconnect(); cancelAnimationFrame(b); p.removeEventListener('pointermove', lit); p.removeEventListener('pointerleave', sort); };
  }, []);
  useEffect(() => { etat.current.tient = !!tient; etat.current.va(); }, [tient]);
  return <svg className="cadre" ref={s} aria-hidden><defs><radialGradient id={id} gradientUnits="userSpaceOnUse" r="260"><stop stopColor="#fff4d8" /><stop offset=".35" stopColor="#f1dcae" stopOpacity=".7" /><stop offset="1" stopColor="#d9ab5b" stopOpacity="0" /></radialGradient></defs><path className="c-l" /><path className="c-e" stroke={`url(#${id})`} /></svg>;
}
