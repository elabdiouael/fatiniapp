import * as THREE from 'three';
import { hasard, matiere } from './outils';

/** Le feu et la lumière, en volume dans la salle : jets de flamme, étincelles froides, feu d'artifice, fumée. Le sol les renvoie, comme tout le reste. */
const PLAN = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
export function flamme(graine: number, haut = 3.6) {
  const g = new THREE.PlaneGeometry(haut * 0.62, haut * 1.3); g.translate(0, haut * 0.63, 0); const u = { uF: { value: 0 }, uG2: { value: graine } };
  const m = new THREE.Mesh(g, matiere('uniform float uF,uG2; void main(){ vec2 p=vec2((vU.x-.5)*.62,vU.y*1.3-.02); float i=jet(p,clamp(uF,0.,1.),uT*.8,uG2); vec3 c=rampe(i,vec3(1.,.36,.07)); gl_FragColor=vec4(c*c*vec3(1.55,.86,.42)+c*vec3(.42,.15,.03),1.); }', u, { depthTest: true, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }, PLAN)); m.renderOrder = 7;
  return { m, force: (f: number, t: number) => { u.uF.value = f; m.material.uniforms.uT.value = t; m.visible = f > 0.02; } };
}
const POINT = 'varying vec4 vC; void main(){ float d=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vC.rgb*pow(max(1.-d,0.),1.5),1.); }';
const points = (n: number, attr: Record<string, [number, (i: number) => number[]]>, u: Record<string, THREE.IUniform>, vert: string, frag = POINT, o: THREE.ShaderMaterialParameters = {}) => {
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); for (const [k, [t, f]] of Object.entries(attr)) { const d = new Float32Array(n * t); for (let i = 0; i < n; i++) d.set(f(i), i * t); g.setAttribute(k, new THREE.BufferAttribute(d, t)); }
  const p = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: u, vertexShader: vert, fragmentShader: frag, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, ...o })); p.frustumCulled = false; p.renderOrder = 8; return p;
};
/** Fontaines d'étincelles froides, aux places données. */
export function etincelles(places: [number, number][], par = 760) {
  const r = hasard(11), u = { uT: { value: 0 }, uF: { value: 0 }, uP: { value: 700 } };
  const p = points(places.length * par, { a: [4, () => [r(), r(), r(), r()]], b: [2, (i) => places[Math.floor(i / par)]] }, u, `attribute vec4 a; attribute vec2 b; uniform float uT,uF,uP; varying vec4 vC; void main(){ float v=.75+.55*a.y, l=fract(a.x+uT*v*.9), t=l*1.15; float an=a.z*6.2832, e=pow(a.w,.7)*(.42+.2*uF); vec3 q=vec3(b.x+cos(an)*e*t,.05+(4.6+1.5*a.y)*uF*t-4.6*t*t,b.y+sin(an)*e*t); float s=step(0.,q.y)*step(.04,uF); vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=uP*(.009+.015*a.w)*(1.1-l*.5)/-m.z; float f=(1.-l)*(.5+.5*sin(uT*30.+a.x*90.))+.35*(1.-l); vC=vec4(mix(vec3(1.,.46,.13),vec3(1.,.80,.50),1.-l)*f*5.2*s,1.); }`);
  return { p, force: (f: number, t: number, h: number) => { u.uF.value = f; u.uT.value = t; u.uP.value = h * 2.2; p.visible = f > 0.03; } };
}
const TEINTES = ['#ffd9a0', '#ff9fb0', '#a8efe2', '#fff1d2', '#cdb8ff', '#ffb978'].map((c) => new THREE.Color(c));
/** Feu d'artifice : six bouquets qui se relaient ; `tire` en lance un où l'on veut. */
export function artifice(nb = 6, par = 150, traine = 10) {
  const r = hasard(23), u = { uT: { value: 0 }, uP: { value: 700 }, uF: { value: 1 }, uB: { value: Array.from({ length: nb }, () => new THREE.Vector4(0, 0, 0, -99)) }, uK: { value: Array.from({ length: nb }, (_, i) => TEINTES[i % 6].clone()) } }, n = nb * par * traine; let v = [0, 0, 0];
  const p = points(n, { a: [4, (i) => { if (i % traine === 0) { const z = r() * 2 - 1, t = r() * 6.2832, s = Math.sqrt(1 - z * z), k = 0.82 + 0.18 * r(); v = [s * Math.cos(t) * k, z * k, s * Math.sin(t) * k]; } return [...v, i % traine]; }], b: [1, (i) => [Math.floor(i / (par * traine))]] }, u, `attribute vec4 a; attribute float b; uniform float uT,uP,uF; uniform vec4 uB[${nb}]; uniform vec3 uK[${nb}]; varying vec4 vC; void main(){ int i=int(b+.5); vec4 c=uB[i]; float t=uT-c.w-a.w*.021; float o=step(0.,t)*step(t,3.4); t=clamp(t,0.,3.4); vec3 q=c.xyz+a.xyz*3.7*(1.-exp(-2.3*t)); q.y-=.42*t*t; vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=uP*.070*(1.-a.w*.062)/-m.z*(1.+.6*exp(-t*5.)); float f=exp(-t*1.05)*(1.-a.w/${traine}.)*smoothstep(3.4,2.2,t); f*=.65+.35*sin(uT*24.+a.x*60.+a.y*40.); vC=vec4(mix(uK[i],vec3(1.,.96,.86),exp(-t*3.2))*f*(3.4+4.*step(a.w,.5))*o*uF,1.); }`); let k = 0, suite = 0;
  const lance = (x: number, y: number, z: number, t: number) => { u.uB.value[k].set(x, y, z, t); u.uK.value[k].copy(TEINTES[Math.floor(Math.random() * 6)]); k = (k + 1) % nb; };
  return { p, lance, force: (f: number, t: number, h: number, zone: (r: () => number) => [number, number, number]) => { u.uT.value = t; u.uP.value = h * 2.2; u.uF.value = f; p.visible = f > 0.02; if (f > 0.4 && t > suite) { suite = t + 0.35 + Math.random() * 0.6; lance(...zone(Math.random), t); } }, eclat: (t: number) => { let s = 0; for (const b of u.uB.value) if (t > b.w) s += Math.exp(-(t - b.w) * 1.7); return Math.min(1.6, s) * u.uF.value; } };
}
/** Fumée de couleur : de grosses bouffées douces qui montent et s'étirent. */
export function fumee(places: [number, number][], par = 54) {
  const r = hasard(37), u = { uT: { value: 0 }, uF: { value: 0 }, uP: { value: 700 }, uC: { value: new THREE.Color('#ff5f84') }, uN: { value: null as THREE.Texture | null } };
  const p = points(places.length * par, { a: [4, () => [r(), r(), r(), r()]], b: [2, (i) => places[Math.floor(i / par)]] }, u, 'attribute vec4 a; attribute vec2 b; uniform float uT,uF,uP; varying vec4 vC; varying float vL; void main(){ float l=fract(a.x+uT*(.11+.03*a.y)); vec3 q=vec3(b.x+sin(uT*.5+a.z*6.3+l*4.)*l*.9+(a.y-.5)*l*1.7,.12+l*3.6,b.y+cos(uT*.4+a.w*6.3+l*3.)*l*.6); vec4 m=modelViewMatrix*vec4(q,1.); gl_Position=projectionMatrix*m; gl_PointSize=min(uP*(.18+l*1.15)/-m.z,900.); vL=l; vC=vec4(a.z,a.w,l,smoothstep(0.,.07,l)*pow(1.-l,1.25)*uF); }',
    'varying vec4 vC; varying float vL; uniform vec3 uC; uniform sampler2D uN; uniform float uT; void main(){ vec2 q=gl_PointCoord*2.-1.; float d=length(q); float n=texture2D(uN,gl_PointCoord*.055+vC.xy).x*.6+texture2D(uN,gl_PointCoord*.13+vC.yx+uT*.004).x*.4; float a=smoothstep(1.,.1,d+(n-.5)*.9)*vC.a*.30; vec3 c=uC*(.16+.95*exp(-vL*2.6))*(.55+.9*n)+vec3(.02,.03,.07); gl_FragColor=vec4(c,a); }', { blending: THREE.NormalBlending });
  return { p, couleur: (c: string) => u.uC.value.set(c), force: (f: number, t: number, h: number, bruit: THREE.Texture) => { u.uF.value = f; u.uT.value = t; u.uP.value = h * 2.2; u.uN.value = bruit; p.visible = f > 0.02; } };
}
