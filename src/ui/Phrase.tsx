import { useEffect, useRef, type ReactNode } from 'react';
import { bijou } from '../scene/autos';
import { Scene } from './pieces';

const O = { moto: bijou('moto'), auto: bijou('auto'), flamme: bijou('flamme'), poteau: bijou('poteau'), camera: bijou('camera') };
const mots = (t: string) => t.split(' ').map((m, i) => <span className="w" key={i}>{m} </span>);
/** Un morceau de la phrase qui mène à une rubrique, avec son objet posé dans la ligne. */
const Lien = ({ h, o, label, children }: { h: string; o: keyof typeof O; label: string; children: string }) => <a href={`#${h}`} className={`ph-l ph-${o}`} aria-label={`${children}, voir ${label}`}>{mots(children)}<span className="w ph-o"><Scene fab={O[o]} className="ph-s" parent /></span> </a>;

/** La phrase d'ouverture : on la lit au rythme du défilement, un faisceau de phare passe de mot en mot, et les cinq services y sont, en vrai. */
export function Phrase() {
  const el = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const w = [...el.current!.querySelectorAll<HTMLElement>('.w')]; let der = -1, id = 0;
    const lit = () => { id = 0; const b = el.current!.getBoundingClientRect(), k = Math.max(0, Math.min(1.12, (innerHeight * 0.80 - b.top) / (b.height + innerHeight * 0.24))) * w.length; if (Math.abs(k - der) < 0.02) return; der = k; w.forEach((x, i) => { const a = Math.max(0, Math.min(1, k - i * 0.96)); x.style.setProperty('--lu', a.toFixed(3)); x.style.setProperty('--ph', Math.max(0, 1 - Math.abs(k - i * 0.96 - 0.6) / 1.6).toFixed(3)); }); };
    const suit = () => { id ||= requestAnimationFrame(lit); }; lit(); addEventListener('scroll', suit, { passive: true }); addEventListener('resize', suit); return () => { cancelAnimationFrame(id); removeEventListener('scroll', suit); removeEventListener('resize', suit); };
  }, []);
  const L = ({ children }: { children: ReactNode }) => <span className="ph-ligne">{children}</span>;
  return <section className="phrase" aria-label="Ce que fait Zeffelys" data-txt><div className="ph-p" ref={el}>
    <L>{mots('Certains arrivent. D’autres font sortir tout le quartier aux balcons.')}</L>
    <L><Lien h="cortege" o="moto" label="les cortèges">Dix motos</Lien>{mots('ouvrent la route,')}<Lien h="voitures" o="auto" label="les voitures de luxe">une voiture</Lien>{mots('glisse,')}<Lien h="effets" o="flamme" label="les effets spéciaux">le feu</Lien>{mots('monte,')}<Lien h="securite" o="poteau" label="la sécurité et l’accueil VIP">la garde</Lien>{mots('veille, et')}<Lien h="films" o="camera" label="les films de mariage">la caméra</Lien>{mots('retient tout.')}</L>
  </div></section>;
}

/** Le cri de la fête, écrit comme on l'entend : une vague de graisse court dans les lettres, plus fort sous la main. */
export function Youyou() {
  const n = 'youyouyouyouyouyouyouyou';
  return <div className="youyou" role="img" aria-label="Youyou !"><div aria-hidden onPointerMove={(e) => { const b = e.currentTarget.getBoundingClientRect(); e.currentTarget.style.setProperty('--m', String((e.clientX - b.left) / b.width)); }}>{[...n].map((x, i) => <span key={i} style={{ '--i': i, '--q': i / n.length } as React.CSSProperties}><b>{x}</b></span>)}</div></div>;
}
