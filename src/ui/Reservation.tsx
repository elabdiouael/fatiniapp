import { useMemo, useRef, useState } from 'react';
import { dh } from '../donnees';
import { eclairee, lignes, nomPhase, phase, total, useZeffa } from '../magasin';
import { lune } from '../scene/rubriques';
import { Couronne } from './Entete';
import { Titre } from './lettres';
import { Scene, suit } from './pieces';

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const enClair = (s: string, o: Intl.DateTimeFormatOptions = { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }) => { const [a, m, j] = s.split('-').map(Number); return new Date(a, m - 1, j).toLocaleDateString('fr-FR', o); };

function Billet() {
  const e = useZeffa(), l = lignes(e), t = total(l), ex = l.some((x) => x.exemple);
  return <article className="billet" data-a onPointerMove={suit}>
    <div className="b-tete"><span aria-hidden><Couronne /><b>Z</b></span><div><h3>Votre nuit</h3><p>{e.date ? enClair(e.date) : 'Date à choisir'}</p></div></div>
    {l.length ? <ul>{l.map((x) => <li key={x.id}><span>{x.nom}{x.n > 1 && <b> × {x.n}</b>}</span><span>{dh(x.prix)}{x.exemple && '*'}</span><button type="button" aria-label={`Retirer ${x.nom}`} onClick={() => (x.id.startsWith('pack-') ? e.regle({ pack: null }) : e.met(x.id, 0))}><svg viewBox="0 0 24 24" aria-hidden><path d="M6 6l12 12M18 6 6 18" /></svg></button></li>)}</ul>
      : <p className="b-vide">Le billet attend sa première ligne. Prenez <a href="#packs">un pack</a> ou <a href="#cortege">une pièce</a>.</p>}
    <div className="b-souche"><span>Total{ex && ' indicatif*'}</span><strong key={t}>{dh(t)}</strong></div>
  </article>;
}

export function Reservation() {
  const e = useZeffa(), auj = useMemo(() => iso(new Date()), []), [mois, setMois] = useState(() => (e.date && e.date >= auj ? e.date : auj).slice(0, 7)), [vise, setVise] = useState(''), [err, setErr] = useState<Record<string, string>>({}), [ok, setOk] = useState(0), [copie, setCopie] = useState(''), f = useRef<HTMLFormElement>(null);
  const [a, m] = mois.split('-').map(Number), debut = (new Date(a, m - 1, 1).getDay() + 6) % 7, nb = new Date(a, m, 0).getDate(), jour = vise || e.date || auj, p = phase(jour);
  const va = (d: number) => { const x = new Date(a, m - 1 + d, 1); setMois(iso(x).slice(0, 7)); };
  const texte = () => { const l = lignes(e); return [`Bonjour Zeffelys, je voudrais vérifier ma date : ${enClair(e.date)}${e.ville ? `, à ${e.ville}` : ''}.`, ...(l.length ? ['Ma sélection :', ...l.map((x) => `- ${x.nom}${x.n > 1 ? ` × ${x.n}` : ''}`)] : []), `${e.nom}, ${e.tel}`].join('\n'); };
  const envoie = () => {
    const x: Record<string, string> = {}; if (!e.date) x.date = 'Touchez le jour de votre mariage dans le calendrier.'; if (e.nom.trim().length < 2) x.nom = 'Écrivez votre nom.'; if (e.tel.replace(/\D/g, '').length < 9) x.tel = 'Écrivez un numéro complet, par exemple 06 12 34 56 78.';
    setErr(x); if (Object.keys(x).length) { setOk(0); const k = ['nom', 'tel'].find((n) => x[n]); if (k) f.current?.querySelector<HTMLInputElement>(`#z-${k}`)?.focus(); return; } setOk((n) => n + 1); setCopie('');
  };
  const champ = (id: 'nom' | 'tel' | 'ville', lab: string, o: React.InputHTMLAttributes<HTMLInputElement>) => <label className="champ" htmlFor={`z-${id}`}><span>{lab}</span><input id={`z-${id}`} value={e[id]} aria-invalid={!!err[id]} aria-describedby={err[id] ? `z-${id}-e` : undefined} onChange={(v) => { e.regle({ [id]: v.target.value }); setOk(0); if (err[id]) setErr({ ...err, [id]: '' }); }} {...o} />{err[id] && <em id={`z-${id}-e`}>{err[id]}</em>}</label>;
  return <section id="date" className="date">
    <div className="tete"><Titre l1="Choisissez" l2="votre lune" /><p data-a>Voici le ciel qu’il fera ce soir-là. Touchez un jour, la lune se règle toute seule.</p></div>
    <Billet />
    <form ref={f} noValidate onSubmit={(v) => v.preventDefault()}>
      <Scene fab={lune} regle={{ phase: p }} className="lune" label={`${nomPhase(p)}, éclairée à ${eclairee(p)} %`} />
      <p className="l-txt" aria-live="polite"><b>{enClair(jour, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</b><span>{nomPhase(p)}, éclairée à {eclairee(p)} %</span></p>
      <div className="cal" role="group" aria-label="Date du mariage"><div className="cal-t"><button type="button" onClick={() => va(-1)} disabled={mois <= auj.slice(0, 7)} aria-label="Mois précédent"><svg viewBox="0 0 24 24" aria-hidden><path d="M15 5l-7 7 7 7" /></svg></button><b key={mois}>{enClair(`${mois}-01`, { month: 'long', year: 'numeric' })}</b><button type="button" onClick={() => va(1)} aria-label="Mois suivant"><svg viewBox="0 0 24 24" aria-hidden><path d="M9 5l7 7-7 7" /></svg></button></div>
        <div className="cal-j" key={mois} onPointerLeave={() => setVise('')}>{['lu', 'ma', 'me', 'je', 've', 'sa', 'di'].map((x) => <i key={x}>{x}</i>)}{Array.from({ length: nb }, (_, i) => { const d = `${mois}-${String(i + 1).padStart(2, '0')}`; return <button key={d} type="button" style={{ '--i': i, gridColumnStart: i ? undefined : debut + 1 } as React.CSSProperties} disabled={d < auj} aria-pressed={d === e.date} aria-label={enClair(d)} data-auj={d === auj || undefined} onPointerEnter={(v) => v.pointerType === 'mouse' && setVise(d)} onFocus={() => setVise(d)} onBlur={() => setVise('')} onClick={() => { e.regle({ date: d }); setErr({ ...err, date: '' }); setOk(0); }}>{i + 1}</button>; })}</div>{err.date && <em className="erreur">{err.date}</em>}</div>
      <div className="champs">{champ('nom', 'Votre nom', { autoComplete: 'name' })}{champ('tel', 'Téléphone', { type: 'tel', inputMode: 'tel', autoComplete: 'tel' })}{champ('ville', 'Ville ou salle', { placeholder: 'Oujda, Berkane, Nador' })}</div>
      <button type="submit" className="btn plein" onClick={envoie}>Vérifier ma date</button>
      {ok > 0 && <div className="recu" role="status"><b>Votre demande est prête, mais elle n’est pas envoyée.</b><p>Ce site est une maquette : il ne sait pas encore si le {enClair(e.date, { day: 'numeric', month: 'long' })} est libre. Copiez le texte pour l’envoyer vous-même.</p><button type="button" className="btn petit" onClick={() => { navigator.clipboard?.writeText(texte()).then(() => setCopie('Texte copié'), () => setCopie('Copie refusée par le navigateur')) ?? setCopie('Copie impossible ici'); }}>{copie || 'Copier ma demande'}</button></div>}
    </form>
  </section>;
}
