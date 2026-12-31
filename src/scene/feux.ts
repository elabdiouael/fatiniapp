import * as THREE from 'three';
import { col, hasard, serre } from './outils';

/** Feu d'artifice sans mémoire : chaque étincelle retrouve seule sa place d'après l'âge de la gerbe. Traînées longues, comme sur l'affiche. */
const RAIS = 84, POINTS = 24;
let geo: THREE.BufferGeometry | null = null;
function gerbeGeo() {
  if (geo) return geo;
  const a = new Float32Array(RAIS * POINTS * 4), g = new Float32Array(RAIS * POINTS), r = hasard(31);
  for (let i = 0; i < RAIS; i++) {
    const y = 1 - (2 * (i + 0.5)) / RAIS, f = i * 2.39996, q = Math.sqrt(1 - y * y), v = 0.8 + 0.28 * r(), al = r();
    for (let j = 0; j < POINTS; j++) { const k = i * POINTS + j; a.set([Math.cos(f) * q * v, y * v, Math.sin(f) * q * v, j / POINTS], k * 4); g[k] = al; }
  }
  geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(RAIS * POINTS * 3), 3)); geo.setAttribute('a', new THREE.BufferAttribute(a, 4)); geo.setAttribute('g', new THREE.BufferAttribute(g, 1));
  return geo;
}
const VERT = /* glsl */ `attribute vec4 a; attribute float g; uniform float uA,uR,uG,uD,uM,uZ; uniform vec2 uO,uP; varying float vB; varying float vG; varying vec2 vQ;
void main(){ vec2 q; vG=g;
  if(uA<0.){ float k=clamp(1.+uA/uM-a.w*.16-g*.05,0.,1.); k=1.-(1.-k)*(1.-k); q=mix(uP,uO,k)+vec2(sin(k*26.+g*40.)*2.*(1.-k),0.); vB=(1.-a.w)*step(g,.09)*.3; }
  else { float t=uA*(1.-a.w*(.5+.34*g)),e=1.-exp(-2.1*t); vec3 p=a.xyz*e; p.y-=uG*t*t; q=uO+p.xy*uR*(1.+.22*p.z);
    float vie=1.-smoothstep(1.1,2.5+.5*g,uA); vB=pow(1.-a.w,1.5)*vie*(.12+.88*smoothstep(.02,.3,uA))*(.75+.25*sin(uA*31.*(1.+g)+g*50.)*smoothstep(.9,1.6,uA)); }
  vQ=q; gl_Position=projectionMatrix*modelViewMatrix*vec4(q,0.,1.); gl_PointSize=uD*uZ*(1.5+1.7*(1.-a.w))*(uA<0.?1.3:1.); if(vB<.004) gl_Position=vec4(9.); }`;
const FRAG = /* glsl */ `uniform vec3 uC,uE; uniform vec4 uK; varying float vB,vG; varying vec2 vQ; uniform float uA;
void main(){ float d=length(gl_PointCoord*2.-1.); if(uK.z>0.&&length(vQ-uK.xy)>uK.z) discard; vec3 c=mix(uC,uE,smoothstep(.5,1.7,uA)*step(.5,vG)); c=mix(c,vec3(1.,.97,.88),vB*.28); gl_FragColor=vec4(c*vB*pow(max(1.-d,0.),1.2)*uK.w*1.35,1.); }`;

export class Feux {
  groupe = new THREE.Group(); lueur = new THREE.Color(0, 0, 0); ou = new THREE.Vector2(); private i = 0;
  private g: { m: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>; age: number; dure: number }[] = [];
  constructor(n: number, public clip = new THREE.Vector4(0, 0, 0, 1)) {
    for (let k = 0; k < n; k++) {
      const m = new THREE.Points(gerbeGeo(), new THREE.ShaderMaterial({ uniforms: { uA: { value: 0 }, uR: { value: 100 }, uG: { value: 0.12 }, uD: { value: 1 }, uZ: { value: 1 }, uM: { value: 0.9 }, uO: { value: new THREE.Vector2() }, uP: { value: new THREE.Vector2() }, uC: { value: new THREE.Color() }, uE: { value: new THREE.Color() }, uK: { value: clip } }, vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending }));
      m.frustumCulled = false; m.visible = false; this.groupe.add(m); this.g.push({ m, age: 0, dure: 0 });
    }
  }
  /** x, y : centre de la gerbe ; r : rayon ; bas : d'où part la fusée (sans fusée si absent). */
  tire(x: number, y: number, r: number, c: string, o: { fin?: string; bas?: number; monte?: number; chute?: number; ratio?: number } = {}) {
    const s = this.g[this.i++ % this.g.length], u = s.m.material.uniforms, monte = o.bas === undefined ? 0 : (o.monte ?? 0.85);
    s.age = -monte; s.dure = 3; s.m.visible = true; u.uO.value.set(x, y); u.uP.value.set(x + (Math.random() - 0.5) * r * 0.5, o.bas ?? y); u.uR.value = r; u.uM.value = monte || 1; u.uG.value = o.chute ?? 0.11; u.uC.value.copy(col(c)); u.uE.value.copy(col(o.fin ?? c)); u.uZ.value = serre(r / 130, 0.75, 1.6); u.uA.value = s.age;
  }
  maj(dt: number, ratio: number) {
    this.lueur.setRGB(0, 0, 0); let fort = 0;
    for (const s of this.g) {
      if (!s.m.visible) continue;
      s.age += dt; const u = s.m.material.uniforms; u.uA.value = s.age; u.uD.value = ratio; if (s.age > s.dure) { s.m.visible = false; continue; }
      if (s.age > 0) { const k = Math.exp(-s.age * 2.4) * serre(s.age * 14); this.lueur.r += u.uC.value.r * k; this.lueur.g += u.uC.value.g * k; this.lueur.b += u.uC.value.b * k; if (k > fort) { fort = k; this.ou.copy(u.uO.value); } }
    }
  }
}
