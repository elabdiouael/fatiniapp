import { useEffect, useRef, useState } from 'react';
import { CREDITS, de, dh, FUMEES, INSTAGRAM, PACKS, SERVICES, un, type Article } from '../donnees';
import { lignes, total, useZeffa } from '../magasin';
import { Moteur } from '../scene/moteur';
import { hero } from '../scene/hero';
import { porte } from '../scene/portes';
import { cortege } from '../scene/cortege';
import { plateau } from '../scene/plateau';
import { etincelles, fumee, hublot, orgue } from '../scene/effets';
import { cordon, garde } from '../scene/garde';
import { drone, film } from '../scene/film';
import { bulles, confettis, robot } from '../scene/surprises';
import { embleme } from '../scene/final';
import { Bouton, Compteur, Icone, Logo, Prix, Scene, Titre, Toile, useEntrees } from './pieces';
import { Reservation } from './Reservation';

const TONS: Record<string, string> = { feu: '#ffe6ae', flammes: '#ff9a48', etincelles: '#5fe3d0', fumigenes: '#ff6f91', confettis: '#ff6f91', robot: '#b89cff', bulles: '#5fe3d0' };

/** Ajouter ou retirer une pièce ; le bouton dit toujours ce qui se passera. */
function Ajout({ a, genre }: { a: Article; genre?: 'or' | 'meche' }) {
  const n = useZeffa((e) => e.choix[a.id] ?? 0), met = useZeffa((e) => e.met);
  return <Bouton genre={genre} fait={n > 0} gerbe={TONS[a.id]} aria-pressed={n > 0} aria-label={`${n ? 'Retirer' : 'Ajouter'} : ${a.nom}`} onClick={() => met(a.id, n ? 0 : 1)}>{n ? 'Ajouté, retirer' : 'Ajouter'}</Bouton>;
}
function Legende({ a, children }: { a: Article; children?: React.ReactNode }) {
  return <div className="legende" data-txt><h3 data-a>{a.nom}</h3><p data-a>{a.detail}</p>{children}<div className="rang"><Prix n={a.prix} exemple={a.exemple} unite={a.unite} />{a.max ? <Nombre a={a} /> : <Ajout a={a} />}</div></div>;
}
function Nombre({ a }: { a: Article }) { const n = useZeffa((e) => e.choix[a.id] ?? 0), met = useZeffa((e) => e.met); return <Compteur n={n} max={a.max!} quoi={a.unite!} met={(x) => met(a.id, x)} />; }

function Tete() {
  const e = useZeffa(), l = lignes(e), t = total(l);
  return <header className="tete">
    <a href="#haut" className="marque" aria-label="Zeffelys, haut de page"><Logo /><b>Zeffelys</b></a>
    <nav aria-label="Rubriques"><a href="#packs">Packs</a><a href="#carte">À la carte</a><a href="#date">Ma date</a></nav>
    <a href="#date" className="panier" data-plein={l.length > 0 || undefined}><i key={l.length}>{l.length}</i><span>{l.length ? dh(t) : 'Ma zeffa'}</span></a>
  </header>;
}

function Hero() {
  return <section className="hero" id="haut">
    <Scene fab={hero} className="hero-s" parent label="Cortège de motos noires devant un palais marocain, flammes et feux d’artifice dorés" />
    <div className="hero-t"><Titre as="h1" jeu="phares" l1="L’art des entrées" l2="d’exception" /></div>
    <div className="hero-b"><p data-a>Motos, voitures de luxe, feu, sécurité et film. Votre zeffa, à Oujda et dans l’Oriental.</p><div className="boutons"><Bouton genre="or" href="#date">Vérifier ma date</Bouton><Bouton href="#packs">Voir les packs</Bouton></div></div>
  </section>;
}

function Services() {
  return <nav className="services" aria-label="Nos services">{SERVICES.map((s) => <a key={s.id} href={`#${s.id}`} data-a data-txt className={`sv-${s.icone}`}><Icone i={s.icone} /><span>{s.nom}</span></a>)}</nav>;
}

