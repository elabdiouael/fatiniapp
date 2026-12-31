import * as THREE from 'three';
import { habits, modele, objet, Peloton, type Modele } from './modeles';
import type { Moteur } from './moteur';
import { C, commun, halo, matiere, or3, quad, serre, sortie, studio, versDt, type Etat, type Vue } from './outils';

/** Une voiture : carrosserie et roues détachées du même modèle, matières reprises pour la nuit. Avant vers +Z, sol à zéro. */
const VERNIS: Record<string, () => THREE.Material> = {
  z_peinture: () => new THREE.MeshPhysicalMaterial({ color: '#05070f', metalness: 0.5, roughness: 0.22, clearcoat: 1, clearcoatRoughness: 0.04, envMapIntensity: 1.35 }),
  z_verre: () => new THREE.MeshStandardMaterial({ color: '#0a1024', metalness: 0.9, roughness: 0.05, transparent: true, opacity: 0.78, envMapIntensity: 1.3 }),
  z_avant: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1, 0.94, 0.8), toneMapped: false }), z_arriere: () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.9, 0.03, 0.06), toneMapped: false }),
  z_lentille: () => new THREE.MeshStandardMaterial({ color: '#dfe6ff', metalness: 0.3, roughness: 0.05, transparent: true, opacity: 0.35 }),
};
const communes = new Map<string, THREE.Material>();
/** Une teinte par voiture : noire, perle, noire, argent chaud. */
const TEINTES: Record<string, [string, number]> = { maybach: ['#070a14', 0.5], phantom: ['#cdc7ba', 0.35], range: ['#0a0c12', 0.5], sl300: ['#b9a988', 0.75] };
export function auto(m: Modele, nom = 'maybach') {
  const g = new THREE.Group(), corps = new THREE.Group(), roues: THREE.Group[] = []; g.add(corps); g.rotation.y = -Math.PI / 2; const tout = new THREE.Group(); tout.add(g); let extras: Record<string, string> = {};
  m.racine.traverse((o) => { if (o.userData.roues) extras = o.userData as Record<string, string>; });
  const places = JSON.parse(extras.roues ?? '[]') as number[][];
  const habille = (o: THREE.Mesh) => { const n = (o.material as THREE.Material).name; if (!VERNIS[n]) return o.material as THREE.Material; const c = n === 'z_peinture' ? n + nom : n; if (!communes.has(c)) { const x = VERNIS[n](); if (n === 'z_peinture') { const y = x as THREE.MeshPhysicalMaterial; y.color.set(TEINTES[nom][0]); y.metalness = TEINTES[nom][1]; } communes.set(c, x); } return communes.get(c)!; };
  const pose = (src: THREE.Object3D, dans: THREE.Group) => src.traverse((o) => { if (o instanceof THREE.Mesh) { const x = new THREE.Mesh(o.geometry, habille(o)); x.matrixAutoUpdate = false; x.matrix.copy(o.matrixWorld); x.frustumCulled = false; if ((x.material as THREE.Material).transparent) x.renderOrder = 5; dans.add(x); } });
  for (const x of m.racine.children) if (x.name.startsWith('roue')) for (const p of places) { const r = new THREE.Group(), t = new THREE.Group(); t.position.set(p[0], p[1], p[2]); t.rotation.y = p[3] < 0 ? Math.PI : 0; t.add(r); pose(x, r); r.userData.sens = p[3]; r.userData.avant = p[0] > 0; g.add(t); roues.push(r); } else pose(x, corps);
  return { tout, corps, roues, L: +(extras.L ?? 5), roule: (a: number) => roues.forEach((r) => { r.rotation.z = -a * r.userData.sens; }), braque: (a: number) => roues.forEach((r) => { if (r.userData.avant) r.parent!.rotation.y = (r.userData.sens < 0 ? Math.PI : 0) + a; }) };
}

