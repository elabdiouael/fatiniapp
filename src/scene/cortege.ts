import * as THREE from 'three';
import type { Moteur } from './moteur';
import { habits, modele, Peloton } from './modeles';
import { C, col, hasard, matiere, mele, serre, sortie, studio, versDt, type Etat, type Vue } from './outils';

/** Le cortège roule vers nous en vraie 3D. Le nombre de motos à l'écran est celui qu'on réserve ; le curseur mène la première, les autres la suivent. */
const N = 10;
const ROUTE = /* glsl */ `varying vec3 vP; uniform float uA; uniform vec4 uX[${N}]; void main(){ vec2 p=vP.xz; float z=p.y-uA; float gr=fbm(vec2(p.x*7.,z*3.)),fl=smoothstep(.4,.66,fbm(vec2(p.x*.5,z*.18))); vec3 c=vec3(.008,.017,.06)+vec3(.014,.022,.06)*gr;
  float b=smoothstep(.07,.03,abs(abs(p.x)-9.)); float ax=smoothstep(.06,.03,abs(p.x))*step(.5,fract(z*.18)); c+=vec3(1.,.72,.3)*(b*.6+ax*.42)*(.7+.3*gr);
  for(int i=0;i<${N};i++){ vec2 d=p-uX[i].xy; float w=uX[i].w; if(w<.01) continue; if(d.y>.3){ float y=d.y-.6; float l=exp(-d.x*d.x*(1.3/(.4+y*.26)))*exp(-y*.26)*smoothstep(0.,1.4,y); c+=vec3(1.,.82,.54)*l*w*(.12+.34*gr+.25*fl)*(.8+.7*uH); for(int j=0;j<2;j++){ float x=d.x-(float(j)-.5)*.36; c+=vec3(1.,.9,.7)*w*exp(-x*x*34.)*exp(-y*.5)*(.10+.5*fl)*.55; } } vec2 o=d*vec2(1.7,.8); c*=1.-.8*w*exp(-dot(o,o)*1.5); }
  float f=smoothstep(-62.,-12.,p.y)*smoothstep(12.5,9.4,abs(p.x)); gl_FragColor=vec4(c,f*uV*.80*smoothstep(4.7,2.2,p.y)); }`;
