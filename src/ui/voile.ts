/**
 * La barre du haut : un voile de laque bleue tenu par un fil d'or. Le fil est une vraie corde : le curseur la pince, le défilement la tire,
 * elle s'ouvre en niche marocaine sous le lien visé, et le voile entier tombe comme un rideau quand on ouvre le menu. Une moto roule dessus : c'est l'avancée dans la page.
 */
const PAS = 6, lisse = (a: number, b: number, x: number) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
interface Niche { el: HTMLElement; x: number; h: number; v: number; obj: HTMLElement | null; tour: number }
export class Voile {
  private c: CanvasRenderingContext2D; private n = 0; private u = new Float32Array(0); private v = new Float32Array(0); private r = new Float32Array(0); private rv = new Float32Array(0); private Y = new Float32Array(0);
  private L = 0; private H = 0; private cx = 0; private base = 62; private creux = 44; private niches: Niche[] = []; private vise = -1; private ouvert = false; private repos = 0; private id = 0; private avant = 0; private t = 0;
  private px = -999; private py = -999; private qx = -999; private qy = -999; private sy = 0; private sens = 1; private ang = 0; private va = 0; private lacet = 0; private vl = 0; private moto = new Image(); private lettres: { e: HTMLElement; x: number }[] = []; private mesure = 0; private prog = 0;
  constructor(private toile: HTMLCanvasElement, private tete: HTMLElement, private medaille: HTMLElement, liens: HTMLElement[]) {
    this.c = toile.getContext('2d')!; this.moto.src = `${import.meta.env.BASE_URL}i/s-profil.webp`; this.sy = scrollY; this.niches = liens.map((el) => ({ el, x: 0, h: 0, v: 0, obj: el.querySelector<HTMLElement>('.planche'), tour: 0 }));
    addEventListener('resize', this.taille); addEventListener('pointermove', this.bouge, { passive: true }); this.taille(); this.id = requestAnimationFrame(this.image);
    this.v.fill(0); for (let i = 0; i < this.n; i++) this.r[i] = -this.base - 60; // il tombe du haut de l'écran à l'arrivée
    this.va = 5;
  }
  private taille = () => {
    const L = document.documentElement.clientWidth, H = this.ouvert ? innerHeight + 40 : Math.min(innerHeight, 330), d = Math.min(devicePixelRatio || 1, 2), petit = L < 1080; this.base = petit ? 54 : 64; this.creux = petit ? 30 : 37;
    if (L !== this.L) { this.n = Math.ceil(L / PAS) + 2; const f = () => new Float32Array(this.n); this.u = f(); this.v = f(); this.r = f(); this.rv = f(); this.Y = f(); }
    this.L = L; this.H = H; this.toile.width = L * d; this.toile.height = H * d; this.toile.style.width = `${L}px`; this.toile.style.height = `${H}px`; this.c.setTransform(d, 0, 0, d, 0, 0); this.mesure = 0; this.reveille();
  };
  private bouge = (e: PointerEvent) => { this.px = e.clientX; this.py = e.clientY; if (e.clientY < 260) this.reveille(); };
  private reveille() { this.repos = 0; }
  vers(i: number) { if (this.vise !== i) { this.vise = i; this.reveille(); if (i >= 0) this.pince(this.niches[i].x, 180); } }
  rideau(o: boolean) { this.ouvert = o; this.taille(); this.pince(this.cx, o ? 900 : -500); this.va += 3; }
  /** Une impulsion sur le fil. */
  pince(x: number, f: number) { for (let i = 0; i < this.n; i++) { const d = (i * PAS - x) / 70; this.v[i] += f * Math.exp(-d * d); } }
  private profil(x: number) {
    const d = Math.abs(x - this.cx), w = this.base > 60 ? 112 : 84; let y = this.base + this.creux * (1 - lisse(w * 0.18, w, d)) + 9 * Math.max(0, 1 - d / 13);
    for (const n of this.niches) if (n.h > 0.5) { const q = Math.abs(x - n.x); y += n.h * (1 - lisse(78, 108, q)) + n.h * 0.13 * Math.max(0, 1 - q / 74) ** 1.6; }
    return y;
  }
  private image = (ms: number) => {
    this.id = requestAnimationFrame(this.image); const dt = Math.min(0.033, (ms - this.avant) / 1000 || 0.016); this.avant = ms; const pause = document.documentElement.hasAttribute('data-pause'); if (!pause) this.t += dt;
    const ds = scrollY - this.sy; this.sy = scrollY; if (Math.abs(ds) > 0.5) { this.reveille(); this.sens = ds > 0 ? 1 : -1; }
    this.repos += dt; if (this.repos > 2.6 && (pause || Math.floor(this.t * 60) % 3)) return; // au calme, un tiers des images suffit pour les reflets
    const { n, u, v, r, rv, Y, L } = this;
    if (--this.mesure < 0) { this.mesure = 40; const b = this.medaille.getBoundingClientRect(); this.cx = b.left + b.width / 2; for (const q of this.niches) { const z = q.el.getBoundingClientRect(); q.x = z.width ? z.left + z.width / 2 : -999; } this.lettres = [...this.tete.querySelectorAll<HTMLElement>('.nl')].map((e) => { const z = e.getBoundingClientRect(); return { e, x: z.left + z.width / 2 }; }); }
    const h = dt / 2, tire = Math.max(-46, Math.min(46, ds)), sur = this.py < 150;
    for (const [k, q] of this.niches.entries()) { const but = k === this.vise && !this.ouvert && q.x > 0 ? 176 : 0; for (let s = 0; s < 2; s++) { q.v += (210 * (but - q.h) - 19 * q.v) * h; q.h += q.v * h; } }
    if (this.qx > -900 && sur) { const i = Math.round(this.px / PAS), y0 = Y[Math.max(0, Math.min(n - 1, i))] || this.base, a = this.qy - y0, b = this.py - y0; if (a * b < 0) this.pince(this.px, Math.max(-520, Math.min(520, (this.py - this.qy) * 24))); else if (Math.abs(b) < 26) this.pince(this.px, (this.px - this.qx) * 0.5 + (this.py - this.qy) * 5); }
    const pas = dt / 4, but = this.ouvert ? innerHeight + 30 - this.base : 0;
    for (let s = 0; s < 4; s++) {
      for (let i = 0; i < n; i++) { const x = i * PAS / L; v[i] += (5200 * (u[Math.max(0, i - 1)] + u[Math.min(n - 1, i + 1)] - 2 * u[i]) - 150 * u[i] - 5.4 * v[i] - tire * 26 * Math.sin(x * Math.PI)) * pas; rv[i] += ((58 + 92 * Math.abs(x - 0.5)) * (but - r[i]) - 12.5 * rv[i]) * pas; }
      for (let i = 0; i < n; i++) { u[i] = Math.max(-40, Math.min(60, u[i] + v[i] * pas)); r[i] += rv[i] * pas; }
    }
    for (let i = 0; i < n; i++) Y[i] = this.profil(i * PAS) + u[i] + r[i];
    // la médaille : un pendule, et un tour sur elle-même quand on la frôle
    const dm = Math.hypot(this.px - this.cx, this.py - 40); if (dm < 90 && this.qx > -900) { this.va += (this.px - this.qx) * 0.05; this.vl += (this.px - this.qx) * 0.16; }
    this.va += (-70 * Math.sin(this.ang) - 2.1 * this.va + tire * 0.10 * Math.sin(this.t * 7)) * dt; this.ang += this.va * dt; this.vl += (-26 * (this.lacet - (sur ? Math.max(-0.7, Math.min(0.7, (this.px - this.cx) / 420)) : 0.22 * Math.sin(this.t * 0.8))) - 3.2 * this.vl) * dt; this.lacet += this.vl * dt;
    const k = Math.max(0, Math.min(15, Math.round((this.lacet / 1.05 + 1) * 7.5))); this.medaille.style.setProperty('--fx', `${(k % 4) * 33.333}%`); this.medaille.style.setProperty('--fy', `${(k >> 2) * 33.333}%`); this.medaille.style.setProperty('--an', `${this.ang.toFixed(4)}rad`); const im = Math.min(n - 1, Math.max(0, Math.round(this.cx / PAS))); this.tete.style.setProperty('--tombe', `${(u[im] * 0.6 + (this.ouvert ? 0 : Math.min(0, r[im]))).toFixed(1)}px`);
    for (const l of this.lettres) l.e.style.setProperty('--p', sur ? Math.max(0, 1 - Math.hypot(l.x - this.px, (this.py - 30) * 0.7) / 90).toFixed(2) : '0');
    for (const [i, q] of this.niches.entries()) { q.el.style.setProperty('--o', Math.min(1, Math.max(0, (q.h - 60) / 90)).toFixed(3)); if (q.obj && q.h > 4) { q.tour += dt * (2.2 + (i === this.vise ? Math.max(-7, Math.min(7, (this.px - q.x) / 12)) : 0)); const f = q.obj.classList.contains('o-embleme') ? 7.4 + 7 * Math.sin(q.tour * 0.35) : ((q.tour % 16) + 16) % 16, a = Math.floor(f), b = (a + 1) % 16; q.obj.style.setProperty('--a', `${(a % 4) * 33.333}% ${(a >> 2) * 33.333}%`); q.obj.style.setProperty('--b', `${(b % 4) * 33.333}% ${(b >> 2) * 33.333}%`); q.obj.style.setProperty('--f', lisse(0.2, 0.8, f - a).toFixed(3)); } }
    this.qx = this.px; this.qy = this.py; this.dessine();
  };
  private chemin(dy: number) { const { c, Y, n } = this; c.moveTo(0, Y[0] + dy); for (let i = 1; i < n; i++) c.lineTo(i * PAS, Y[i] + dy); }
  private dessine() {
    const { c, L, H, Y, n, t } = this, page = Math.max(1, document.documentElement.scrollHeight - innerHeight), but = Math.min(1, Math.max(0, scrollY / page)); this.prog += (but - this.prog) * 0.16; c.clearRect(0, 0, L, H);
    c.save(); c.beginPath(); c.moveTo(0, -80); this.chemin(0); c.lineTo(L, -80); c.closePath(); c.shadowColor = '#01041aaa'; c.shadowBlur = 26; c.shadowOffsetY = 8; const g = c.createLinearGradient(0, 0, 0, this.ouvert ? H : this.base + 190); g.addColorStop(0, '#040a2b'); g.addColorStop(0.32, '#081650'); g.addColorStop(1, '#0d2478'); c.globalAlpha = 0.955; c.fillStyle = g; c.fill(); c.globalAlpha = 1; c.shadowColor = 'transparent'; c.clip();
    // la laque prend la lumière du curseur, et un reflet passe
    const l = (x: number, y: number, R: number, k: string) => { const q = c.createRadialGradient(x, y, 0, x, y, R); q.addColorStop(0, k); q.addColorStop(1, '#0000'); c.fillStyle = q; c.fillRect(x - R, y - R, R * 2, R * 2); };
    c.globalCompositeOperation = 'lighter'; if (this.py < 340) { l(this.px, this.py, 210, '#f0c06038'); l(this.px, this.py, 70, '#ffe6ae30'); } l(((t * 90) % (L + 600)) - 300, 20, 240, '#3a62ff26'); c.restore();
    // le fil d'or : halo, fil, second filet, partie parcourue
    const x = this.prog * L, eclat = c.createLinearGradient(0, 0, L, 0), m = Math.min(0.999, Math.max(0.001, this.py < 340 ? this.px / L : ((t * 0.09) % 1.2) - 0.1)); eclat.addColorStop(0, '#c98a2c'); eclat.addColorStop(Math.max(0, m - 0.14), '#d79a38'); eclat.addColorStop(m, '#fff6dc'); eclat.addColorStop(Math.min(1, m + 0.14), '#d79a38'); eclat.addColorStop(1, '#c98a2c');
    c.lineJoin = 'round'; c.strokeStyle = '#f0c06030'; c.lineWidth = 9; c.beginPath(); this.chemin(0); c.stroke(); c.strokeStyle = eclat; c.lineWidth = 2; c.beginPath(); this.chemin(0); c.stroke(); c.globalAlpha = 0.34; c.lineWidth = 1; c.beginPath(); this.chemin(-7); c.stroke(); c.globalAlpha = 1;
    c.save(); c.beginPath(); c.rect(0, 0, x, H); c.clip(); c.strokeStyle = '#ffe6ae'; c.lineWidth = 3; c.beginPath(); this.chemin(0); c.stroke(); c.restore();
    if (this.moto.naturalWidth && !this.ouvert) {
      const i = Math.min(n - 2, Math.max(1, Math.round(x / PAS))), a = Math.atan2(Y[Math.min(n - 1, i + 2)] - Y[Math.max(0, i - 2)], PAS * 4), h = this.base > 60 ? 27 : 23, w = (h * this.moto.naturalWidth) / this.moto.naturalHeight; c.save(); c.translate(Math.max(w * 0.5, Math.min(L - w * 0.5, x)), Y[i]); c.rotate(Math.max(-0.7, Math.min(0.7, a))); c.scale(this.sens, 1);
      const f = c.createLinearGradient(w * 0.42, 0, w * 0.42 + 110, 0); f.addColorStop(0, '#fff3d0cc'); f.addColorStop(1, '#fff3d000'); c.fillStyle = f; c.beginPath(); c.moveTo(w * 0.42, -h * 0.6); c.lineTo(w * 0.42 + 110, -h * 1.15); c.lineTo(w * 0.42 + 110, h * 0.1); c.closePath(); c.fill(); c.drawImage(this.moto, -w / 2, -h + 1 + Math.sin(t * 40) * 0.25, w, h); c.restore();
    }
  }
  ferme() { cancelAnimationFrame(this.id); removeEventListener('resize', this.taille); removeEventListener('pointermove', this.bouge); }
}
