import * as THREE from 'three';
import { ARC, CIEL, enfilade } from './arcade';
import { reflets, SOL_F, SOL_V, solVide } from './arrivee';
import { Tirage } from './image';
import { serre, texBruit, versDt } from './outils';

/** Ce que chaque scène reçoit à chaque image : x et y de -1 à 1 (curseur adouci), hov et vu de 0 à 1, âge depuis l'entrée à l'écran. */
export interface Etat { t: number; dt: number; age: number; hov: number; x: number; y: number; l: number; h: number }
export interface Vue { scene: THREE.Scene; cam: THREE.PerspectiveCamera; sol?: THREE.Mesh; solU?: Record<string, THREE.IUniform>; attend?: { image: unknown }[]; decal?: [number, number]; monte?(): void; maj(e: Etat): void; regle?(o: Record<string, unknown>): void; clic?(e: Etat): void; tire?(dx: number): void; photo?: THREE.PerspectiveCamera | null; cache?: THREE.Object3D[] }
export type Fabrique = (a: Atelier) => Vue;
interface Place { el: HTMLElement; toile: HTMLCanvasElement; ctx: CanvasRenderingContext2D; fab: Fabrique; vue?: Vue; pret: boolean; proche: boolean; vu: boolean; dedans: boolean; cx: number; cy: number; e: Etat; aFaire: Record<string, unknown>; pas: number; px: number; pz: number; tir?: Tirage; mir?: THREE.WebGLRenderTarget; w: number; h: number }
const mirCam = new THREE.PerspectiveCamera(), av = new THREE.Vector3();

