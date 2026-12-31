import * as THREE from 'three';
import { habille } from './arrivee';
import { salle, type Atelier, type Etat, type Vue } from './atelier';
import { artifice, etincelles, flamme } from './feu';
import { modele } from './modeles';
import { moto, type TypeMoto } from './motos';
import { mele, serre, texBruit, versDt } from './outils';

export const doux = (x: number) => { x = serre(x); return x * x * (3 - 2 * x); }; export const phare = () => new THREE.MeshBasicMaterial({ color: '#111' }), blanc = (m: THREE.MeshBasicMaterial, f: number) => m.color.setRGB(0.06 + f, 0.06 + f * 0.88, 0.07 + f * 0.68); export const portrait = (e: Etat) => serre((1.25 - e.l / e.h) / 0.6);

/** Un pack : une alcôve sous un arc. La scène arrive du fond, vit doucement, puis s'avance vers le curseur. */
export const alcove = (q: 'nour' | 'signature' | 'sultan') => (a: Atelier): Vue => {
  const s = salle(a, [0, -5.6, -10.4, -15.2]), mo = modele(a.faible || q !== 'nour' ? 'moto-l' : 'moto'), au = modele('auto-phantom'), feu = phare(), feuA = Object.assign(phare(), { transparent: true, opacity: 0.62 }), g = new THREE.Group(), tours: THREE.Object3D[] = []; s.scene.add(g);
  const fl = q === 'nour' ? [] : [-1.95, 1.95].map((x, i) => { const f = flamme(i * 3.1 + 1, q === 'sultan' ? 2.5 : 3); f.m.position.set(x, 0, -1.3); s.scene.add(f.m); return f; }), et = q === 'nour' ? etincelles([[-1.3, 0.1], [1.3, 0.1]], 700) : null, ar = q === 'nour' ? null : artifice(4, a.faible ? 110 : 190, 10); if (et) s.scene.add(et.p); if (ar) s.scene.add(ar.p);
  const places: [number, number, number][] = q === 'nour' ? [[0, -0.7, 0.5]] : q === 'signature' ? [[-0.86, -1.6, 0.16], [0.86, -1.6, -0.16], [-0.95, -4.2, 0.1], [0.95, -4.2, -0.1]] : [[-1.2, -6.6, 0.06], [1.2, -6.6, -0.06]];
  return { ...s, attend: q === 'sultan' ? [mo, au] : [mo], monte() { const t: TypeMoto[] = q === 'nour' ? ['racer'] : q === 'signature' ? ['custom', 'custom', 'sport', 'sport'] : ['custom', 'racer']; for (const [i, [x, z, r]] of places.entries()) { const c = moto(t[i], mo, feu); c.position.set(x, 0, z); c.rotation.y = r; g.add(c); tours.push(c); } if (q === 'sultan') { const v = habille(au, [feuA, new THREE.MeshBasicMaterial({ color: '#400' })], ['#c9c0ae', 0.55]); v.tout.position.z = -2.1; g.add(v.tout); tours.push(v.tout); } },
    maj(e) {
      const h = e.hov, k = doux((e.age - 0.25) / 1.8), recule = (1 - k) * -7; s.allume(e, (i) => (i ? 0.75 : 0.8 + 0.35 * h)); g.position.z = recule; const f = doux((e.age - 0.9) / 0.7); blanc(feu, f * (3.2 + 2.6 * h)); blanc(feuA, f * (1.5 + 0.7 * h));
      tours.forEach((t, i) => { if (q === 'sultan' && i < 2) { s.om[i].set(t.position.x, t.position.z + recule, t.rotation.y, f * 0.6); return; } const r = q === 'sultan' ? 0.5 * Math.cos(e.t * 0.2) : q === 'nour' ? 0.62 * Math.cos(e.t * 0.24) : places[i][2]; t.rotation.y = r * (1 - 0.7 * h) + e.x * 0.42 * h; if (q === 'sultan') { s.solU.uAuto.value = 0; for (let j = 0; j < 3; j++) { const d = (j - 1) * 1.5; s.om[4 + j].set(Math.sin(t.rotation.y) * d + (j - 1) * 0.02, -2.1 + recule + Math.cos(t.rotation.y) * d, t.rotation.y, j === 2 ? f : 0); } } else s.om[i].set(t.position.x, t.position.z + recule, t.rotation.y, f * (0.8 + 0.5 * h)); });
      fl.forEach((x, i) => { const w = 0.34 + 0.12 * Math.sin(e.t * 2.1 + i * 2) + h * (0.34 + 0.16 * Math.sin(e.t * 5.2 + i * 1.6)); const z = w * doux((e.age - 1.3) / 0.7); x.force(z, e.t); s.la[i].set(i ? 1.95 : -1.95, -1.3, z * 1.7, 0.55); }); if (et) { const z = (0.8 + 0.2 * h) * doux((e.age - 1.3) / 0.8); et.force(z, e.t, e.h); s.la[0].set(-1.3, 0.1, z * 0.7, 0.8); s.la[1].set(1.3, 0.1, z * 0.7, 0.8); s.lc[0].set(1, 0.8, 0.55); s.lc[1].set(1, 0.8, 0.55); }
      ar?.force(doux((e.age - 1.6) / 0.8) * (0.55 + 0.45 * h), e.t, e.h, (r) => [(r() - 0.5) * 9, 5.4 + r() * 2.6, -19 - r() * 5]);
      s.cam.fov = 31; s.cam.position.set(e.x * 1.5, 1.7 + e.y * 0.35, mele(17.4, 15.2, h)); s.cam.lookAt(e.x * 0.15, 3.0, -1);
    } };
};