/** Sol de studio : disque d'ombre douce et reflet de la lumière. */
const TACHE = 'uniform vec2 uE; uniform float uF; void main(){ vec2 p=(vU-.5)*2./uE; float d=length(p); gl_FragColor=vec4(.0,.004,.03,(1.-smoothstep(.55,1.15,d))*uF); }';
const PLAN = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
export const ombre = (l: number, p: number, f = 0.85) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, p), matiere(TACHE, { uE: { value: new THREE.Vector2(1, 1) }, uF: { value: f } }, { depthTest: true }, PLAN)); m.rotation.x = -Math.PI / 2; m.position.y = 0.004; return m; };

/** Les petits objets posés au milieu de la phrase d'ouverture : ils tournent avec le curseur et avec le défilement. */
export const bijou = (q: 'moto' | 'auto' | 'flamme' | 'poteau' | 'camera') => (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1.6, 0.1, 60), g = new THREE.Group(); scene.environment = studio(mo.r); scene.add(g); const m = q === 'flamme' ? modele('bec') : q === 'auto' ? modele('auto-phantom') : q === 'moto' ? modele('moto-l') : modele(q);
  let p: Peloton | null = null, v: ReturnType<typeof auto> | null = null, bob: THREE.Object3D[] = [], a = q === 'auto' ? 0.7 : 0.5, vit = 0, dist = 0; const M = new THREE.Matrix4(), hl = [0, 1].map(() => halo('#fff0cf', 0.9, 0));
  const fl = matiere('uniform float uK; void main(){ vec2 p=vec2((vU.x-.5)*.95,vU.y*1.3-.05); float k=jet(p,uK,uT*1.1,2.); gl_FragColor=vec4(rampe(k*1.25,vec3(1.,.42,.1)),1.); }', { uK: { value: 0 } }, { depthTest: true, blending: THREE.AdditiveBlending }, 'varying vec2 vU; void main(){ vU=uv; vec4 p=modelViewMatrix*vec4(0.,position.y,0.,1.); p.x+=position.x; gl_Position=projectionMatrix*p; }');
  const cadre = { moto: [0.92, 1.25, 5.9], auto: [0.72, 1.5, 9.6], flamme: [0.62, 0.62, 3.8], poteau: [0.5, 0.55, 3.3], camera: [0.4, 0.45, 2.95] }[q];
  return { scene, cam, attend: [m], clic() { vit += 9; },
    monte() {
      if (q === 'moto') { p = new Peloton(m, habits(), 1); g.add(p.groupe, ombre(2, 3.4)); hl.forEach((h) => g.add(h)); } else if (q === 'auto') { v = auto(m, 'phantom'); g.add(v.tout, ombre(3.2, 7.4)); }
      else if (q === 'poteau') { const h = habits(); for (const s of [-1, 1]) { const o = objet(m, h).tout; o.position.x = s * 0.62; g.add(o); } const c = new THREE.CatmullRomCurve3([[-0.56, 0.84], [-0.3, 0.6], [0, 0.52], [0.3, 0.6], [0.56, 0.84]].map(([x, y]) => new THREE.Vector3(x, y, 0))); g.add(new THREE.Mesh(new THREE.TubeGeometry(c, 50, 0.03, 14), new THREE.MeshPhysicalMaterial({ color: '#8c1230', roughness: 0.75, sheen: 1, sheenColor: '#ff7d9c', sheenRoughness: 0.4 })), ombre(2, 0.9, 0.6)); }
      else if (q === 'camera') { const o = objet(m, habits(), { bobine1: [0, 0.67, 0.02], bobine2: [0, 0.67, -0.27] }); g.add(o.tout, ombre(0.8, 1.2, 0.6)); bob = [o.n.bobine1, o.n.bobine2]; }
      else { const o = objet(m, habits()).tout; g.add(o, ombre(0.9, 0.9, 0.6)); const f = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.45).translate(0, 0.98, 0), fl); f.renderOrder = 4; g.add(f); scene.add(new THREE.PointLight('#ff9a3c', 3, 3).translateY(0.7)); }
    },
    maj(e: Etat) {
      commun(fl, e); const s = sortie(e.age / 1.1); vit = versDt(vit, 0.35 + e.hov * (e.x * 3.2), 3, e.dt); a += vit * e.dt; if (q === 'moto' || q === 'camera' || q === 'auto') { if (e.hov < 0.5) a = versDt(a, Math.round((a - 0.62) / (Math.PI * 2)) * Math.PI * 2 + 0.62 + 0.25 * Math.sin(e.t * 0.5), 1.4, e.dt); }
      cam.position.set(0, cadre[1], cadre[2]); cam.lookAt(0, cadre[0] - 0.08, 0); g.rotation.y = q === 'flamme' ? a : q === 'poteau' ? 0.5 * Math.sin(a) : a; g.position.y = (1 - s) * -0.4; g.scale.setScalar(Math.max(0.001, s) * (1 + 0.1 * e.hov));
      if (p) { p.met(0, M.identity(), Math.sin(e.t * 0.9) * 0.14 + e.x * 0.2 * e.hov, serre(-g.rotation.y % (Math.PI * 2), -0.7, 0.7), 0, 0.9 + e.hov); p.envoie(); hl.forEach((h, i) => { h.position.set((i - 0.5) * 0.36, 0.955, 1.1); h.material.uniforms.uF.value = (0.35 + 0.6 * e.hov) * Math.max(0, Math.cos(g.rotation.y)); }); }
      if (v) { dist += e.dt * (1 + 8 * e.hov); v.roule(dist); v.braque(Math.sin(e.t * 0.7) * 0.3); } bob.forEach((b) => { b.rotation.x -= e.dt * (1.6 + 9 * e.hov); }); fl.uniforms.uK.value = s * (0.72 + 0.12 * Math.sin(e.t * 5) + 0.32 * e.hov);
    } };
};