function Packs() {
  const pack = useZeffa((e) => e.pack), regle = useZeffa((e) => e.regle);
  return <section id="packs" className="packs">
    <div className="intro centre" data-txt><Titre jeu="battant" l1="Choisissez" l2="votre porte" /><p data-a>Derrière chaque porte, un pack complet. Approchez-vous, elle s’ouvre.</p></div>
    <div className="portes">{PACKS.map((p) => <article key={p.id} className={`pack p-${p.id}`} data-choisi={pack === p.id || undefined}>
      <Scene fab={PORTES[p.id]} className="porte" label={`Porte du pack ${p.nom}`} />
      <div className="pack-t" data-txt><h3 data-a><span>Pack</span> <em>{p.nom}</em></h3>
      <Prix n={p.prix} exemple={p.exemple} grand />
      <ul>{p.contient.map((c, i) => <li key={c} data-a style={{ '--i': i } as React.CSSProperties}><svg fill="none" stroke="#f0c060" strokeWidth={2} viewBox="0 0 24 24" aria-hidden><path pathLength={1} d="M3 13 9 19 21 5" /></svg>{c}</li>)}</ul></div>
      <Bouton genre={p.id === 'signature' ? 'or' : 'meche'} fait={pack === p.id} aria-pressed={pack === p.id} onClick={() => regle({ pack: pack === p.id ? null : p.id })}>{pack === p.id ? 'Choisi, retirer' : `Choisir ${p.nom}`}</Bouton>
    </article>)}</div>
  </section>;
}
const PORTES = { nour: porte('nour'), signature: porte('signature'), sultan: porte('sultan') };

function Cortege() {
  const a = un('moto'), n = useZeffa((e) => e.choix.moto ?? 0), met = useZeffa((e) => e.met);
  return <section id="cortege" className="cortege">
    <div className="cortege-c"><Scene fab={cortege} regle={{ nombre: n || 10 }} className="cortege-s" parent label={`Cortège de ${n || 10} motos noires roulant de nuit`} /><div className="cortege-t"><Titre jeu="fil" l1="Cortège" l2="de prestige" /></div></div>
    <div className="barre" data-txt><p data-a>{a.detail} Changez le nombre, le cortège suit.</p><Prix n={a.prix} unite="moto" exemple={a.exemple} /><Compteur n={n} max={a.max!} quoi="moto" met={(x) => met('moto', x)} />{n > 0 ? <strong key={n} className="somme">{dh(n * a.prix)}</strong> : <Bouton onClick={() => met('moto', 10)}>Prendre les 10</Bouton>}</div>
  </section>;
}

function Voitures() {
  const l = de('voitures'), [id, setId] = useState(l[0].id), a = un(id), choix = useZeffa((e) => e.choix);
  return <section id="voitures" className="voitures">
    <Scene fab={plateau} regle={{ auto: a.auto }} className="plateau" label={`${a.nom} sur un plateau tournant`} />
    <div className="v-cote" data-txt><Titre jeu="rideau" l1="Voitures" l2="de luxe" />
      <div className="v-liste" role="radiogroup" aria-label="Voiture à regarder">{l.map((x) => <button key={x.id} type="button" role="radio" aria-checked={x.id === id} data-a onClick={() => setId(x.id)}><span>{x.nom}{choix[x.id] ? <i>ajoutée</i> : null}</span><b>{dh(x.prix)}{x.exemple && <sup>*</sup>}</b></button>)}</div>
      <p key={id} className="v-detail">{a.detail}</p><Ajout a={a} genre="or" key={`b${id}`} />
    </div>
  </section>;
}

function Effets() {
  const [c, setC] = useState(FUMEES[0].c);
  return <section id="effets" className="effets">
    <div className="intro" data-txt><Titre jeu="chute" l1="Effets" l2="spéciaux" /><p data-a>Passez dessus, touchez, tirez. Chaque effet répond.</p></div>
    <article className="ef e-feu"><Scene fab={hublot} className="rond" label="Feu d’artifice au-dessus de l’eau" /><Legende a={un('feu')} /></article>
    <article className="ef e-flammes"><Scene fab={orgue} className="arc" label="Sept jets de flamme dans une arche" /><Legende a={un('flammes')} /></article>
    <article className="ef e-etincelles"><Scene fab={etincelles} className="libre" label="Trois fontaines d’étincelles froides" /><Legende a={un('etincelles')} /></article>
    <article className="ef e-fumee"><Scene fab={fumee} regle={{ couleur: c }} className="libre" label="Fumigène de couleur" /><Legende a={un('fumigenes')}><div className="teintes" role="radiogroup" aria-label="Couleur de la fumée">{FUMEES.map((f) => <button key={f.nom} type="button" role="radio" aria-checked={c === f.c} aria-label={f.nom} title={f.nom} data-a style={{ '--t': f.c } as React.CSSProperties} onClick={() => setC(f.c)} />)}</div></Legende></article>
  </section>;
}

