/**
 * La barre qui change de forme. En haut de page elle est ouverte, d'un bord à l'autre, tenue par un seul filet d'or.
 * Dès qu'on descend, elle se referme en porte marocaine : une plaque aux coins échancrés, avec un arc au milieu où vient se loger le Z.
 * `t` va de 0 (ouverte) à 1 (porte) avec un ressort : on peut changer d'avis en plein mouvement, elle repart d'où elle est.
 */
const borne = (x: number) => Math.min(1, Math.max(0, x)), pas = (x: number, a: number, b: number) => { x = borne((x - a) / (b - a)); return x * x * (3 - 2 * x); }, entre = (a: number, b: number, k: number) => a + (b - a) * k, n = (x: number) => x.toFixed(2);
type Boite = { x: number; y: number; l: number; h: number };
const VIDE = 100; // place faite à l'arc entre les deux groupes de liens

export class Bab {
  t = 0; private v = 0; private cible = 0; private boucle = 0; private avant = 0; private L = 0; private lx = 0; private lc = -1; private fige = -1;
  private marque: HTMLElement; private z: HTMLElement; private nom: HTMLElement; private nav: HTMLElement; private liens: HTMLElement[]; private date: HTMLElement; private menu: HTMLElement; private vite: HTMLElement;
  private contours: SVGPathElement[]; private baie: SVGPathElement; private jambes: SVGPathElement; private lueur: SVGRadialGradientElement; private feu: SVGRadialGradientElement;
  private b!: { marque: Boite; nom: Boite; nav: Boite; date: Boite; menu: Boite; vite: Boite }; private ro = new ResizeObserver(() => this.mesure());
  private ent: HTMLElement;
  constructor(ent: HTMLElement) {
    this.ent = ent; const q = <T extends Element = HTMLElement>(s: string) => ent.querySelector<T>(s)!;
    this.marque = q('.ent-z'); this.z = q('.ent-c'); this.nom = q('.ent-m em'); this.nav = q('.ent-n'); this.liens = [...ent.querySelectorAll<HTMLElement>('.ent-n a')]; this.date = q('.ent-d'); this.menu = q('.ent-b'); this.vite = q('.ent-q');
    this.contours = [...ent.querySelectorAll<SVGPathElement>('.bab [data-c]')]; this.baie = q<SVGPathElement>('.bab [data-b]'); this.jambes = q<SVGPathElement>('.bab [data-j]'); this.lueur = q<SVGRadialGradientElement>('#bab-or'); this.feu = q<SVGRadialGradientElement>('#bab-feu');
    for (const e of [ent, this.nav, this.date, this.nom, this.vite]) this.ro.observe(e); document.fonts?.ready.then(() => this.mesure()); addEventListener('pointermove', this.curseur, { passive: true });
    if (location.search.includes('essai')) (window as unknown as { bab: Bab }).bab = this;
  }
  private curseur = (e: PointerEvent) => { const c = e.pointerType === 'mouse' && e.clientY < 170 ? e.clientX : -1; if (c === this.lc) return; this.lc = c; this.reveille(); };
  /** Les places de repos, lues sans les déplacements en cours (offset ne les compte pas). */
  private mesure() {
    const o = (e: HTMLElement): Boite => { let x = 0, y = 0, p: HTMLElement | null = e; while (p && p !== this.ent) { x += p.offsetLeft; y += p.offsetTop; p = p.offsetParent as HTMLElement | null; } return { x, y, l: e.offsetWidth, h: e.offsetHeight }; };
    this.L = this.ent.clientWidth; this.b = { marque: o(this.marque), nom: o(this.nom), nav: o(this.nav), date: o(this.date), menu: o(this.menu), vite: o(this.vite) }; if (this.lc < 0) this.lx = this.L / 2; this.pose();
  }
  vers(porte: boolean) { const c = porte ? 1 : 0; if (c === this.cible) return; this.cible = c; this.ent.toggleAttribute('data-bab', porte); this.reveille(); }
  private reveille() { if (!this.boucle) { this.avant = performance.now(); this.boucle = requestAnimationFrame(this.image); } }
  private image = (ms: number) => {
    let dt = Math.min(0.3, Math.max(0, (ms - this.avant) / 1000)); this.avant = ms;
    for (; dt > 0; dt -= 0.008) { const d = Math.min(dt, 0.008); this.v += (62 * (this.cible - this.t) - 15.4 * this.v) * d; this.t += this.v * d; }
    const but = this.lc < 0 ? this.L / 2 : this.lc; this.lx += (but - this.lx) * 0.12; const calme = Math.abs(this.cible - this.t) < 0.0008 && Math.abs(this.v) < 0.004, pose = Math.abs(but - this.lx) < 0.4;
    if (calme) { this.t = this.cible; this.v = 0; } this.pose(); this.boucle = calme && pose ? 0 : requestAnimationFrame(this.image);
  };
  /** Essais : arrête la forme à un moment précis ; -1 la relâche. */
  arrete(t: number) { this.fige = t; this.pose(); return this.etat(); }
  etat() { const r = (e: Element) => { const b = e.getBoundingClientRect(); return [b.left, b.top, b.right, b.bottom].map(Math.round); }, p = this.contours[0].getBBox(); return { t: +this.t.toFixed(3), plaque: [p.x, p.y, p.x + p.width, p.y + p.height].map(Math.round), marque: r(this.marque), z: r(this.z), nom: r(this.nom), l0: r(this.liens[0]), l2: r(this.liens[2]), l3: r(this.liens[3]), l5: r(this.liens[5]), date: r(this.date), menu: r(this.menu) }; }
  private pose() {
    if (!this.b) return; const t = this.fige >= 0 ? this.fige : borne(this.t), { L, b } = this, cx = L / 2, grand = b.nav.l > 0, e = pas(t, 0, 0.78), f = pas(t, 0.4, 1), H = this.ent.clientHeight;
    const yt = grand ? 33 : 28, yb = grand ? 88 : 76, haut = grand ? 30 : 25, large = grand ? 37 : 32, r1 = grand ? 11 : 9, cote = grand ? Math.max(b.nom.l + 40, b.date.l + 24) : 0;
    const demi = grand ? Math.min(cx - 10, (b.nav.l + VIDE) / 2 + cote + 8) : cx - 12, xl = entre(-30, cx - demi, e), xr = L - xl, y0 = entre(-40, yt, e), y1 = entre(H, yb, e), r = r1 * pas(t, 0.45, 0.9), h = haut * f, w = large, p = entre(w, w * 0.88, f);
    const d = `M${n(cx)} ${n(y0 - h)}C${n(cx + w * 0.36)} ${n(y0 - h * 0.74)} ${n(cx + w)} ${n(y0 - h * 0.68)} ${n(cx + w)} ${n(y0 - h * 0.24)}C${n(cx + w)} ${n(y0 - h * 0.1)} ${n(cx + p + 0.6)} ${n(y0)} ${n(cx + p)} ${n(y0)}L${n(xr - r)} ${n(y0)}A${n(r)} ${n(r)} 0 0 0 ${n(xr)} ${n(y0 + r)}L${n(xr)} ${n(y1 - r)}A${n(r)} ${n(r)} 0 0 0 ${n(xr - r)} ${n(y1)}L${n(xl + r)} ${n(y1)}A${n(r)} ${n(r)} 0 0 0 ${n(xl)} ${n(y1 - r)}L${n(xl)} ${n(y0 + r)}A${n(r)} ${n(r)} 0 0 0 ${n(xl + r)} ${n(y0)}L${n(cx - p)} ${n(y0)}C${n(cx - p - 0.6)} ${n(y0)} ${n(cx - w)} ${n(y0 - h * 0.1)} ${n(cx - w)} ${n(y0 - h * 0.24)}C${n(cx - w)} ${n(y0 - h * 0.68)} ${n(cx - w * 0.36)} ${n(y0 - h * 0.74)} ${n(cx)} ${n(y0 - h)}Z`;
    for (const x of this.contours) x.setAttribute('d', d);
    const bas = entre(y0, y1, f); this.jambes.setAttribute('d', `M${n(cx - p)} ${n(y0)}V${n(bas)}M${n(cx + p)} ${n(y0)}V${n(bas)}`); this.jambes.style.opacity = n(f * 0.6);
    this.baie.setAttribute('d', `M${n(cx - p)} ${n(y1)}V${n(y0)}C${n(cx - p - 0.6)} ${n(y0)} ${n(cx - w)} ${n(y0 - h * 0.1)} ${n(cx - w)} ${n(y0 - h * 0.24)}C${n(cx - w)} ${n(y0 - h * 0.68)} ${n(cx - w * 0.36)} ${n(y0 - h * 0.74)} ${n(cx)} ${n(y0 - h)}C${n(cx + w * 0.36)} ${n(y0 - h * 0.74)} ${n(cx + w)} ${n(y0 - h * 0.68)} ${n(cx + w)} ${n(y0 - h * 0.24)}C${n(cx + w)} ${n(y0 - h * 0.1)} ${n(cx + p + 0.6)} ${n(y0)} ${n(cx + p)} ${n(y0)}V${n(y1)}Z`); this.baie.style.opacity = n(f); this.feu.setAttribute('cx', n(cx)); this.feu.setAttribute('cy', n(y1));
    this.contours[0].style.fillOpacity = n(0.97 * pas(t, 0.02, 0.5)); this.lueur.setAttribute('cx', n(this.lx)); this.lueur.setAttribute('cy', n(y1)); this.ent.style.setProperty('--f', n(f));
    const va = (el: HTMLElement, q: Boite, x: number, y: number) => { el.style.translate = `${n((x - q.x) * e)}px ${n((y - q.y - q.h / 2) * e)}px`; }, milieu = (yt + yb) / 2;
    this.marque.style.opacity = n(1 - pas(t, 0.02, 0.3)); this.marque.style.translate = `0 ${n(-10 * pas(t, 0, 0.3))}px`; // le Z s'efface à gauche et se lève dans l'arc : il ne traverse jamais les mots
    const k = pas(t, 0.55, 1); this.z.style.opacity = n(k); this.z.style.translate = `${n(cx - this.z.offsetWidth / 2)}px ${n((grand ? 48 : 41) - this.z.offsetHeight / 2 + 20 * (1 - k))}px`;
    if (grand) {
      const g = b.nav.x - VIDE / 2, dr = b.nav.x + b.nav.l + VIDE / 2, xb = cx - demi; va(this.nom, b.nom, (xb + g) / 2 - b.nom.l / 2 + 4, milieu + 1); va(this.date, b.date, (dr + L - xb) / 2 - b.date.l / 2 - 1, milieu); va(this.nav, b.nav, b.nav.x, b.nav.y + b.nav.h / 2 + milieu - H / 2);
      this.liens.forEach((a, i) => { a.style.translate = `${n((i < 3 ? -1 : 1) * VIDE / 2 * e)}px`; }); this.nav.style.setProperty('--g', `${n(VIDE / 2 * e)}px`); this.nom.style.opacity = '';
    } else { this.nom.style.translate = `${n(-14 * e)}px`; this.nom.style.opacity = n(1 - pas(t, 0.04, 0.42)); va(this.menu, b.menu, L - 12 - b.menu.l - 4, milieu); this.vite.style.translate = `${n(cx - demi + 18)}px ${n(entre(H / 2, milieu, e) - b.vite.h / 2)}px`; }
  }
  ferme() { cancelAnimationFrame(this.boucle); this.ro.disconnect(); removeEventListener('pointermove', this.curseur); }
}
