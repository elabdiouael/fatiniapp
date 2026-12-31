import * as THREE from 'three';
import { salle, type Atelier, type Etat, type Vue } from './atelier';
import { artifice, ecriture, etincelles, flamme, ruban } from './feu';
import { modele } from './modeles';
import { moto } from './motos';
import { mele, serre, texBruit, versDt } from './outils';
import { blanc, doux, phare, portrait } from './rubriques';

/** Les effets : une salle, quatre places. Le ciel où s'écrit un mot, l'allée entre les flammes, la voûte d'étincelles, le rond de fumée des motos. La caméra marche de l'une à l'autre. */
type P3 = [number, number, number]; interface Oeil { c: P3; v: P3; f: number; fp: number; d: [number, number] }
const YEUX: Record<string, Oeil> = {
  feu: { c: [0, 1.25, 21], v: [0, 5.3, -4], f: 36, fp: 54, d: [-0.3, 0] },
  flammes: { c: [0, 1.15, 10.4], v: [0, 2.1, -6], f: 38, fp: 52, d: [-0.36, -0.12] },
  etincelles: { c: [0, 1.5, 11], v: [0, 2.3, -5], f: 42, fp: 52, d: [-0.3, -0.1] },
  fumigenes: { c: [0, 3.5, 12.2], v: [0, 1.0, -1], f: 36, fp: 50, d: [-0.34, -0.3] },
};
const CX = 0, CZ = 1.7, RAY = 2.9, TOUR = 0.78;
export function spectacle(a: Atelier): Vue {
  const s = salle(a, [-3.2, -8.2, -13.2, -18.2]), rangs = [1.9, -0.9, -4.4, -7.4, -10.4], fl = rangs.flatMap((z, i) => [-1.7, 1.7].map((x, j) => { const f = flamme(i * 2.3 + j * 5.1, 2.7); f.m.position.set(x, 0, z); s.scene.add(f.m); return { f, z, x, i }; }));
  const pl: [number, number, number][] = [4, 1.4, -1.2, -5, -9].flatMap((z) => [[-2.05, z, 1.45], [2.05, z, -1.45]] as [number, number, number][]), et = etincelles(pl, a.faible ? 480 : 1000), ar = artifice(6, a.faible ? 170 : 340, 12), ec = ecriture(a.faible ? 3000 : 6200, [0, 10.9, -10]), fu = ruban(a.faible ? 110 : 170, [CX, CZ], RAY, TOUR); s.scene.add(et.p, ar.p, ec.p, fu.p);
  const mo = modele('moto-l'), feu = phare(), motos: THREE.Object3D[] = [], k: Record<string, number> = { feu: 0, flammes: 0, etincelles: 0, fumigenes: 0 }, o = { c: new THREE.Vector3(...YEUX.feu.c), v: new THREE.Vector3(...YEUX.feu.v), f: 36, fp: 54, d: [-0.3, 0] }; let actif = 'feu', coup = 0, teinte = '#ff5f84', vent = 0; const tc = new THREE.Color(), av = new THREE.Vector3();
  return { ...s, attend: [mo], monte() { for (const t of ['custom', 'racer'] as const) { const m = moto(t, mo, feu); m.rotation.order = 'YXZ'; s.scene.add(m); motos.push(m); } },
    regle(r) { if (typeof r.effet === 'string') { actif = r.effet; coup = 1; } if (typeof r.couleur === 'string') { teinte = r.couleur; fu.couleur(teinte); } if (typeof r.mot === 'string') ec.ecrit(r.mot); },
    clic(e) { coup = 1; if (actif === 'feu') { av.set(e.x, e.y, 0.5).unproject(s.cam).sub(s.cam.position); const q = (-13 - s.cam.position.z) / av.z; ar.lance(s.cam.position.x + av.x * q, Math.max(3, s.cam.position.y + av.y * q), -13, e.t); } },
    maj(e: Etat) {
      const h = e.hov, p = portrait(e), d = doux((e.age - 0.5) / 0.8), y = YEUX[actif]; coup *= Math.exp(-e.dt * 1.1); for (const q in k) k[q] = versDt(k[q], q === actif ? d : 0, q === actif ? 1.5 : 3.2, e.dt);
      const pas = 1 - Math.exp(-e.dt * 1.9); o.c.lerp(av.set(...y.c), pas); o.v.lerp(av.set(...y.v), pas); o.f += (y.f - o.f) * pas; o.fp += (y.fp - o.fp) * pas; o.d[0] += (y.d[0] - o.d[0]) * pas; o.d[1] += (y.d[1] - o.d[1]) * pas; const marche = k.etincelles * (0.5 - 0.5 * Math.cos(e.t * 0.22)) * 3.4;
      s.cam.fov = mele(o.f, o.fp, p); s.cam.position.set(o.c.x + e.x * mele(0.75, 2.2, k.feu), o.c.y + e.y * 0.35, o.c.z - marche); s.cam.lookAt(o.v.x + e.x * 0.3, o.v.y, o.v.z); s.decal[0] = mele(o.d[0], 0, p); s.decal[1] = mele(o.d[1], 0, p);
      // le ciel
      av.set(e.x, e.y, 0.5).unproject(s.cam).sub(s.cam.position); const q = (-10 - s.cam.position.z) / av.z; ec.u.uC.value.set(s.cam.position.x + av.x * q, s.cam.position.y + av.y * q, versDt(ec.u.uC.value.z, h * k.feu, 4, e.dt)); ec.u.uE.value = mele(1.28, 0.74, p); ec.force(k.feu, e.t, e.h);
      ar.force(k.feu * 0.9, e.t, e.h, (r) => [(r() < 0.5 ? -1 : 1) * mele(8.5 + r() * 5, 4 + r() * 2.5, p), 7 + r() * 6, -15 - r() * 5]); const eclat = (ar.eclat(e.t) * 0.7 + ec.eclat(e.t)) * (k.feu > 0.02 ? 1 : 0);
      // l'allée de feu : la vague part du fond et vient vers vous ; le curseur l'appelle
      let chaud = 0; const cz = mele(4.5, -9.5, (e.y + 1) / 2); fl.forEach((x) => { const v = Math.max(0, Math.sin(e.t * 2.5 + x.z * 0.52 + (x.x > 0 ? 0.5 : 0))) ** 2, pres = Math.exp(-((x.z - cz) ** 2) * 0.09) * serre(1 + e.x * Math.sign(x.x) * 0.9) * h, z = (0.24 + 0.4 * v + 0.36 * pres + coup * 0.35) * k.flammes; x.f.force(z, e.t); chaud += z / 10; });
      et.force(k.etincelles * (1.72 + 0.16 * Math.sin(e.t * 1.3) + coup * 0.25), e.t, e.h, e.x * 0.9 * h); tc.set(teinte);
      // le rond de fumée
      vent = versDt(vent, e.x * h, 1.2, e.dt); fu.force(k.fumigenes, e.t, e.h, texBruit(), vent); blanc(feu, k.fumigenes * 4.2); motos.forEach((m, i) => { const t = TOUR * e.t + i * Math.PI, c = Math.cos(t), n = Math.sin(t); m.visible = k.fumigenes > 0.03; m.position.set(CX + c * RAY, 0, CZ + n * RAY); m.rotation.set(0, -t, 0.27); s.om[i].set(m.position.x, m.position.z, -t, m.visible ? k.fumigenes : -1); });
      for (let i = 0; i < 6; i++) { const f = k.flammes, z = k.etincelles, u = k.fumigenes, g = i % 2 ? 1 : -1, r = Math.floor(i / 2); if (u > 0.3) { const t = TOUR * (e.t - 0.5 - r * 0.75) + (i % 2) * Math.PI; s.la[i].set(CX + Math.cos(t) * RAY, CZ + Math.sin(t) * RAY, u * (0.75 - r * 0.2), 0.5); } else s.la[i].set(g * 1.75, [3.4, -0.6, -5][r], f * chaud * 3.6 + z * 0.8 + eclat * 0.3, mele(0.5, 0.05, serre(eclat))); s.lc[i].set(1, mele(serre(0.5 * f + 0.8 * z + 0.78 * k.feu), tc.g, u), mele(serre(0.16 * f + 0.55 * z + 0.5 * k.feu), tc.b, u)); if (u > 0.3) s.lc[i].x = tc.r; }
      s.allume(e, (i) => 0.4 + chaud * (i ? 1.2 : 1.6) + k.etincelles * 0.25 + eclat * 0.2 + k.fumigenes * 0.12);
    } };
}
