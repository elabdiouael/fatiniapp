import * as THREE from 'three';
import { Fond } from './fond';
import { serre, versDt, type Etat, type Vue } from './outils';

export type Fabrique = (m: Moteur) => Vue;
interface Place { el: HTMLElement; fab: Fabrique; vue?: Vue; pret?: boolean; mont?: boolean; e: Etat; dedans: boolean; cx: number; cy: number; gx: number; gy: number; graine: number; aFaire: Record<string, unknown>; vu: boolean }

/** Une seule toile pour toute la page : le fond, puis chaque scène dans le cadre de son élément. */
export class Moteur {
  r: THREE.WebGLRenderer; fond: Fond; pause = false; tactile = matchMedia('(hover: none)').matches;
  private places = new Set<Place>(); private L = 0; private H = 0; private marge = 0; private ratio = 1; private t = 0; private avant = 0; private lent = 0; private boucle = 0;
  private textes: { x: number; y: number; l: number; h: number }[] = []; private relit = 0;
  private lampe = { x: -999, y: -999, vx: 0, vy: 0 };
  constructor(private toile: HTMLCanvasElement) {
    this.r = new THREE.WebGLRenderer({ canvas: toile, antialias: true, alpha: false, powerPreference: 'high-performance' });
    this.r.autoClear = false; this.r.toneMapping = THREE.ACESFilmicToneMapping; this.r.toneMappingExposure = 1.1; this.r.setClearColor('#040a2b');
    this.fond = new Fond(); this.ratio = Math.max(1, Math.min(devicePixelRatio || 1, this.tactile ? 1.75 : 2, Math.sqrt(3.2e6 / (innerWidth * innerHeight))));
    addEventListener('resize', this.taille); this.taille();
    addEventListener('pointermove', (e) => { this.lampe.vx += e.clientX - (this.lampe.x < -900 ? e.clientX : this.lampe.x); this.lampe.vy += e.clientY - (this.lampe.y < -900 ? e.clientY : this.lampe.y); this.lampe.x = e.clientX; this.lampe.y = e.clientY; }, { passive: true });
    this.boucle = requestAnimationFrame(this.image);
  }
  private taille = () => {
    const l = document.documentElement.clientWidth, h = innerHeight; if (this.tactile && l === this.L && Math.abs(h - this.H) < 140) return; // la barre d'adresse du téléphone va et vient
    this.L = l; this.H = h; this.marge = Math.round(h * 0.16); this.r.setPixelRatio(this.ratio); this.r.setSize(l, h + this.marge * 2, false); this.toile.style.width = `${l}px`; this.toile.style.height = `${h + this.marge * 2}px`;
  };
  ajoute(el: HTMLElement, fab: Fabrique, ecoute: HTMLElement = el) {
    const p: Place = { el, fab, dedans: false, vu: false, cx: 0, cy: 0, gx: 0, gy: 0, graine: Math.random() * 20, aFaire: {}, e: { t: 0, dt: 0, age: 0, vu: 0, hov: 0, x: 0, y: 0, vx: 0, vy: 0, l: 1, h: 1, ratio: 1 } };
    const bouge = (ev: PointerEvent) => { const b = el.getBoundingClientRect(); p.cx = ((ev.clientX - b.left) / b.width) * 2 - 1; p.cy = 1 - ((ev.clientY - b.top) / b.height) * 2; p.dedans = true; };
    const sort = () => { p.dedans = false; }, clic = (ev: MouseEvent) => { if ((ev.target as HTMLElement).closest('button,a,input,label')) return; bouge(ev as PointerEvent); p.e.x = p.cx; p.e.y = p.cy; p.vue?.clic?.(p.e); if (this.tactile) setTimeout(sort, 1400); };
    ecoute.addEventListener('pointermove', bouge); ecoute.addEventListener('pointerleave', sort); ecoute.addEventListener('pointercancel', sort); ecoute.addEventListener('click', clic); this.places.add(p);
    return {
      regle: (o: Record<string, unknown>) => { Object.assign(p.aFaire, o); p.vue?.regle?.(o); },
      enleve: () => { ecoute.removeEventListener('pointermove', bouge); ecoute.removeEventListener('pointerleave', sort); ecoute.removeEventListener('pointercancel', sort); ecoute.removeEventListener('click', clic); this.places.delete(p); },
    };
  }
  /** Une petite gerbe à un endroit de l'écran, par-dessus tout. */
  gerbe(x: number, y: number, c: string, r = 90) { this.fond.devant.tire(x, -(y + this.marge), r, c, { fin: '#fff4de', ratio: this.ratio }); }
  private image = (ms: number) => {
    this.boucle = requestAnimationFrame(this.image);
    const brut = (ms - this.avant) / 1000; this.avant = ms; if (this.pause || brut <= 0) return;
    const dt = Math.min(0.05, brut); this.t += dt; this.qualite(brut);
    const { r, L, H, marge } = this, sy = scrollY, Hc = H + marge * 2;
    this.toile.style.transform = `translate3d(0,${sy - marge}px,0)`;
    if (--this.relit < 0) { this.relit = 24; this.textes = [...document.querySelectorAll('[data-txt]')].map((x) => { const b = x.getBoundingClientRect(); return { x: b.left + b.width / 2, y: b.top + sy + b.height / 2, l: b.width / 2, h: b.height / 2 }; }).filter((b) => b.l > 1); }
    let z = 0; for (const b of this.textes) { const y = b.y - sy + marge; if (z < 20 && y + b.h > -60 && y - b.h < Hc + 60) this.fond.zones[z++].set(b.x, y, b.l, b.h); } while (z < 20) this.fond.zones[z++].set(-9999, -9999, 0, 0);
    r.setScissorTest(false); r.setViewport(0, 0, L, Hc); r.clear();
    this.fond.maj(this.t, dt, L, Hc, sy - marge, this.lampe.x, this.lampe.y + marge, this.lampe.vx, this.lampe.vy, this.ratio, document.documentElement.scrollHeight); this.lampe.vx *= 0.6; this.lampe.vy *= 0.6;
    r.render(this.fond.scene, this.fond.cam);
    r.setScissorTest(true); let neuve = false;
    for (const p of this.places) {
      const b = p.el.getBoundingClientRect(), hors = b.bottom < -marge || b.top > H + marge || b.width < 2;
      if (!p.vue) { if (neuve || b.bottom < -H || b.top > H * 1.7 || b.width < 2) continue; neuve = true; p.vue = p.fab(this); p.vue.regle?.(p.aFaire); }
      if (!p.mont && !p.vue.attend?.some((t) => !t.image)) { p.mont = true; p.vue.monte?.(); const fini = () => { p.pret = true; }; r.compileAsync(p.vue.scene, p.vue.cam).then(fini, fini); }
      if (hors || !p.pret) continue;
      const e = p.e, milieu = (b.top + b.height / 2 - H / 2) / H; if (!p.vu && b.top < H * 0.82 && b.bottom > H * 0.15) p.vu = true;
      e.t = this.t; e.dt = dt; e.l = b.width; e.h = b.height; e.ratio = this.ratio; if (p.vu) e.age += dt; e.vu = serre(e.age / 1.7);
      const actif = p.dedans || (this.tactile && Math.abs(milieu) < 0.24 && e.age > 1.6), g = p.graine;
      e.hov = versDt(e.hov, actif ? 1 : 0, actif ? 5 : 2.6, dt);
      const cx = p.dedans ? p.cx : 0.55 * Math.sin(this.t * 0.42 + g), cy = p.dedans ? p.cy : 0.3 * Math.sin(this.t * 0.57 + g * 2), x = versDt(e.x, cx, p.dedans ? 9 : 1.4, dt), y = versDt(e.y, cy, p.dedans ? 9 : 1.4, dt);
      e.vx = versDt(e.vx, (x - e.x) / dt, 12, dt); e.vy = versDt(e.vy, (y - e.y) / dt, 12, dt); e.x = x; e.y = y;
      p.vue.maj(e);
      const c = p.vue.cam; if (c instanceof THREE.PerspectiveCamera) { const a = b.width / b.height; if (Math.abs(c.aspect - a) > 0.001) { c.aspect = a; c.updateProjectionMatrix(); } }
      const gy = Hc - (b.top + marge + b.height); r.setViewport(b.left, gy, b.width, b.height); r.setScissor(b.left, gy, b.width, b.height); r.clearDepth(); r.render(p.vue.scene, c);
    }
    r.setScissorTest(false); r.setViewport(0, 0, L, Hc); r.render(this.fond.dessus, this.fond.cam);
  };
  /** Si l'appareil peine, on baisse la finesse, jamais les animations. */
  private qualite(brut: number) {
    if (brut > 0.4) return; this.lent = versDt(this.lent, brut, 1.2, Math.min(brut, 0.1));
    if (this.t > 2.5 && this.lent > 0.026 && this.ratio > 0.7) { this.ratio = Math.max(0.7, this.ratio * 0.8); this.lent = 0.016; this.r.setPixelRatio(this.ratio); this.r.setSize(this.L, this.H + this.marge * 2, false); }
  }
  ferme() { cancelAnimationFrame(this.boucle); removeEventListener('resize', this.taille); this.r.dispose(); }
}