/** Un seul moteur 3D pour toutes les rubriques. Il dessine chaque scène visible, puis la dépose dans le cadre de sa rubrique : rien ne glisse au défilement. */
export class Atelier {
  r: THREE.WebGLRenderer; env: THREE.Texture; faible = matchMedia('(hover: none)').matches || innerWidth < 760; pause = false; essai = location.search.includes('essai');
  private places = new Set<Place>(); private boucle = 0; private avant = 0; private t = 0; private ratio: number; private lent = 0.016; private W = 4; private H = 4; private io: IntersectionObserver;
  constructor() {
    this.r = new THREE.WebGLRenderer({ antialias: false, alpha: false, powerPreference: 'high-performance' }); this.r.toneMapping = THREE.NoToneMapping; this.r.setPixelRatio(1); this.r.setClearColor('#02040f'); this.env = reflets(this.r); this.ratio = Math.min(devicePixelRatio || 1, this.faible ? 1.5 : 1.6);
    this.io = new IntersectionObserver((l) => { for (const x of l) { const p = [...this.places].find((q) => q.el === x.target); if (!p) continue; p.proche = x.isIntersecting; if (!p.proche && p.tir) { p.tir.ferme(); p.mir!.dispose(); p.tir = p.mir = undefined; } } this.reveille(); }, { rootMargin: '30% 0px' });
    if (this.essai) (window as unknown as { atelier: Atelier }).atelier = this;
  }
  private reveille() { if (!this.boucle && [...this.places].some((p) => p.proche)) { this.avant = performance.now(); this.boucle = requestAnimationFrame(this.image); } }
  ajoute(el: HTMLElement, toile: HTMLCanvasElement, fab: Fabrique, ecoute: HTMLElement) {
    const p: Place = { el, toile, ctx: toile.getContext('2d', { alpha: false })!, fab, pret: false, proche: false, vu: false, dedans: false, cx: 0, cy: 0, aFaire: {}, pas: 0, px: 0, pz: 0, w: 0, h: 0, e: { t: 0, dt: 0, age: 0, hov: 0, x: 0, y: 0, l: 1, h: 1 } }; let prise = -1;
    const lit = (v: PointerEvent | MouseEvent) => { const b = el.getBoundingClientRect(); p.cx = serre(((v.clientX - b.left) / b.width) * 2 - 1, -1.2, 1.2); p.cy = serre(1 - ((v.clientY - b.top) / b.height) * 2, -1.2, 1.2); };
    const bouge = (v: PointerEvent) => { lit(v); p.dedans = true; if (prise >= 0) { p.vue?.tire?.(v.clientX - prise); prise = v.clientX; } }, sort = () => { p.dedans = false; prise = -1; }, bas = (v: PointerEvent) => { if (!(v.target as HTMLElement).closest('button,a,input')) prise = v.clientX; }, haut = () => { prise = -1; }, clic = (v: MouseEvent) => { if ((v.target as HTMLElement).closest('button,a,input,label')) return; lit(v); p.vue?.clic?.({ ...p.e, x: p.cx, y: p.cy }); };
    const l: [string, EventListener][] = [['pointermove', bouge as EventListener], ['pointerleave', sort], ['pointercancel', sort], ['pointerdown', bas as EventListener], ['pointerup', haut], ['click', clic as EventListener]]; for (const [n, f] of l) ecoute.addEventListener(n, f); this.places.add(p); this.io.observe(el);
    return { regle: (o: Record<string, unknown>) => { Object.assign(p.aFaire, o); p.vue?.regle?.(o); }, enleve: () => { for (const [n, f] of l) ecoute.removeEventListener(n, f); this.io.unobserve(el); p.tir?.ferme(); p.mir?.dispose(); this.places.delete(p); } };
  }
  private image = (ms: number) => {
    const actives = [...this.places].filter((p) => p.proche); if (!actives.length) { this.boucle = 0; return; } this.boucle = requestAnimationFrame(this.image);
    const brut = (ms - this.avant) / 1000; this.avant = ms; if (this.pause || brut <= 0) return; this.avance(Math.min(0.05, brut), actives); if (this.essai) return;
    for (const p of actives) if (p.pret && this.dansEcran(p)) { this.tire(p); this.cliche(p); }
    if (brut < 0.4) { this.lent = versDt(this.lent, brut, 1, Math.min(brut, 0.1)); if (this.lent > 0.027 && this.ratio > 0.6) { this.ratio *= 0.84; this.lent = 0.014; } }
  };
  private dansEcran(p: Place) { const b = p.el.getBoundingClientRect(); return b.bottom > 0 && b.top < innerHeight && b.width > 2; }
  private avance(dt: number, l: Place[]) {
    this.t += dt; let neuve = false;
    for (const p of l) {
      if (!p.vue) { if (neuve) continue; neuve = true; p.vue = p.fab(this); }
      if (!p.pret) { if (p.vue.attend?.some((m) => !m.image) || p.tir) continue; p.vue.monte?.(); p.vue.regle?.(p.aFaire); this.cadre(p); this.r.setRenderTarget(p.tir!.brut); const va = () => { p.pret = true; p.el.dataset.pret = '1'; }; this.r.compileAsync(p.vue.scene, p.vue.cam).then(va, va); this.r.setRenderTarget(null); continue; }
      const b = p.el.getBoundingClientRect(), e = p.e, tact = this.faible && Math.abs(b.top + b.height / 2 - innerHeight / 2) < innerHeight * 0.22, actif = p.dedans || tact;
      if (!p.vu && b.top < innerHeight * 0.78 && b.bottom > innerHeight * 0.2) p.vu = true; if (p.vu) e.age += dt; e.t = this.t; e.dt = dt; e.l = b.width || 1; e.h = b.height || 1;
      e.hov = versDt(e.hov, actif ? 1 : 0, actif ? 3.4 : 2, dt); e.x = versDt(e.x, p.dedans ? p.cx : 0.42 * Math.sin(this.t * 0.31), p.dedans ? 3.2 : 1, dt); e.y = versDt(e.y, p.dedans ? p.cy : 0.25 * Math.sin(this.t * 0.23 + 1), p.dedans ? 3.2 : 1, dt); p.vue.cam.aspect = e.l / e.h; if (p.dedans && p.vue.solU) this.onde(p); p.vue.maj(e);
    }
  }
  /** Le curseur touche le sol : une onde part de là et trouble les reflets. */
  private onde(p: Place) {
    const v = p.vue!, c = v.cam; av.set(p.cx, p.cy, 0.5).unproject(c).sub(c.position); if (av.y > -0.02) return; const k = -c.position.y / av.y; if (!(k > 0 && av.length() * k < 32)) return; const x = c.position.x + av.x * k, z = c.position.z + av.z * k, d = Math.hypot(x - p.px, z - p.pz); if (d < 0.55) return;
    p.px = x; p.pz = z; (v.solU!.uRo.value as THREE.Vector4[])[p.pas++ % 6].set(x, z, this.t, Math.min(1, 0.45 + d * 0.3));
  }
  /** Une scène peut demander une photo prise d'ailleurs : elle est tirée sur papier et envoyée à la page. */
  private cliche(p: Place) {
    const v = p.vue!, c = v.photo; if (!c) return; v.photo = null; const cam = v.cam, d = v.decal; v.cam = c; v.decal = undefined; c.aspect = p.w / p.h; v.cache?.forEach((o) => { o.visible = false; }); const f = document.createElement('canvas'); f.width = 540; f.height = 360; const x = f.getContext('2d', { alpha: false })!; x.imageSmoothingQuality = 'high'; this.tire(p, x); v.cache?.forEach((o) => { o.visible = true; }); v.cam = cam; v.decal = d; p.el.dispatchEvent(new CustomEvent('photo', { bubbles: true, detail: f }));
  }
  private cadre(p: Place) {
    const b = p.el.getBoundingClientRect(), k = this.ratio * Math.min(1, Math.sqrt(1.9e6 / (b.width * b.height * this.ratio * this.ratio))), w = Math.max(2, Math.round(b.width * k)), h = Math.max(2, Math.round(b.height * k)); if (!p.tir) { p.tir = new Tirage(this.r, this.faible ? 2 : 4); p.mir = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }); p.w = 0; }
    if (w !== p.w || h !== p.h) { p.w = w; p.h = h; p.tir.taille(w, h); p.mir!.setSize(Math.round(w * 0.5), Math.round(h * 0.5)); p.toile.width = w; p.toile.height = h; if (p.vue?.solU) p.vue.solU.uMip.value = Math.max(0.6, Math.log2((h * 0.5) / 260)); } if (w > this.W || h > this.H) { this.W = Math.max(w, this.W); this.H = Math.max(h, this.H); this.r.setSize(this.W, this.H, false); }
  }
  private tire(p: Place, papier?: CanvasRenderingContext2D) {
    this.cadre(p); const v = p.vue!, c = v.cam, r = this.r; c.updateProjectionMatrix(); const g = c.projectionMatrix.elements; g[8] += v.decal?.[0] ?? 0; g[9] += v.decal?.[1] ?? 0; c.projectionMatrixInverse.copy(c.projectionMatrix).invert(); c.updateMatrixWorld();
    if (v.sol && v.solU) {
      const m = mirCam, q = c.position; av.set(0, 0, -1).applyQuaternion(c.quaternion).add(q); m.position.set(q.x, -q.y, q.z); m.up.set(0, -1, 0); m.lookAt(av.x, -av.y, av.z); m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrix.elements[8] *= -1; m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); m.updateMatrixWorld();
      (v.solU.uM.value as THREE.Matrix4).set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse); v.solU.uG.value = p.mir!.texture; v.sol.visible = false; r.setRenderTarget(p.mir!); r.render(v.scene, m); v.sol.visible = true;
    }
    r.setRenderTarget(p.tir!.brut); r.render(v.scene, c); r.setViewport(0, 0, p.w, p.h); p.tir!.sort(this.t, serre(p.e.age / 0.5)); if (papier) { const k = Math.min(p.w / 3, p.h / 2), w = k * 3, h = k * 2; papier.drawImage(r.domElement, (p.w - w) / 2, this.H - p.h + (p.h - h) / 2, w, h, 0, 0, 540, 360); } else p.ctx.drawImage(r.domElement, 0, this.H - p.h, p.w, p.h, 0, 0, p.w, p.h);
  }
  /** Essais : fait passer le temps, puis dessine une fois ce qui est à l'écran. */
  saute(s: number) { const l = [...this.places].filter((p) => p.proche); for (let i = 0; i < s * 25; i++) this.avance(0.04, l); let n = 0; for (const p of l) if (p.pret && this.dansEcran(p)) { this.tire(p); this.cliche(p); n++; } return [n, l.filter((p) => !p.pret).length]; }
}

