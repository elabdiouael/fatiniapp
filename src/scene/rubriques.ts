import * as THREE from 'three';
import { habille, motoNue } from './arrivee';
import { salle, type Atelier, type Etat, type Vue } from './atelier';
import { artifice, etincelles, flamme, fumee } from './feu';
import { gemmes, habits, modele, objet } from './modeles';
import { mele, serre, texBruit, versDt } from './outils';

const doux = (x: number) => { x = serre(x); return x * x * (3 - 2 * x); }, phare = () => new THREE.MeshBasicMaterial({ color: '#111' }), blanc = (m: THREE.MeshBasicMaterial, f: number) => m.color.setRGB(0.06 + f, 0.06 + f * 0.88, 0.07 + f * 0.68), portrait = (e: Etat) => serre((1.25 - e.l / e.h) / 0.6);

/** Un pack : une alcôve sous un arc. La scène arrive du fond, vit doucement, puis s'avance vers le curseur. */
export const alcove = (q: 'nour' | 'signature' | 'sultan') => (a: Atelier): Vue => {
  const s = salle(a, [0, -5.6, -10.4, -15.2]), mo = modele(a.faible || q !== 'nour' ? 'moto-l' : 'moto'), au = modele('auto-phantom'), feu = phare(), feuA = Object.assign(phare(), { transparent: true, opacity: 0.62 }), g = new THREE.Group(), tours: THREE.Object3D[] = []; s.scene.add(g);
  const fl = q === 'nour' ? [] : [-1.95, 1.95].map((x, i) => { const f = flamme(i * 3.1 + 1, q === 'sultan' ? 2.5 : 3); f.m.position.set(x, 0, -1.3); s.scene.add(f.m); return f; }), et = q === 'nour' ? etincelles([[-1.3, 0.1], [1.3, 0.1]], 700) : null, ar = q === 'nour' ? null : artifice(4, a.faible ? 110 : 190, 10); if (et) s.scene.add(et.p); if (ar) s.scene.add(ar.p);
  const places: [number, number, number][] = q === 'nour' ? [[0, -0.7, 0.5]] : q === 'signature' ? [[-0.86, -1.6, 0.16], [0.86, -1.6, -0.16], [-0.95, -4.2, 0.1], [0.95, -4.2, -0.1]] : [[-1.2, -6.6, 0.06], [1.2, -6.6, -0.06]];
  return { ...s, attend: q === 'sultan' ? [mo, au] : [mo], monte() { const m = motoNue(mo, feu); for (const [x, z, r] of places) { const c = m.clone(); c.position.set(x, 0, z); c.rotation.y = r; g.add(c); tours.push(c); } if (q === 'sultan') { const v = habille(au, [feuA, new THREE.MeshBasicMaterial({ color: '#400' })], ['#c9c0ae', 0.55]); v.tout.position.z = -2.1; g.add(v.tout); tours.push(v.tout); } },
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
  const s = salle(a, [-0.8, -6, -11.2, -16.4, -21.6]), mo = modele('moto-l'), feu = phare(), l: { g: THREE.Object3D; k: number }[] = []; let n = 10; const place = (i: number) => ({ x: i % 2 ? 1.18 : -1.18, z: 2.7 - Math.floor(i / 2) * 3 - (i % 2 ? 1.1 : 0) });
  return { ...s, attend: [mo], regle(o) { if (typeof o.nombre === 'number') n = o.nombre; }, monte() { const m = motoNue(mo, feu); for (let i = 0; i < 10; i++) { const g = m.clone(); s.scene.add(g); l.push({ g, k: 0 }); } },
    maj(e) {
      const h = e.hov, p = portrait(e); s.allume(e, (i) => 0.8 + 0.25 * Math.exp(-((e.x * 2 + 2 - i) ** 2)) * h); blanc(feu, doux((e.age - 0.6) / 0.6) * (3.6 + 1.8 * h));
      l.forEach((m, i) => { const la = e.age > 0.4 + i * 0.13 && i < n; m.k = versDt(m.k, la ? 1 : 0, la ? 1.7 : 2.4, e.dt); const q = place(i), v = Math.exp(-(((e.x + 0.9) * 4 - i * 0.8) ** 2) * 0.35) * h * 0.42, z = q.z - (1 - doux(m.k)) * 11 + v; m.g.visible = m.k > 0.015; m.g.position.set(q.x, 0, z); m.g.rotation.y = (q.x > 0 ? -1 : 1) * 0.05 + Math.sin(e.t * 0.8 + i) * 0.006; s.om[i].set(q.x, z, m.g.rotation.y, m.k > 0.02 ? m.k * (0.8 + 0.5 * h) : -1); });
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
      s.cam.fov = mele(30, 44, p); s.cam.position.set(e.x * 1.1 + mele(1.4, 0, p), 1.3 + e.y * 0.4, mele(11.2, 11.6, p) - h * 0.5); s.cam.lookAt(0, mele(1.15, 1.2, p), 0); s.decal[0] = mele(0.34, 0, p); s.decal[1] = mele(-0.12, 0.02, p);
    } };
}

/** La scène des effets : on choisit, elle joue. Un clic fait partir un bouquet ou monter le feu. */
export function scene(a: Atelier): Vue {
  const s = salle(a, [-3.2, -8.2, -13.2, -18.2]), xs = [-4.5, -3, -1.5, 0, 1.5, 3, 4.5], fl = xs.map((x, i) => { const f = flamme(i * 2.3, 3.9); f.m.position.set(x, 0, 0.4); s.scene.add(f.m); return f; }), et = etincelles([[-4.2, 0.6], [-2.7, 0.2], [-1.3, -0.2], [1.3, -0.2], [2.7, 0.2], [4.2, 0.6]], a.faible ? 480 : 820), ar = artifice(7, a.faible ? 190 : 400, 12), fu = fumee([[-3, 0.2], [3, 0.2], [0, -1.2]], 60); s.scene.add(et.p, ar.p, fu.p);
  const k: Record<string, number> = { feu: 0, flammes: 0, etincelles: 0, fumigenes: 0 }; let actif = 'feu', coup = 0, teinte = '#ff5f84'; const tc = new THREE.Color();
  return { ...s, regle(o) { if (typeof o.effet === 'string') { actif = o.effet; coup = 1; } if (typeof o.couleur === 'string') { teinte = o.couleur; fu.couleur(teinte); } }, clic(e) { coup = 1; if (actif === 'feu') ar.lance(e.x * 14, 6.5 + e.y * 5, -16, e.t); },
    maj(e) {
      const h = e.hov, p = portrait(e), d = doux((e.age - 0.8) / 0.8); coup *= Math.exp(-e.dt * 0.9); for (const q in k) k[q] = versDt(k[q], q === actif ? d : 0, 2.2, e.dt);
      let chaud = 0; fl.forEach((f, i) => { const v = Math.exp(-((xs[i] - e.x * 5) ** 2) * 0.3) * h, r = 0.42 + 0.2 * Math.max(0, Math.sin(e.t * 2.6 - Math.abs(i - 3) * 0.75)) + v * 0.34 + coup * 0.35, z = r * k.flammes; f.force(z, e.t); chaud += z / 7; }); et.force(k.etincelles * (0.78 + 0.2 * Math.sin(e.t * 1.4) * 0.5 + 0.2 * h + coup * 0.15), e.t, e.h); fu.force(k.fumigenes * (0.8 + 0.3 * h), e.t, e.h, texBruit());
      ar.force(k.feu, e.t, e.h, (r) => [mele((r() - 0.5) * 25, e.x * 13, h * 0.6), 6 + r() * 4.6, -15 - r() * 8]); const ec = ar.eclat(e.t) * k.feu; tc.set(teinte);
      for (let i = 0; i < 6; i++) { const f = k.flammes, z = k.etincelles, u = k.fumigenes, x = -4.2 + i * 1.68; s.la[i].set(x, 0.4, f * chaud * 3.4 + z * 0.75 + (i % 2 ? 0 : u * 0.8) + ec * 0.35, mele(0.5, 0.06, serre(ec))); s.lc[i].set(1, mele(0.5 * f + 0.8 * z + 0.7 * ec, tc.g, u), mele(0.16 * f + 0.55 * z + 0.5 * ec, tc.b, u)); }
      s.allume(e, (i) => 0.42 + chaud * (i ? 0.7 : 1.3) + k.etincelles * 0.3 + ec * 0.16); s.cam.fov = mele(38, 52, p); s.cam.position.set(e.x * 1.4, 1.45 + e.y * 0.4, mele(12.4, 13.4, p)); s.cam.lookAt(e.x * 0.4, mele(2.7, 3, p), -4); s.decal[1] = mele(-0.24, 0, p);
    } };
}

/** L'accueil : tapis, poteaux de laiton et cordons qui se balancent quand on passe. */
export function accueil(a: Atelier): Vue {
  const s = salle(a, [-3.6, -8.4, -13.2, -18]), mp = modele('poteau'), h0 = { ...habits(), C: new THREE.MeshStandardMaterial({ color: '#0b1a5c', roughness: 0.95 }) }, velours = new THREE.MeshPhysicalMaterial({ color: '#0a1a6b', roughness: 0.75, sheen: 1, sheenRoughness: 0.35, sheenColor: new THREE.Color('#5f7dff'), envMapIntensity: 1.3 }), cordes: { m: THREE.Mesh; x: number; z: number; o: number; v: number }[] = []; let haut = 0.95;
  const zs = [2.6, 0.2, -2.2], tapis = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 9), new THREE.MeshStandardMaterial({ color: '#1b2c94', roughness: 1, envMapIntensity: 1.5, emissive: '#0a1657', emissiveIntensity: 0.2 })); tapis.rotation.x = -Math.PI / 2; tapis.position.set(0, 0.012, 0.4); s.scene.add(tapis); for (const x of [-1, 1]) { const b = new THREE.Mesh(new THREE.PlaneGeometry(0.035, 9), habits().O); b.rotation.x = -Math.PI / 2; b.position.set(x * 0.98, 0.016, 0.4); s.scene.add(b); }
  const tube = (x: number, z: number, o: number) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const u = i / 12, c = 4 * u * (1 - u); return new THREE.Vector3(x + o * c, haut * 0.86 - c * 0.3 - Math.abs(o) * c * 0.1, z - u * 2.4); })), 30, 0.028, 10);
  return { ...s, attend: [mp], decal: [0, -0.12] as [number, number], monte() { haut = new THREE.Box3().setFromObject(mp.racine).max.y; for (const x of [-1.32, 1.32]) for (const z of zs) { const { tout } = objet(mp, h0); tout.position.set(x, 0, z); s.scene.add(tout); } for (const x of [-1.32, 1.32]) for (const z of [2.6, 0.2]) { const m = new THREE.Mesh(tube(x, z, 0), velours); m.frustumCulled = false; s.scene.add(m); cordes.push({ m, x, z, o: 0, v: 0 }); } },
    maj(e) {
      s.allume(e, (i) => (i ? 0.7 : 1) + 0.2 * e.hov); const p = portrait(e); for (const c of cordes) { const pousse = Math.exp(-((e.x * 1.9 - c.x) ** 2) * 1.6) * e.hov * 9 * Math.sin(e.t * 2.1 + c.z); c.v += (pousse * 0.5 - c.o * 22 + Math.sin(e.t * 0.9 + c.z + c.x) * 0.25) * e.dt; c.v *= Math.exp(-e.dt * 1.4); const o = serre(c.o + c.v * e.dt, -0.35, 0.35); if (Math.abs(o - c.o) > 0.0004) { c.o = o; c.m.geometry.dispose(); c.m.geometry = tube(c.x, c.z, o); } }
      const av = doux(e.age / 2.4); s.cam.fov = mele(32, 44, p); s.cam.position.set(e.x * 0.7, 1.2 + e.y * 0.25, mele(9.4, 7.7, av)); s.cam.lookAt(e.x * 0.1, 1.25, -2);
    } };
}

