import * as THREE from 'three';
import { C, col, hasard, matiere, quad } from './outils';
import { Feux } from './feux';

/** Le fond de toute la page : la nuit bleue et le trait de lumière de Zeffelys, tendu comme les cordes d'un instrument. Le curseur les fait vibrer. */
const PAS = 18, CORDES: { c: string; f: number; e: number; p: number }[] = [
  { c: C.or, f: 1, e: 0, p: 0 }, { c: C.orClair, f: 0.55, e: 1, p: 0.5 }, { c: C.ambre, f: 0.5, e: -1.2, p: 1.1 }, { c: C.rose, f: 0.34, e: 2.3, p: 2 }, { c: C.turquoise, f: 0.32, e: -2.6, p: 3.1 }, { c: C.lilas, f: 0.3, e: 3.4, p: 4.4 },
];
export class Fond {
  scene = new THREE.Scene(); dessus = new THREE.Scene(); cam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10); devant = new Feux(7);
  /** Les blocs de texte à l'écran (centre et demi-taille) : la lumière s'efface derrière eux. */
  zones = Array.from({ length: 20 }, () => new THREE.Vector4(-9999, -9999, 0, 0)); private ciel; private ruban: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>; private poudre: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>;
  private u: Float32Array[] = []; private v: Float32Array[] = []; private n = 0; private N = 1400; private mx = -999;
  constructor() {
    this.ciel = new THREE.Mesh(quad, matiere(/* glsl */ `uniform float uY,uP; uniform vec2 uM; void main(){ vec2 p=gl_FragCoord.xy/uR.y; float d=clamp(uY/uP,0.,1.);
      vec3 a=mix(vec3(.012,.032,.15),vec3(.022,.056,.235),smoothstep(0.,1.,.5+.5*sin(d*9.+.4))); vec3 c=mix(a*.62,a*1.25,vU.y);
      float n=fbm(vec2(vU.x*3.*uR.x/uR.y,vU.y*3.-uY*.0011)+uT*.03); c+=vec3(.02,.06,.24)*smoothstep(.42,.8,n)*.5;
      float l=length((vU-uM)*vec2(uR.x/uR.y,1.)); c+=vec3(.05,.1,.34)*exp(-l*l*9.)*.55;
      c+=(texture2D(uN,gl_FragCoord.xy/128.).x-.5)*.012; gl_FragColor=vec4(c,1.); }`, { uY: { value: 0 }, uP: { value: 1 }, uM: { value: new THREE.Vector2(0.5, 0.5) } }, { transparent: false }));
    this.ciel.frustumCulled = false; this.ciel.renderOrder = -10; this.scene.add(this.ciel);
    for (let k = 0; k < CORDES.length; k++) { this.u.push(new Float32Array(this.N)); this.v.push(new Float32Array(this.N)); }
    this.ruban = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uZ: { value: this.zones } }, transparent: true, depthTest: false, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec4 a; attribute vec3 c; varying vec4 vA; varying vec3 vC; varying vec2 vP; void main(){ vA=a; vC=c; vP=vec2(position.x,-position.y); gl_Position=projectionMatrix*vec4(position,1.); }',
      fragmentShader: /* glsl */ `varying vec4 vA; varying vec3 vC; varying vec2 vP; uniform float uT; uniform vec4 uZ[20]; void main(){ float lit=1.; for(int i=0;i<20;i++){ vec2 q=abs(vP-uZ[i].xy)-uZ[i].zw; lit=min(lit,smoothstep(-6.,54.,length(max(q,0.))+min(max(q.x,q.y),0.))); } lit=.1+.9*lit; float s=abs(vA.x)*26.,y=vA.y; float p=pow(.5+.5*sin(y*.0052-uT*1.15+vA.w*2.4),18.); float q=.5+.5*sin(y*.0021+vA.w*1.7+uT*.12);
        float coeur=exp(-s*s*.55)*(.2+.3*q+p*1.15+vA.z*1.6), aura=exp(-s*.2)*(.035+.12*p+.2*vA.z); vec3 c=mix(vC,vec3(1.,.97,.9),clamp(p*.8+vA.z*.5,0.,.8)); gl_FragColor=vec4((c*coeur+vC*aura)*smoothstep(26.,18.,s)*lit,1.); }` }));
    this.ruban.frustumCulled = false; this.scene.add(this.ruban);
    const r = hasard(5), P = 150, pos = new Float32Array(P * 3), al = new Float32Array(P * 4), tc = [C.or, C.or, C.orClair, C.rose, C.turquoise, C.lilas].map(col), cl = new Float32Array(P * 3);
    for (let i = 0; i < P; i++) { al.set([r(), r(), r(), r()], i * 4); tc[Math.floor(r() * tc.length)].toArray(cl, i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('a', new THREE.BufferAttribute(al, 4)); g.setAttribute('c', new THREE.BufferAttribute(cl, 3));
    this.poudre = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uR: { value: new THREE.Vector2() }, uY: { value: 0 }, uM: { value: new THREE.Vector2() }, uD: { value: 1 } }, transparent: true, depthTest: false, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `attribute vec4 a; attribute vec3 c; uniform float uT,uY,uD; uniform vec2 uR,uM; varying vec3 vC; void main(){ vec2 p=vec2(a.x*uR.x+sin(uT*.3+a.w*9.)*26.,mod(a.y*uR.y+uT*(-6.-a.z*14.)-uY*(.15+.4*a.z),uR.y)); vec2 d=p-uM; float l=length(d),k=exp(-l*l/26000.); p+=d/max(l,1.)*k*34.;
        vC=c*(.12+.4*pow(.5+.5*sin(uT*(.6+a.w)+a.x*40.),6.)+k*1.1); gl_Position=projectionMatrix*vec4(p.x,-p.y,0.,1.); gl_PointSize=uD*(1.6+2.6*a.z+k*2.); }`,
      fragmentShader: 'varying vec3 vC; void main(){ float d=length(gl_PointCoord*2.-1.); gl_FragColor=vec4(vC*pow(max(1.-d,0.),1.6)*1.5,1.); }' }));
    this.poudre.frustumCulled = false; this.scene.add(this.poudre); this.dessus.add(this.devant.groupe);
  }
  /** Position au repos d'une corde, en coordonnées de page. */
  private repos(k: number, y: number, L: number) {
    const s = CORDES[k], a = L < 700 ? 0.44 : 0.46;
    return L * (0.5 + a * Math.sin(y * 0.00165 + 0.6) * (0.86 + 0.14 * Math.sin(y * 0.0007 + s.p))) + s.e * (14 + 30 * (0.5 + 0.5 * Math.sin(y * 0.0031 + s.p * 0.6))) + 9 * Math.sin(y * 0.006 + s.p * 2);
  }
  maj(t: number, dt: number, L: number, H: number, haut: number, mx: number, my: number, vx: number, vy: number, ratio: number, page: number) {
    const c = this.cam; if (c.right !== L || c.bottom !== -H) { c.right = L; c.bottom = -H; c.updateProjectionMatrix(); }
    const cu = this.ciel.material.uniforms; cu.uT.value = t; cu.uR.value.set(L * ratio, H * ratio); cu.uY.value = haut; cu.uP.value = Math.max(page, 1); cu.uM.value.set(mx / L, 1 - my / H);
    const i0 = Math.max(1, Math.floor(haut / PAS) - 1), n = Math.ceil(H / PAS) + 3, i1 = Math.min(this.N - 2, i0 + n), K = CORDES.length;
    if (n !== this.n) this.refais(n);
    const g = this.ruban.geometry, P = g.attributes.position.array as Float32Array, A = g.attributes.a.array as Float32Array, w = 26, avant = this.mx, h = Math.min(dt, 0.033) / 3;
    for (let k = 0; k < K; k++) {
      const u = this.u[k], v = this.v[k];
      // la corde suit la main, puis lâche
      if (mx > -900 && avant > -900) for (let i = Math.max(i0, Math.floor((haut + my) / PAS) - 7); i <= Math.min(i1, Math.floor((haut + my) / PAS) + 7); i++) {
        const y = i * PAS, x = this.repos(k, y, L), d = (y - haut - my) / 60, f = Math.exp(-d * d);
        if ((avant - x) * (mx - x) < 0) v[i] += f * Math.max(-900, Math.min(900, (vx * 16 + Math.sign(mx - avant) * 90)));
        else if (Math.abs(mx - x - u[i]) < 40) v[i] += f * (mx - x - u[i]) * 26 * dt + f * vx * 3 + f * vy * 0.4;
      }
      for (let s = 0; s < 3; s++) { for (let i = i0; i <= i1; i++) v[i] += (2600 * (u[i - 1] + u[i + 1] - 2 * u[i]) - 26 * u[i] - 1.7 * v[i]) * h; for (let i = i0; i <= i1; i++) u[i] = Math.max(-120, Math.min(120, u[i] + v[i] * h)); }
      for (let j = 0; j < n; j++) {
        const i = Math.min(this.N - 2, i0 + j), y = i * PAS, x = this.repos(k, y, L) + u[i], x2 = this.repos(k, y + PAS, L) + u[Math.min(this.N - 1, i + 1)], dx = x2 - x, q = Math.hypot(dx, PAS), nx = PAS / q, ny = dx / q, e = Math.min(1, Math.abs(u[i]) / 45 + Math.abs(v[i]) / 1500), o = (k * n + j) * 2;
        P.set([x - nx * w, -(y - haut + ny * w), 0, x + nx * w, -(y - haut - ny * w), 0], o * 3); A.set([-1, y, e, CORDES[k].p, 1, y, e, CORDES[k].p], o * 4);
      }
    }
    this.mx = mx; g.attributes.position.needsUpdate = g.attributes.a.needsUpdate = true; this.ruban.material.uniforms.uT.value = t;
    const pu = this.poudre.material.uniforms; pu.uT.value = t; pu.uR.value.set(L, H); pu.uY.value = haut; pu.uM.value.set(mx, my); pu.uD.value = ratio; this.devant.maj(dt, ratio);
  }
  private refais(n: number) {
    this.n = n; const K = CORDES.length, g = new THREE.BufferGeometry(), c = new Float32Array(K * n * 6), id: number[] = [];
    for (let k = 0; k < K; k++) { const x = col(CORDES[k].c).multiplyScalar(CORDES[k].f); for (let j = 0; j < n; j++) { const o = (k * n + j) * 2; c.set([x.r, x.g, x.b, x.r, x.g, x.b], o * 3); if (j < n - 1) id.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } }
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(K * n * 6), 3)); g.setAttribute('a', new THREE.BufferAttribute(new Float32Array(K * n * 8), 4)); g.setAttribute('c', new THREE.BufferAttribute(c, 3)); g.setIndex(id);
    this.ruban.geometry.dispose(); this.ruban.geometry = g;
  }
}