/** La salle : arcs éclairés, sol poli, nuit au fond. Chaque rubrique y pose autre chose et regarde d'ailleurs. */
export function salle(a: Atelier, z: number[], disque = -9) {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1.6, 0.1, 140), lit = new Float32Array(ARC.n), jour = { value: 0 }, curs = { value: new THREE.Vector3(0, 1.4, 4) }, cursL = { value: new THREE.Vector3() }, c = { uJour: jour, uLit: { value: lit }, uC: curs, uCl: cursL }, zs = Float32Array.from({ length: ARC.n }, (_, i) => z[i] ?? -400);
  scene.environment = a.env; const arcs = enfilade(c, z); scene.add(arcs, new THREE.Mesh(new THREE.SphereGeometry(90, 32, 20), new THREE.ShaderMaterial({ uniforms: c, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 v; uniform float uJour; ${CIEL} void main(){ gl_FragColor=vec4(nuit(normalize(v)),1.); }` })));
  const solU: Record<string, THREE.IUniform> = { ...solVide(), ...c, uDisc: { value: disque }, uG: { value: null }, uN: { value: texBruit() }, uZ: { value: zs }, uT: { value: 0 }, uMip: { value: 1 }, uM: { value: new THREE.Matrix4() } }, sol = new THREE.Mesh(new THREE.PlaneGeometry(100, 100), new THREE.ShaderMaterial({ uniforms: solU, vertexShader: SOL_V, fragmentShader: SOL_F })); sol.rotation.x = -Math.PI / 2; sol.position.z = -14; scene.add(sol);
  /** Les lampes s'allument du fond vers l'avant ; `f` : force de chaque arc. */
  const allume = (e: Etat, f: (i: number) => number = () => 1) => { const n = z.length; for (let i = 0; i < n; i++) { const k = serre((e.age - 0.1 - (n - 1 - i) * 0.16) / 0.9); lit[i] = k * k * (3 - 2 * k) * f(i) * (0.96 + 0.04 * Math.sin(e.t * 0.9 + i * 1.7)); } jour.value = serre(e.age / 1.3); solU.uT.value = e.t; scene.environmentIntensity = 0.12 + 0.88 * serre((e.age - 0.2) / 1.4); scene.environmentRotation.y = e.x * 0.22; curs.value.set(e.x * 3.6, 1.6 + e.y * 1.3, cam.position.z - 6); const k = 0.1 + 0.42 * e.hov; cursL.value.set(k, k * 0.8, k * 0.52); };
  return { scene, cam, lit, sol, solU, allume, decal: [0, 0] as [number, number], om: solU.uOm.value as THREE.Vector4[], la: solU.uLa.value as THREE.Vector4[], lc: solU.uLc.value as THREE.Vector3[] };
}
