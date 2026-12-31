import { useEffect, useRef } from 'react';
import { Arrivee } from '../scene/arrivee';
import { Lettres } from './lettres';

/** Le hero a sa propre toile, posée dans un cadre collé à l'écran : rien ne saute quand la page défile. */
export function Hero() {
  const cadre = useRef<HTMLElement>(null), toile = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    let a: Arrivee | null = null; const fixe = () => { cadre.current!.dataset.fixe = '1'; };
    try { a = new Arrivee(toile.current!, cadre.current!); } catch (e) { console.warn('Hero en image fixe', e); fixe(); }
    const perdu = (e: Event) => { e.preventDefault(); fixe(); }, t = toile.current!; t.addEventListener('webglcontextlost', perdu);
    return () => { t.removeEventListener('webglcontextlost', perdu); a?.ferme(); };
  }, []);
  return <section className="arr" id="haut" ref={cadre}>
    <div className="arr-vue">
      <canvas ref={toile} role="img" aria-label="Rolls-Royce noire sur un plateau tournant, au milieu d’une enfilade d’arcs marocains éclairés, reflétée dans un sol poli" />
      <div className="arr-t"><h1 data-prox aria-label="L’art des entrées d’exception"><span aria-hidden><b><Lettres t="L’art des entrées" /></b></span> <span aria-hidden><i><Lettres t="d’exception" d={17} /></i></span></h1>
        <div className="arr-c"><p>Cortèges et événements VIP pour votre mariage, à Oujda et dans l’Oriental.</p><div><a className="btn plein" href="#date">Vérifier ma date</a><a className="btn" href="#packs">Voir les packs</a></div></div></div>
      <p className="arr-s">Cortège, voiture, feu, sécurité, film&nbsp;: une seule équipe vous ouvre la nuit.</p>
    </div>
  </section>;
}