export const cortege = (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 2, 0.1, 120), m = modele('moto-l'); scene.environment = studio(mo.r); scene.environmentRotation.set(0, 0.5, 0); let but = 10, vitesse = 6, dist = 0;
  const lieux = Array.from({ length: N }, () => new THREE.Vector4(0, -90, 0, 0)), mr = matiere(ROUTE, { uA: { value: 0 }, uX: { value: lieux } }, { depthTest: true }, 'varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }');
  const route = new THREE.Mesh(new THREE.PlaneGeometry(30, 80).rotateX(-Math.PI / 2), mr); route.position.z = -32; route.renderOrder = -4; scene.add(route); let p: Peloton, r2: Peloton;
  const r = hasard(3), motos = Array.from({ length: N }, (_, i) => ({ k: 0, ph: r() * 6, cote: i % 2 ? 1 : -1, rang: i >> 1, x: 0, g: 0, tx: 0, plein: 0 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), UN = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  const hg = new THREE.InstancedBufferGeometry(), pq = new THREE.PlaneGeometry(2, 2), HA = new Float32Array(N * 8), hA = new THREE.InstancedBufferAttribute(HA, 4); hg.index = pq.index; hg.setAttribute('position', pq.attributes.position); hg.setAttribute('uv', pq.attributes.uv); hg.setAttribute('a', hA); hg.instanceCount = N * 2;
  const mh = matiere('varying vec2 v; varying float k; void main(){ vec2 q=v*vec2(2.6,1.); float d=length(q); float a=pow(max(1.-d,0.),3.)*.75+.55*exp(-d*d*42.)+.30*exp(-abs(v.y)*34.)*pow(max(1.-abs(v.x),0.),2.4); gl_FragColor=vec4(vec3(1.,.92,.76)*a*k,1.); }', {}, { depthTest: true, blending: THREE.AdditiveBlending }, 'attribute vec4 a; varying vec2 v; varying float k; uniform float uH; void main(){ v=uv*2.-1.; k=a.w; vec4 p=modelViewMatrix*vec4(a.xyz,1.); float t=.46+.24*uH; p.xy+=position.xy*vec2(t*2.6,t); p.z+=.12; gl_Position=projectionMatrix*p; if(k<.01) gl_Position=vec4(9.); }'); const h = new THREE.Mesh(hg, mh); h.frustumCulled = false; h.renderOrder = 8; scene.add(h);
  // les réverbères et les filets de lumière filent sur les côtés
  const filets = Array.from({ length: 30 }, (_, i) => { const x = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 1), new THREE.MeshBasicMaterial({ color: col([C.or, C.orClair, C.rose, C.turquoise, C.lilas][i % 5]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); x.position.set((i % 2 ? 1 : -1) * (9.6 + r() * 4), 0.3 + r() * 3.4, -r() * 60); scene.add(x); return { m: x, v: 0.7 + r() * 0.7 }; });
  const passe = [0, 1].map(() => { const l = new THREE.PointLight('#ffc070', 26, 12, 1.4); scene.add(l); return l; }), lampe = new THREE.PointLight('#ffe2ac', 0, 10, 1.4); scene.add(lampe, new THREE.HemisphereLight('#5577ff', '#0a1236', 0.5));
  return { scene, cam, attend: [m], regle(o) { if (typeof o.nombre === 'number') but = o.nombre; }, clic() { vitesse += 18; },
    monte() { const a = habits(); (a.J as THREE.MeshStandardMaterial).envMapIntensity = 0.3; (a.V as THREE.MeshStandardMaterial).opacity = 0.1; p = new Peloton(m, a, N); r2 = new Peloton(m, a, N, true); r2.groupe.traverse((x) => { x.renderOrder = -6; }); scene.add(p.groupe, r2.groupe); },
    maj(e: Etat) {
      for (const x of [mr, mh]) { x.uniforms.uT.value = e.t; x.uniforms.uV.value = e.vu; x.uniforms.uH.value = e.hov; } vitesse = versDt(vitesse, 7 + e.hov * 12, 2.2, e.dt); dist += vitesse * e.dt; mr.uniforms.uA.value = dist;
      const a = e.l / e.h, large = serre((a - 0.7) / 1.3); cam.fov = a > 1.7 ? 30 : a > 1 ? 38 : 50; cam.aspect = a; cam.position.set(e.x * 0.9, 1.35 + e.y * 0.35, 8.2); cam.lookAt(e.x * 0.2, a > 1.2 ? 1.85 : 1.6, -6); cam.rotateZ(e.x * -0.02); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
      const tan = Math.tan((cam.fov * Math.PI) / 360) * a;
      motos.forEach((q, i) => {
        const la = i < but && e.vu > 0 ? 1 : 0; q.k = versDt(q.k, la && e.age > 0.14 * i ? 1 : 0, la ? 1.25 : 2, e.dt); const s = sortie(q.k), z = mele(la ? -70 : -50, 1.7 - q.rang * 2.7 - (i % 2) * 0.6, s) + Math.sin(e.t * 0.7 + q.ph) * 0.14 + e.hov * 0.5, d = cam.position.z - z, x0 = q.cote * d * tan * (mele(0.42, 0.33, large) + q.rang * mele(0.11, 0.135, large));
        const meneur = e.hov * e.x * 0.8, avant = q.x; q.x = versDt(q.x, meneur, 2.6 / (1 + q.rang * 0.55), e.dt); const dx = (q.x - avant) / Math.max(e.dt, 0.001); q.g = versDt(q.g, serre(dx * 0.22, -0.3, 0.3), 6, e.dt);
        v.set(x0 + q.x, 1, z).project(cam); const pr = e.hov * serre(1.4 - (Math.hypot((e.x - v.x) * a, e.y - v.y) * d) / 3.2); q.plein = versDt(q.plein, pr, 6, e.dt); q.tx = versDt(q.tx, serre(Math.atan2(cam.position.x + e.x * 2.2 - x0, d) * 0.8 * (0.25 + 0.75 * e.hov), -0.7, 0.7), 4, e.dt);
        M.compose(P.set(x0 + q.x, Math.sin(e.t * 17 + q.ph * 5) * 0.006 * (1 + e.hov), z), Q.setFromEuler(E.set(0, q.g * 0.8 - q.cote * 0.05, -q.g * 0.85 + Math.sin(e.t * 0.9 + q.ph) * 0.012)), UN); const f = q.k > 0.02 ? serre(q.k * 5) : 0; p.met(i, M, q.g * 0.5, q.tx, 0, f * (0.95 + q.plein)); r2.met(i, M, q.g * 0.5, q.tx, 0, f * 0.8);
        lieux[i].set(x0 + q.x, z + 0.4, 0, f * (0.8 + q.plein * 0.8)); for (let j = 0; j < 2; j++) { v.set((j - 0.5) * 0.35, 0.955, 1.07).applyMatrix4(M); HA.set([v.x, v.y, v.z, f * (0.5 + 0.55 * q.plein + 0.2 * serre(-z / 14))], (i * 2 + j) * 4); }
      }); p.envoie(); r2.envoie(); hA.needsUpdate = true;
      filets.forEach(({ m: x, v: w }) => { x.position.z += vitesse * w * 1.5 * e.dt; if (x.position.z > 7) x.position.z -= 66; x.scale.z = 0.6 + vitesse * 0.16; (x.material as THREE.MeshBasicMaterial).opacity = serre(vitesse / 20) * 0.7 * e.vu * serre((x.position.z + 58) / 20); });
      passe.forEach((l, i) => { l.position.set((i ? 1 : -1) * 6, 3.1, ((dist * 1 + i * 11) % 22) - 14); }); lampe.position.set(e.x * tan * 6, 1.3 + e.y * 1.4, 3.4); lampe.intensity = 12 * e.hov;
    } };
};