/** Le drone traverse la salle, son faisceau suit le curseur. */
export function vol(a: Atelier): Vue {
  const s = salle(a, [-1.6, -6.8, -12, -17.2, -22.4]), md = modele('drone'), g = new THREE.Group(), hel: THREE.Object3D[] = []; s.scene.add(g); let px = -5, pz = -9, py = 3.4;
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 1, 40, 1, true), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, uniforms: { uF: { value: 0 } }, vertexShader: 'varying vec2 vU; varying vec3 vN,vV; void main(){ vU=uv; vec4 m=modelViewMatrix*vec4(position,1.); vN=normalize(normalMatrix*normal); vV=normalize(-m.xyz); gl_Position=projectionMatrix*m; }', fragmentShader: 'varying vec2 vU; varying vec3 vN,vV; uniform float uF; void main(){ float r=pow(abs(dot(normalize(vN),vV)),1.6); gl_FragColor=vec4(vec3(1.,.90,.72)*r*pow(vU.y,2.2)*.34*uF,1.); }' })); cone.renderOrder = 9; s.scene.add(cone);
  return { ...s, attend: [md], decal: [0, -0.05] as [number, number], monte() {
    const { tout, n } = objet(md, { ...habits(), ...gemmes() }), b = new THREE.Box3().setFromObject(tout), l = b.max.x - b.min.x, c = b.getCenter(new THREE.Vector3()); tout.position.sub(c); const e = new THREE.Group(); e.add(tout); e.scale.setScalar(2.5 / l); g.add(e);
    for (const k in n) if (k.startsWith('helice')) { const h = n[k], q = new THREE.Box3().setFromObject(h).getCenter(new THREE.Vector3()).divideScalar(2.5 / l).add(c); const pv = new THREE.Group(); pv.position.copy(q); for (const m of [...h.children]) { m.matrix.premultiply(new THREE.Matrix4().makeTranslation(-q.x, -q.y, -q.z)); pv.add(m); } h.add(pv); hel.push(pv); } },
    maj(e) {
      const h = e.hov, p = portrait(e), k = doux((e.age - 0.3) / 2.2), tx = mele(Math.sin(e.t * 0.32) * 2.1, e.x * 3.1, h), tz = mele(Math.sin(e.t * 0.21) * 2 - 0.4, 0.8, h), ty = mele(2.55 + Math.sin(e.t * 0.9) * 0.12, 2.4 + e.y * 0.8, h); const ax = px, az = pz; px = versDt(px, mele(-6, tx, k), 1.5, e.dt); pz = versDt(pz, mele(-10, tz, k), 1.4, e.dt); py = versDt(py, ty, 1.8, e.dt); g.position.set(px, py, pz); g.rotation.z = serre(-(px - ax) / Math.max(e.dt, 0.001) * 0.11, -0.4, 0.4); g.rotation.x = serre((pz - az) / Math.max(e.dt, 0.001) * 0.1, -0.35, 0.35); g.rotation.y = Math.PI + e.x * 0.3 * h; hel.forEach((m, i) => { m.rotation.y = e.t * (i % 2 ? 41 : -43); });
      const f = k * (0.75 + 0.45 * h); cone.scale.set(1, py, 1); cone.position.set(px, py / 2 - 0.1, pz); cone.material.uniforms.uF.value = f; s.la[0].set(px, pz, f * 2.4, 1.1); s.lc[0].set(1, 0.88, 0.68); s.allume(e, (i) => (i ? 0.62 : 0.8)); s.cam.fov = mele(35, 50, p); s.cam.position.set(e.x * 1.1 - 1.2, 1.35 + e.y * 0.3, 9.4); s.cam.lookAt(0, 2.15, -3);
    } };
}

