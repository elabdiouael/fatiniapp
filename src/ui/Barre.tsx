import { useEffect, useRef, useState } from 'react';
import { dh } from '../donnees';
import { lignes, total, useZeffa } from '../magasin';
import { Voile } from './voile';

const LIENS = [
  { h: 'packs', n: 'Packs', o: 'embleme', t: 'Trois portes', d: 'Tout est déjà derrière' },
  { h: 'cortege', n: 'Cortèges', o: 'moto', t: 'Cortèges de prestige', d: 'De une à dix motos' },
  { h: 'voitures', n: 'Voitures', o: 'auto', t: 'Voitures de luxe', d: 'Avec chauffeur' },
  { h: 'effets', n: 'Effets', o: 'bec', t: 'Effets spéciaux', d: 'Feu, étincelles, fumée' },
  { h: 'securite', n: 'Sécurité', o: 'poteau', t: 'Sécurité & accueil VIP', d: 'Costume noir, oreillette' },
  { h: 'films', n: 'Films', o: 'camera', t: 'Films de mariage', d: 'Au sol et au drone' },
];
const Mot = ({ t }: { t: string }) => <span aria-hidden>{[...t].map((x, i) => <span className="nl" key={i}>{x}</span>)}</span>;
const Planche = ({ o }: { o: string }) => { const u = `url(${import.meta.env.BASE_URL}i/s-${o}.webp)`; return <i className={`planche o-${o}`} style={{ '--u': u } as React.CSSProperties} aria-hidden />; };

export function Barre() {
  const e = useZeffa(), l = lignes(e), t = total(l), tete = useRef<HTMLElement>(null), toile = useRef<HTMLCanvasElement>(null), med = useRef<HTMLAnchorElement>(null), voile = useRef<Voile | null>(null), [ouvert, setOuvert] = useState(false), bouton = useRef<HTMLButtonElement>(null);
  useEffect(() => { const v = new Voile(toile.current!, tete.current!, med.current!, [...tete.current!.querySelectorAll<HTMLElement>('.b-nav a')]); voile.current = v; return () => v.ferme(); }, []);
  useEffect(() => {
    voile.current?.rideau(ouvert); document.documentElement.toggleAttribute('data-menu', ouvert); if (!ouvert) return;
    const k = (x: KeyboardEvent) => { if (x.key === 'Escape') { setOuvert(false); bouton.current?.focus(); } }, large = matchMedia('(min-width: 1080px)'), ferme = () => setOuvert(false); addEventListener('keydown', k); large.addEventListener('change', ferme); return () => { removeEventListener('keydown', k); large.removeEventListener('change', ferme); };
  }, [ouvert]);
  const lien = (q: (typeof LIENS)[number], i: number) => <a key={q.h} href={`#${q.h}`} aria-label={q.t} onPointerEnter={(x) => x.pointerType === 'mouse' && voile.current?.vers(i)} onPointerLeave={() => voile.current?.vers(-1)} onFocus={(x) => x.currentTarget.matches(':focus-visible') && voile.current?.vers(i)} onBlur={() => voile.current?.vers(-1)}><Mot t={q.n} /><span className="niche" aria-hidden><Planche o={q.o} /><b>{q.t}</b><small>{q.d}</small></span></a>;
  return <header className="barre" ref={tete}>
    <canvas ref={toile} className="b-voile" aria-hidden />
    <button type="button" ref={bouton} className="b-menu" aria-expanded={ouvert} aria-controls="menu" onClick={() => setOuvert(!ouvert)}><svg viewBox="0 0 24 24" aria-hidden><path d="M3 7h18" /><path d="M3 12h18" /><path d="M3 17h18" /></svg><span>{ouvert ? 'Fermer' : 'Menu'}</span></button>
    <nav className="b-nav" aria-label="Rubriques">{LIENS.slice(0, 3).map(lien)}<span className="b-trou" />{LIENS.slice(3).map((q, i) => lien(q, i + 3))}</nav>
    <a href="#haut" ref={med} className="medaille" aria-label="Zeffelys, haut de page" onClick={() => setOuvert(false)}><i style={{ '--u': `url(${import.meta.env.BASE_URL}i/s-embleme.webp)` } as React.CSSProperties} aria-hidden /><b>Zeffelys</b></a>
    <a href="#date" className="panier" data-plein={l.length > 0 || undefined} aria-label={l.length ? `Ma zeffa, ${l.length} choix, ${dh(t)}` : 'Ma zeffa, choisir une date'} onClick={() => setOuvert(false)}><i key={l.length}>{l.length}</i><span>{l.length ? dh(t) : 'Ma zeffa'}</span></a>
    <nav id="menu" className="b-plein" aria-label="Menu" inert={!ouvert}>{LIENS.map((q, i) => <a key={q.h} href={`#${q.h}`} style={{ '--i': i } as React.CSSProperties} onClick={() => setOuvert(false)}><span>{q.n}</span><Planche o={q.o} /></a>)}<a href="#date" style={{ '--i': 6 } as React.CSSProperties} onClick={() => setOuvert(false)}><span>Ma date</span></a></nav>
  </header>;
}