/** Le cortège sort de l'enfilade, deux par deux. Le nombre choisi se voit : les motos avancent ou repartent dans la nuit. */
export function cortege(a: Atelier): Vue {
  const s = salle(a, [-0.8, -6, -11.2, -16.4, -21.6]), mo = modele('moto-l'), feu = phare(), l: { g: THREE.Object3D; k: number; q: TypeMoto; m: Record<TypeMoto, THREE.Object3D> }[] = [], T: TypeMoto[] = ['sport', 'custom', 'racer'], suite: TypeMoto[] = ['custom', 'racer', 'sport', 'custom', 'racer', 'sport', 'custom', 'racer', 'sport', 'sport']; let n = 10, veut = 'tout'; const place = (i: number) => ({ x: i % 2 ? 1.18 : -1.18, z: 2.7 - Math.floor(i / 2) * 3 - (i % 2 ? 1.1 : 0) });
  return { ...s, attend: [mo], regle(o) { if (typeof o.nombre === 'number') n = o.nombre; if (typeof o.type === 'string') veut = o.type; }, monte() { const f = Object.fromEntries(T.map((t) => [t, moto(t, mo, feu)])); for (let i = 0; i < 10; i++) { const g = new THREE.Group(), m = Object.fromEntries(T.map((t) => { const c = f[t].clone(); g.add(c); return [t, c]; })) as Record<TypeMoto, THREE.Object3D>; s.scene.add(g); l.push({ g, k: 0, q: suite[i], m }); } },
    maj(e) {
      const h = e.hov, p = portrait(e); s.allume(e, (i) => 0.8 + 0.25 * Math.exp(-((e.x * 2 + 2 - i) ** 2)) * h); blanc(feu, doux((e.age - 0.6) / 0.6) * (3.6 + 1.8 * h));
      l.forEach((m, i) => { const vq = veut === 'tout' ? suite[i] : (veut as TypeMoto); if (m.q !== vq && m.k < 0.06) m.q = vq; for (const t of T) m.m[t].visible = t === m.q; const la = e.age > 0.4 + i * 0.13 && i < n && m.q === vq; m.k = versDt(m.k, la ? 1 : 0, la ? 1.7 : 3.4, e.dt); const q = place(i), v = Math.exp(-(((e.x + 0.9) * 4 - i * 0.8) ** 2) * 0.35) * h * 0.42, z = q.z - (1 - doux(m.k)) * 11 + v; m.g.visible = m.k > 0.015; m.g.position.set(q.x, 0, z); m.g.rotation.y = (q.x > 0 ? -1 : 1) * 0.05 + Math.sin(e.t * 0.8 + i) * 0.006; s.om[i].set(q.x, z, m.g.rotation.y, m.k > 0.02 ? m.k * (0.8 + 0.5 * h) : -1); });
      s.cam.fov = mele(32, 42, p); s.cam.position.set(mele(-3.3, -1.7, p) + e.x * 1.5, 1.12 + e.y * 0.35, mele(10.2, 9.6, p)); s.cam.lookAt(mele(0.35, 0.1, p) + e.x * 0.25, 1.28, -5); s.decal[0] = mele(0.02, 0, p); s.decal[1] = mele(-0.3, -0.05, p);
    } };
}