/** Le plateau tournant : une vraie voiture, un sol de laque qui la reflète, et des bandes de lumière qui glissent sur la carrosserie. */
const DISQUE = /* glsl */ `uniform float uA; void main(){ vec2 p=(vU-.5)*2.; float r=length(p),an=atan(p.y,p.x)+uA; if(r>1.) discard; vec3 c=mix(vec3(.02,.05,.21),vec3(.006,.016,.08),r); float s=abs(sin(an*12.)); float o=smoothstep(.006,.0,abs(r-.955))+smoothstep(.004,.0,abs(r-.905))+smoothstep(.016,.0,abs(r-.76-.07*pow(s,.7)))*.7; o=max(o,smoothstep(.05,.0,abs(sin(an*24.)))*smoothstep(.83,.85,r)*smoothstep(.905,.885,r));
  float lu=pow(.5+.5*cos(atan(p.y,p.x)-uT*.8),6.); c+=vec3(1.,.72,.32)*o*(.35+1.1*lu+.5*uH); gl_FragColor=vec4(c,.80*uV); }`;
export const plateau = (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1.6, 0.1, 60), tout = new THREE.Group(), R = 3.55; scene.add(tout); scene.environment = studio(mo.r);
  const fond = matiere('void main(){ vec2 p=(vU*2.-1.)*vec2(uR.x/uR.y,1.); float l=exp(-dot(p*vec2(.62,1.1),p*vec2(.62,1.1))*1.5); float n=fbm(p*1.6+uT*.05); gl_FragColor=vec4(vec3(.10,.20,.72)*l*(.55+.7*n)+vec3(1.,.66,.3)*exp(-pow((p.y+.42)*4.,2.))*l*.18,l*.85*uV); }', {}, { depthTest: true }, 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,.99999,1.); }'); const f = new THREE.Mesh(quad, fond); f.frustumCulled = false; f.renderOrder = -9; scene.add(f);
  const md = matiere(DISQUE, { uA: { value: 0 } }, { depthTest: true, depthWrite: true }, PLAN), disque = new THREE.Mesh(new THREE.PlaneGeometry(R * 2, R * 2), md); disque.rotation.x = -Math.PI / 2; disque.renderOrder = -4; tout.add(disque); const anneau = new THREE.Mesh(new THREE.TorusGeometry(R, 0.045, 14, 140), or3()); anneau.rotation.x = Math.PI / 2; tout.add(anneau); const socle = new THREE.Mesh(new THREE.CylinderGeometry(R - 0.02, R - 0.12, 0.2, 120, 1, true), new THREE.MeshStandardMaterial({ color: '#0a1a5a', metalness: 0.5, roughness: 0.16 })); socle.position.y = -0.11; tout.add(socle);
  const perles = Array.from({ length: 30 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.04, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff' })), a = (i / 30) * Math.PI * 2; m.position.set(Math.cos(a) * (R - 0.03), -0.11, Math.sin(a) * (R - 0.03)); tout.add(m); return m; });
  const tourne = new THREE.Group(), miroir = new THREE.Group(); miroir.scale.y = -1; tout.add(tourne, miroir); tourne.add(ombre(3.4, 7.2, 0.9)); const cles = new Map<string, { v: ReturnType<typeof auto>; r: ReturnType<typeof auto> }>();
  // les bandes de néon : elles glissent vraiment sur la laque
  const lampe = new THREE.PointLight('#ffd998', 0, 9, 1.3); scene.add(lampe); const dessus = new THREE.SpotLight('#fff1d8', 90, 14, 0.7, 0.8, 1.6); dessus.position.set(0, 7, 2); scene.add(dessus, dessus.target);
  let angle = 0.7, vit = 5, cle = '', veut = 'maybach', k = 0, sort = 0, dist = 0;
  return { scene, cam, attend: [modele('auto-maybach')], regle(o) { if (typeof o.auto === 'string') { veut = o.auto; modele(`auto-${veut}`); } }, clic() { vit += 6; },
    maj(e: Etat) {
      for (const m of [md, fond]) commun(m, e); const a = e.l / e.h;
      const mv = modele(`auto-${veut}`); if (cle !== veut) { sort = versDt(sort, 1, 7, e.dt); if ((sort > 0.97 || !cle) && mv.image) { if (!cles.has(veut)) { const x = { v: auto(mv, veut), r: auto(mv, veut) }; cles.set(veut, x); tourne.add(x.v.tout); miroir.add(x.r.tout); x.r.tout.traverse((q) => { q.renderOrder = -6; }); } cles.forEach((x, n) => { x.v.tout.visible = x.r.tout.visible = n === veut; }); cle = veut; k = 0; sort = 0; vit = 4; } } else sort = versDt(sort, 0, 8, e.dt);
      k = serre(k + e.dt / 1.5); const arr = sortie(k), x = cles.get(cle); vit = versDt(vit, 0.26 * (1 - e.hov) + e.vx * 1.1 * e.hov, 2.6, e.dt); angle += vit * e.dt; const roul = (1 - arr) * -9 + sort * sort * 10; dist = roul; tourne.rotation.y = miroir.rotation.y = angle;
      if (x) for (const y of [x.v, x.r]) { y.tout.position.z = roul; y.roule(dist / 0.38); y.braque(serre(e.x * 0.5 * e.hov + (1 - arr) * 0.3, -0.45, 0.45)); y.corps.rotation.z = (1 - arr) * arr * 0.09; y.corps.position.y = Math.sin(Math.min(1, k * 1.4) * Math.PI * 3) * 0.02 * (1 - k); }
      md.uniforms.uA.value = angle; perles.forEach((p, i) => { const l = 0.5 + 0.5 * Math.sin(e.t * 2.6 - i * 0.42); (p.material as THREE.MeshBasicMaterial).color.set(i % 6 === 0 ? C.rose : i % 6 === 3 ? C.turquoise : C.orClair).multiplyScalar(0.25 + l * 1.6 + e.hov); });
      const loin = a < 1.25 ? 1.25 / a : 1; cam.position.set(e.x * 0.8, 2.5 + e.y * 0.7, 13.6 * loin); cam.lookAt(0, 0.66, 0); tout.position.y = (1 - serre(e.vu * 1.4)) * -1.6;
      scene.environmentRotation.set(0, e.t * 0.22 + e.x * 0.5, 0); lampe.position.set(e.x * 3.6, 1.2 + e.y * 1.6, 3.4); lampe.intensity = 16 * e.hov;
    } };
};