function Securite() {
  return <section id="securite" className="securite">
    <Scene fab={garde} className="garde" label="Agent en costume noir avec oreillette" />
    <div className="s-cote"><Titre jeu="phares" l1="Sécurité" l2="& accueil VIP" /><Legende a={un('agent')} /><div className="s-cordon"><Scene fab={cordon} className="cordon" label="Cordon de velours entre deux poteaux dorés" /><Legende a={un('cordon')} /></div></div>
  </section>;
}

function Films() {
  const t = useRef<HTMLElement>(null);
  useEffect(() => { let n = 0; const z = setInterval(() => { n += 1; if (t.current) t.current.textContent = `00:${String(Math.floor(n / 60) % 60).padStart(2, '0')}:${String(n % 60).padStart(2, '0')}`; }, 1000); return () => clearInterval(z); }, []);
  return <section id="films" className="films">
    <div className="viseur"><Scene fab={film} className="film" parent label="Caméra qui filme les mariés" /><Scene fab={drone} className="drone" parent /><span className="rec" aria-hidden><i />REC <b ref={t}>00:00:00</b></span></div>
    <div className="f-bas"><Titre jeu="fumee" l1="Films" l2="de mariage" /><Legende a={un('film')} /><Legende a={un('drone')} /></div>
  </section>;
}

const JOUETS = { confettis, robot, bulles } as const;
function Surprises() {
  return <section id="surprises" className="surprises">
    <div className="intro centre" data-txt><Titre jeu="pop" l1="Et pour" l2="jouer" /></div>
    <div className="jouets">{de('surprises').map((a) => <article key={a.id} className={`j-${a.id}`}><Scene fab={JOUETS[a.id as keyof typeof JOUETS]} className="jouet" label={a.nom} /><Legende a={a} /></article>)}</div>
  </section>;
}

function Pied({ pause, setPause }: { pause: boolean; setPause: (p: boolean) => void }) {
  return <footer className="pied">
    <Scene fab={embleme} className="embleme" label="Emblème de Zeffelys, un Z couronné" />
    <div className="p-txt" data-txt><p className="p-nom">Zeffelys</p><p>Cortèges et événements VIP<br />Oujda et l’Oriental</p><p><a href={INSTAGRAM} target="_blank" rel="noopener">Instagram @zeffelys</a></p><button type="button" className="pause" onClick={() => setPause(!pause)}>{pause ? 'Relancer les animations' : 'Mettre les animations en pause'}</button></div>
    <div className="p-petit" data-txt><p>* Prix, packs et pièces donnés en exemple, à confirmer par Zeffelys. Seul le Pack Signature à {dh(PACKS[1].prix)} est annoncé. Maquette : aucune demande n’est envoyée.</p><details><summary>Modèles des voitures</summary><ul>{CREDITS.map((c) => <li key={c.titre}><a href={c.source} target="_blank" rel="noopener">{c.titre}</a> par {c.auteur}, licence CC BY 4.0, rendu en images</li>)}</ul></details></div>
  </footer>;
}

export function App() {
  const toile = useRef<HTMLCanvasElement>(null), [mo, setMo] = useState<Moteur | null>(null), [pause, setPause] = useState(false);
  useEffect(() => {
    let m: Moteur | null = null;
    try { m = new Moteur(toile.current!); setMo(m); } catch (e) { console.error('Three.js indisponible', e); document.documentElement.dataset.sans3d = '1'; }
    toile.current!.addEventListener('webglcontextlost', (e) => { e.preventDefault(); document.documentElement.dataset.sans3d = '1'; });
    return () => m?.ferme();
  }, []);
  useEffect(() => { if (mo) mo.pause = pause; document.documentElement.toggleAttribute('data-pause', pause); }, [pause, mo]);
  useEntrees();
  return <Toile.Provider value={mo}>
    <div className="page"><div className="toile" aria-hidden><canvas ref={toile} /></div>
      <Tete />
      <main><Hero /><Services /><Packs /><div id="carte" className="carte"><div className="intro centre" data-txt><Titre jeu="tampon" l1="Ou pièce" l2="par pièce" /><p data-a>Prenez seulement ce qui vous manque. Tout se retrouve sur votre billet.</p></div><Cortege /><Voitures /><Effets /><Securite /><Films /><Surprises /></div><Reservation /></main>
      <Pied pause={pause} setPause={setPause} />
    </div>
  </Toile.Provider>;
}
