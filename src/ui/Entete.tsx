import { useCallback, useEffect, useRef, useState } from 'react';
import { INSTAGRAM } from '../donnees';
import { lignes, useZeffa } from '../magasin';
import { Bab } from './bab';

const LIENS = [['packs', 'Packs'], ['cortege', 'Cortèges'], ['voitures', 'Voitures'], ['effets', 'Effets'], ['securite', 'Sécurité'], ['films', 'Films']] as const;
export const Couronne = () => <svg className="couronne" viewBox="0 0 40 22" aria-hidden><path d="M5.5 18.5 3 6.5l8.5 6L20 2.5l8.5 10 8.5-6-2.5 12z" /><path d="M5.5 21h29" /></svg>;

/**
 * La barre du haut. Ouverte en haut de page, elle se referme en porte marocaine dès qu'on descend (bab.ts).
 * Un trait de lumière glisse sous le mot visé, et le mot s'y reflète comme sur le sol du hero ; le filet d'or s'éclaire près du curseur.
 */
export function Entete() {
  const e = useZeffa(), n = lignes(e).length, tete = useRef<HTMLElement>(null), bab = useRef<Bab | null>(null), nav = useRef<HTMLElement>(null), bouton = useRef<HTMLButtonElement>(null), [ouvert, setOuvert] = useState(false), [pose, setPose] = useState(false), [ici, setIci] = useState(-1), [vise, setVise] = useState(-1), [trait, setTrait] = useState({ x: 0, l: 0 });
  const cible = vise >= 0 ? vise : ici;
  const mesure = useCallback(() => { const a = nav.current?.querySelectorAll('a')[cible]; if (a) setTrait({ x: a.offsetLeft, l: a.offsetWidth }); }, [cible]);
  useEffect(mesure, [mesure]);
  useEffect(() => { const o = new ResizeObserver(mesure); o.observe(nav.current!); return () => o.disconnect(); }, [mesure]);
  useEffect(() => { const b = new Bab(tete.current!); bab.current = b; return () => b.ferme(); }, []);
  useEffect(() => bab.current?.vers(pose && !ouvert), [pose, ouvert]);
  useEffect(() => { // rubrique en cours : la dernière dont le haut a passé le premier tiers de l'écran
    let prevu = 0; const lit = () => { prevu = 0; setPose((p) => scrollY > (p ? 40 : 90)); let k = -1; LIENS.forEach(([h], i) => { const b = document.getElementById(h)?.getBoundingClientRect(); if (b && b.top < innerHeight * 0.34 && b.bottom > innerHeight * 0.2) k = i; }); setIci(k); }, va = () => { if (!prevu) prevu = requestAnimationFrame(lit); };
    lit(); addEventListener('scroll', va, { passive: true }); addEventListener('resize', va); return () => { cancelAnimationFrame(prevu); removeEventListener('scroll', va); removeEventListener('resize', va); };
  }, []);
  useEffect(() => { // menu du téléphone : page figée derrière, Échap et passage au grand écran le ferment
    const page = document.querySelectorAll<HTMLElement>('main, .pied'); document.documentElement.toggleAttribute('data-menu', ouvert); page.forEach((x) => { x.inert = ouvert; }); if (!ouvert) return;
    const ferme = () => setOuvert(false), touche = (x: KeyboardEvent) => { if (x.key === 'Escape') { ferme(); bouton.current?.focus(); } }, large = matchMedia('(min-width: 1100px)');
    addEventListener('keydown', touche); large.addEventListener('change', ferme); return () => { removeEventListener('keydown', touche); large.removeEventListener('change', ferme); };
  }, [ouvert]);
  const date = n ? `Ma date, ${n} choix` : 'Vérifier ma date';
  return <header className="ent" ref={tete} data-ouvert={ouvert || undefined} data-pose={(pose && !ouvert) || undefined}>
    <svg className="bab" aria-hidden>
      <defs><linearGradient id="bab-laque" x2="0" y2="1"><stop stopColor="#101d4c" /><stop offset=".55" stopColor="#081030" /><stop offset="1" stopColor="#050920" /></linearGradient>
        <radialGradient id="bab-or" gradientUnits="userSpaceOnUse" r="420"><stop stopColor="#fff4d8" /><stop offset=".22" stopColor="#e6bd70" /><stop offset="1" stopColor="#d9ab5b" stopOpacity=".34" /></radialGradient>
        <radialGradient id="bab-feu" gradientUnits="userSpaceOnUse" r="74"><stop stopColor="#e09a45" stopOpacity=".5" /><stop offset=".5" stopColor="#c67a35" stopOpacity=".16" /><stop offset="1" stopColor="#c67a35" stopOpacity="0" /></radialGradient></defs>
      <path data-c="" className="bab-l" fill="url(#bab-laque)" stroke="url(#bab-or)" /><path data-b="" fill="url(#bab-feu)" /><path data-j="" stroke="url(#bab-or)" /><path data-c="" className="bab-e" pathLength={1} />
    </svg>
    <a className="ent-m" href="#haut" aria-label="Zeffelys, haut de page" onClick={() => setOuvert(false)}><span className="ent-z" aria-hidden><Couronne /><b>Z</b></span><em aria-hidden>Zeffelys</em></a>
    <a className="ent-c" href="#haut" aria-hidden tabIndex={-1}><Couronne /><b>Z</b></a>
    <nav className="ent-n" ref={nav} aria-label="Rubriques" data-actif={cible >= 0 || undefined} onPointerLeave={() => setVise(-1)}>
      {LIENS.map(([h, t], i) => <a key={h} href={`#${h}`} data-t={t} data-vise={cible === i || undefined} aria-current={ici === i ? 'true' : undefined} onPointerEnter={(x) => x.pointerType === 'mouse' && setVise(i)} onFocus={(x) => x.currentTarget.matches(':focus-visible') && setVise(i)} onBlur={() => setVise(-1)}><span>{t}</span></a>)}
      <i className="ent-l" style={{ transform: `translateX(${trait.x}px)`, width: trait.l, '--s': cible < 3 ? -1 : 1 } as React.CSSProperties} aria-hidden />
    </nav>
    <a className="btn ent-d" href="#date">{date}</a>
    <a className="ent-q" href="#date" tabIndex={pose && !ouvert ? undefined : -1}>{n ? `Ma date (${n})` : 'Ma date'}</a>
    <button type="button" className="ent-b" ref={bouton} aria-expanded={ouvert} aria-controls="menu" aria-label={ouvert ? 'Fermer le menu' : 'Ouvrir le menu'} onClick={() => setOuvert(!ouvert)}><i /><i /></button>
    <nav id="menu" className="ent-p" aria-label="Menu" inert={!ouvert}>
      <ul>{LIENS.map(([h, t], i) => <li key={h} style={{ '--i': i } as React.CSSProperties}><a href={`#${h}`} onClick={() => setOuvert(false)}>{t}</a></li>)}</ul>
      <div><a className="btn plein" href="#date" onClick={() => setOuvert(false)}>{date}</a><a href={INSTAGRAM} target="_blank" rel="noopener">Instagram @zeffelys</a></div>
    </nav>
  </header>;
}