/** Les voitures sur le plateau. On les fait tourner à la main ; changer de voiture éteint la salle une seconde. */
const LAQUES: Record<string, [string, number]> = { maybach: ['#050608', 0.4], phantom: ['#cbc3b2', 0.5], range: ['#d4d3d0', 0.25], sl300: ['#a98f63', 0.85] };
export function plateau(a: Atelier): Vue {
  const s = salle(a, [-4.1, -8.6, -13.1, -17.6], 3.51), feu = Object.assign(phare(), { transparent: true, opacity: 0.7 }), rouge = new THREE.MeshBasicMaterial({ color: '#600' }), tour = new THREE.Group(), faites = new Map<string, THREE.Object3D>(); s.scene.add(tour); let veut = 'maybach', la = '', noir = 1, main = 0, vit = 0, ang = -0.7;
  return { ...s, attend: [modele('auto-maybach')], regle(o) { if (typeof o.auto === 'string') { veut = o.auto; modele(`auto-${veut}`); } }, tire(dx) { main += dx * 0.007; vit = dx * 0.2; },
    maj(e) {
      const h = e.hov, p = portrait(e), m = modele(`auto-${veut}`); noir = versDt(noir, la === veut ? 0 : 1, la === veut ? 1.8 : 6, e.dt); if (la !== veut && noir > 0.94 && m.image) { if (!faites.has(veut)) { const v = habille(m, [feu, rouge], LAQUES[veut]); faites.set(veut, v.tout); tour.add(v.tout); } faites.forEach((v, n) => { v.visible = n === veut; }); la = veut; ang = -1.15; }
      vit *= Math.exp(-e.dt * 2.5); main += vit * e.dt; ang = versDt(ang, -0.62 + 0.34 * Math.sin(e.t * 0.17), 1.1, e.dt); const r = ang + main + e.x * 0.18 * h, j = 1 - doux(noir); tour.rotation.y = r; s.solU.uA.value = r; s.solU.uAuto.value = 1; s.allume(e, (i) => (i ? 0.55 : 1) * (0.12 + 0.88 * j)); s.scene.environmentIntensity *= (0.1 + 0.9 * j) * 1.25; const f = doux((j - 0.55) / 0.45) * doux((e.age - 1) / 0.6); blanc(feu, f * (1.9 + 0.8 * h)); s.solU.uFeu.value = f;
      s.cam.fov = mele(30, 44, p); s.cam.position.set(e.x * 1.1 + mele(1.4, 0, p), 1.3 + e.y * 0.4, mele(11.2, 11.6, p) - h * 0.5); s.cam.lookAt(0, mele(1.15, 1.2, p), 0); s.decal[0] = mele(0.22, 0, p); s.decal[1] = mele(-0.3, 0.02, p);
    } };
}

/** La lune du jour choisi, à sa vraie phase. */
export function lune(): Vue {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 20), u = { uN: { value: texBruit() }, uP: { value: 0.5 }, uX: { value: 0 }, uV: { value: 0 } }; let p = 0.5; scene.background = null;
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vN,vO; void main(){ vN=normalize(mat3(modelMatrix)*normal); vO=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vN,vO; uniform sampler2D uN; uniform float uP,uV; float b(vec2 q){ return texture2D(uN,q/128.).x; } float f(vec2 q){ return b(q)*.5+b(q*2.1+3.)*.28+b(q*4.3+9.)*.22; } void main(){ float a=uP*6.2831853; vec3 l=vec3(sin(a),0.,-cos(a)); vec2 q=vO.xy*7.+vO.z*3.; float n=f(q*1.6), mer=smoothstep(.40,.64,f(vO.xy*3.+20.)); vec3 g=normalize(vN+vec3(f(q*1.6+vec2(.6,0.))-n,f(q*1.6+vec2(0.,.6))-n,0.)*.9); float d=smoothstep(-.06,.5,dot(g,l)); vec3 c=mix(vec3(1.,.95,.84),vec3(.62,.60,.60),mer*.75)*(.62+.6*n); gl_FragColor=vec4((c*d*1.25+vec3(.010,.018,.055)*(.6+.8*n))*uV,1.); }' })); scene.add(m);
  return { scene, cam, regle(o) { if (typeof o.phase === 'number') p = o.phase; }, maj(e) { const d = ((p - u.uP.value + 1.5) % 1) - 0.5; u.uP.value = (u.uP.value + d * (1 - Math.exp(-3 * e.dt)) + 1) % 1; u.uV.value = doux(e.age / 1.2); m.rotation.set(-e.y * 0.25 * e.hov, e.x * 0.3 * e.hov, 0); cam.position.set(0, 0, 5.78); cam.lookAt(0, 0, 0); } };
}