/** La lune du jour choisi, à sa vraie phase. */
export function lune(): Vue {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(20, 1, 0.1, 20), u = { uN: { value: texBruit() }, uP: { value: 0.5 }, uX: { value: 0 }, uV: { value: 0 } }; let p = 0.5; scene.background = null;
  const m = new THREE.Mesh(new THREE.SphereGeometry(1, 64, 48), new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vN,vO; void main(){ vN=normalize(mat3(modelMatrix)*normal); vO=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 vN,vO; uniform sampler2D uN; uniform float uP,uV; float b(vec2 q){ return texture2D(uN,q/128.).x; } float f(vec2 q){ return b(q)*.5+b(q*2.1+3.)*.28+b(q*4.3+9.)*.22; } void main(){ float a=uP*6.2831853; vec3 l=vec3(sin(a),0.,-cos(a)); vec2 q=vO.xy*7.+vO.z*3.; float n=f(q*1.6), mer=smoothstep(.40,.64,f(vO.xy*3.+20.)); vec3 g=normalize(vN+vec3(f(q*1.6+vec2(.6,0.))-n,f(q*1.6+vec2(0.,.6))-n,0.)*.9); float d=smoothstep(-.06,.5,dot(g,l)); vec3 c=mix(vec3(1.,.95,.84),vec3(.62,.60,.60),mer*.75)*(.62+.6*n); gl_FragColor=vec4((c*d*1.25+vec3(.010,.018,.055)*(.6+.8*n))*uV,1.); }' })); scene.add(m);
  return { scene, cam, regle(o) { if (typeof o.phase === 'number') p = o.phase; }, maj(e) { const d = ((p - u.uP.value + 1.5) % 1) - 0.5; u.uP.value = (u.uP.value + d * (1 - Math.exp(-3 * e.dt)) + 1) % 1; u.uV.value = doux(e.age / 1.2); m.rotation.set(-e.y * 0.25 * e.hov, e.x * 0.3 * e.hov, 0); cam.position.set(0, 0, 5.78); cam.lookAt(0, 0, 0); } };
}
