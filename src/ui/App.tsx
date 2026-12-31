import { useEffect, useRef, useState } from 'react';
import { CREDITS, de, dh, FUMEES, INSTAGRAM, PACKS, un } from '../donnees';
import { useZeffa } from '../magasin';
import { Atelier } from '../scene/atelier';
import { ronde } from '../scene/ronde';
import { alcove, cortege, plateau } from '../scene/rubriques';
import { spectacle } from '../scene/spectacle';
import { tournage } from '../scene/tournage';
import { Couronne, Entete } from './Entete';
import { fond } from './fond';
import { Hero } from './Hero';
import { Cadre, Lettres, Titre, useProximite } from './lettres';
import { Compteur, Fiche, Prend, Prix, Salle3, Scene, st, suit, useEntrees } from './pieces';
import { Reservation } from './Reservation';

const MOTS = 'Vous n’entrez qu’une fois. Nous préparons la route, la lumière, et ceux qui veillent sur vous.'.split(' ');
/** La phrase s'éclaire mot à mot pendant qu'on descend. */
function Manifeste() {
  const p = useRef<HTMLParagraphElement>(null);
  useEffect(() => { let b = 0; const lit = () => { b = 0; const e = p.current; if (!e) return; const r = e.getBoundingClientRect(); e.style.setProperty('--av', Math.min(1.2, Math.max(0, (innerHeight * 0.86 - r.top) / (innerHeight * 0.5 + r.height * 0.4))).toFixed(3)); }, va = () => { if (!b) b = requestAnimationFrame(lit); }; lit(); addEventListener('scroll', va, { passive: true }); addEventListener('resize', va); return () => { cancelAnimationFrame(b); removeEventListener('scroll', va); removeEventListener('resize', va); }; }, []);
  return <section className="manifeste"><p ref={p} data-prox>{MOTS.map((m, i) => <span key={i} className="l" style={st({ '--q': (i / MOTS.length).toFixed(3) })}>{m} </span>)}</p></section>;
}
const ALCOVES = { nour: alcove('nour'), signature: alcove('signature'), sultan: alcove('sultan') }, VUES = { nour: 'Une moto noire sous un arc, entre deux fontaines d’étincelles', signature: 'Quatre motos noires sous un arc, entre deux flammes', sultan: 'Une Rolls-Royce claire sous un arc, entre deux flammes' };
function Packs() {
  const pack = useZeffa((e) => e.pack), regle = useZeffa((e) => e.regle);
  return <section id="packs" className="packs"><div className="tete"><Titre l1="Trois portes," l2="une seule nuit" mode="portes" /><p data-a>Chaque pack est prêt derrière son arc. Vous choisissez, nous l’amenons devant chez vous.</p></div>
    <div className="alcoves">{PACKS.map((p) => <article key={p.id} className={`alcove ${p.id}`} data-choisi={pack === p.id || undefined}><Scene fab={ALCOVES[p.id]} parent label={VUES[p.id]} />
      <div data-a><h3 data-prox aria-label={`Pack ${p.nom}`}><span aria-hidden>Pack <i><Lettres t={p.nom} /></i></span></h3><Prix n={p.prix} exemple={p.exemple} /><ul>{p.contient.map((c) => <li key={c}>{c}</li>)}</ul>
        <button type="button" className={`btn ${p.id === 'signature' ? 'plein' : ''}`} data-pris={pack === p.id || undefined} aria-pressed={pack === p.id} onClick={() => regle({ pack: pack === p.id ? null : p.id })}>{pack === p.id ? 'Choisi, retirer' : `Choisir ${p.nom}`}</button></div></article>)}</div>
  </section>;
}
const TYPES = [['tout', 'Un mélange'], ['sport', 'Sport'], ['custom', 'Custom'], ['racer', 'Café racer']] as const;
function Cortege() {
  const a = un('moto'), n = useZeffa((e) => e.choix.moto ?? 0), met = useZeffa((e) => e.met), [t, setT] = useState<string>('tout');
  return <section id="cortege" className="large"><Scene fab={cortege} regle={{ nombre: n || 10, type: t }} parent label={`${n || 10} motos, phares allumés, sortent d’une enfilade d’arcs`} /><div className="gauche"><Titre l1="On vous entend" l2="avant de vous voir" mode="route" /></div>
    <div className="plaque reglage" data-a><Cadre /><p>{a.detail}</p><div className="types" role="radiogroup" aria-label="Type de moto">{TYPES.map(([q, nom]) => <button key={q} type="button" role="radio" aria-checked={t === q} onClick={() => setT(q)}>{nom}</button>)}</div><div className="rang"><Prix n={n ? n * a.prix : a.prix} exemple={a.exemple} unite={n ? undefined : 'moto'} /><Compteur n={n} max={a.max!} quoi="moto" met={(x) => met('moto', x)} /></div></div></section>;
}
function Voitures() {
  const l = de('voitures'), [id, setId] = useState(l[0].id), a = un(id), choix = useZeffa((e) => e.choix);
  return <section id="voitures" className="large voitures"><Scene fab={plateau} regle={{ auto: a.auto }} parent label={`${a.nom} sur un plateau tournant`} /><div className="gauche"><Titre l1="La portière s’ouvre," l2="la rue se tait" mode="portiere" /></div>
    <div className="garage" data-a><div role="radiogroup" aria-label="Voiture à regarder">{l.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === id} onClick={() => setId(x.id)}><span>{x.nom}</span><small>{choix[x.id] ? 'ajoutée' : `${dh(x.prix)}${x.exemple ? '*' : ''}`}</small></button>)}</div><p key={id}>{a.detail}</p><Prend a={a} /></div></section>;
}
function Effets() {
  const l = de('effets'), [id, setId] = useState('feu'), [c, setC] = useState(FUMEES[0].c), [ini, setIni] = useState('');
  return <section id="effets" className="large effets"><Scene fab={spectacle} regle={{ effet: id, couleur: c, mot: ini.trim() || 'Mabrouk' }} parent label={`${un(id).nom} dans la salle aux arcs`} /><div className="gauche"><Titre l1="Le feu," l2="au bon moment" mode="feu" /></div>
    <div className="portes">{l.map((a, i) => <article key={a.id} className="plaque porte" data-a data-actif={a.id === id || undefined} style={st({ '--i': i })} onPointerEnter={(e) => e.pointerType === 'mouse' && setId(a.id)} onFocus={() => setId(a.id)}><Cadre tient={a.id === id} />
      <button type="button" className="voir" aria-expanded={a.id === id} onClick={() => setId(a.id)}><h3>{a.nom}</h3></button>
      <div className="porte-c" inert={a.id !== id}><div><p>{a.detail}</p>
        {a.id === 'feu' && <label className="ini"><span>Vos initiales dans le ciel</span><input value={ini} maxLength={7} placeholder="S & A" autoComplete="off" onChange={(e) => setIni(e.target.value)} /></label>}
        {a.id === 'fumigenes' && <div className="teintes" role="radiogroup" aria-label="Couleur de la fumée">{FUMEES.map((f) => <button key={f.nom} type="button" role="radio" aria-checked={c === f.c} aria-label={f.nom} title={f.nom} style={st({ '--t': f.c })} onClick={() => setC(f.c)} />)}</div>}
        <div className="rang"><Prix n={a.prix} exemple={a.exemple} unite={a.unite} /><Prend a={a} /></div></div></div></article>)}</div></section>;
}
function Securite() {
  return <section id="securite" className="securite"><div className="large"><Scene fab={ronde} parent label="Deux lumières dansent au milieu de huit poteaux dorés qui les entourent et les suivent" /><div className="gauche"><Titre l1="Vous dansez," l2="ils veillent" mode="garde" /></div></div>
    <div className="duo"><div className="portrait" data-a onPointerMove={suit}><img src={`${import.meta.env.BASE_URL}i/garde.webp`} alt="Agent en costume noir avec oreillette" loading="lazy" width={1050} height={897} /></div><Fiche a={un('agent')} /><Fiche a={un('cordon')} /></div></section>;
}
/** Les photos que le drone vient de prendre tombent l'une sur l'autre. */
function Tirages() {
  const r = useRef<HTMLDivElement>(null);
  useEffect(() => { const s = r.current!.closest('section')!; let n = 0; const recu = (e: Event) => { const t = r.current!, f = document.createElement('figure'); f.append((e as CustomEvent<HTMLCanvasElement>).detail); f.style.setProperty('--a', `${(((n * 47) % 17) - 8) * 1.15}deg`); f.style.setProperty('--dx', `${(((n * 31) % 9) - 4) * 6}px`); f.style.setProperty('--dy', `${(((n * 23) % 7) - 3) * 5}px`); n++; t.append(f); while (t.children.length > 5) t.children[0].remove(); }; s.addEventListener('photo', recu); return () => s.removeEventListener('photo', recu); }, []);
  return <div className="tirages" ref={r} aria-hidden />;
}
function Films() {
  return <section id="films" className="films"><div className="large"><Scene fab={tournage} parent label="Un drone tourne autour d’une voiture ancienne sous les arcs et prend des photos" /><div className="gauche"><Titre l1="Demain," l2="vous reverrez tout" mode="photo" /></div><Tirages /></div>
    <div className="duo inverse"><Fiche a={un('film')} /><Fiche a={un('drone')} /><div className="ecran" data-a onPointerMove={suit}><img src={`${import.meta.env.BASE_URL}i/film.webp`} alt="Caméra qui filme les mariés" loading="lazy" width={1047} height={883} /></div></div></section>;
}
function Pied({ pause, setPause }: { pause: boolean; setPause: (p: boolean) => void }) {
  return <footer className="pied"><div className="p-nom" data-a><Couronne /><b>Zeffelys</b></div><p className="p-voeu">Mabrouk mesbaq. <i>Félicitations, un peu en avance.</i></p><p>Cortèges et événements VIP, à Oujda et dans l’Oriental</p>
    <div className="p-liens"><a className="btn" href={INSTAGRAM} target="_blank" rel="noopener">Instagram @zeffelys</a><button type="button" className="btn nu pause" onClick={() => setPause(!pause)}>{pause ? 'Relancer les animations' : 'Mettre les animations en pause'}</button></div>
    <div className="p-petit"><p>* Prix, packs et pièces donnés en exemple, à confirmer par Zeffelys. Seul le Pack Signature à {dh(PACKS[1].prix)} est annoncé. Maquette : aucune demande n’est envoyée.</p><details><summary>Modèles des voitures</summary><ul>{CREDITS.map((c) => <li key={c.titre}><a href={c.source} target="_blank" rel="noopener">{c.titre}</a> par {c.auteur}, licence CC BY 4.0, matières refaites</li>)}</ul></details></div></footer>;
}
export function App() {
  const f = useRef<HTMLCanvasElement>(null), [at, setAt] = useState<Atelier | null>(null), [pause, setPause] = useState(false);
  useEffect(() => { try { setAt(new Atelier()); } catch (e) { console.warn('Rubriques en images fixes', e); document.documentElement.dataset.sans3d = '1'; } return fond(f.current!); }, []);
  useEffect(() => { if (at) at.pause = pause; document.documentElement.toggleAttribute('data-pause', pause); }, [pause, at]);
  useEntrees(); useProximite();
  return <Salle3.Provider value={at}><canvas className="fond" ref={f} aria-hidden /><Entete /><main><Hero /><Manifeste /><Packs /><Cortege /><Voitures /><Effets /><Securite /><Films /><Reservation /></main><Pied pause={pause} setPause={setPause} /></Salle3.Provider>;
}
