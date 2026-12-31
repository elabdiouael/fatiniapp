import * as THREE from 'three';
import type { Moteur } from './moteur';
import { C, col, halo, hasard, image, matiere, mele, serre, sortie, versDt, type Etat, type Vue } from './outils';

/** Carte « route » : le cortège roule vers nous. Le nombre de motos à l'écran est celui qu'on réserve. */
const ROUTE = /* glsl */ `varying vec3 vP; varying float vY; uniform float uA,uP; uniform vec2 uX[10]; uniform float uI[10]; void main(){ vec2 p=vP.xz; float z=p.y-uA; float gr=fbm(vec2(p.x*7.,z*3.)); vec3 c=vec3(.018,.036,.12)+vec3(.02,.035,.1)*gr;
  float b=smoothstep(.05,.02,abs(abs(p.x)-6.4)); float ax=smoothstep(.045,.02,abs(p.x))*step(.5,fract(z*.22)); c+=vec3(1.,.72,.3)*(b*.75+ax*.5);
  for(int i=0;i<10;i++){ vec2 d=p-uX[i]; if(d.y>0.){ float l=exp(-d.x*d.x*(1.1/(.35+d.y*.22)))*exp(-d.y*.4)*smoothstep(0.,1.6,d.y); c+=vec3(1.,.8,.5)*l*uI[i]*(.1+.22*gr)*(.6+.8*uH); } c-=vec3(.03)*exp(-dot(d,d)*4.)*uI[i]; }
  c+=vec3(1.,.55,.2)*.05*exp(-abs(p.x)*.6)*gr; float f=smoothstep(-34.,-5.,p.y)*smoothstep(7.6,4.8,abs(p.x)+max(p.y-1.,0.)*.8); gl_FragColor=vec4(c,f*uV*uP*smoothstep(-1.,-.68,vY)); }`;
const PHOTO = 'varying float vY; uniform sampler2D uI; uniform float uP,uK,uMi; void main(){ vec2 u=vU; if(uMi>.5) u.y=1.-u.y; vec4 t=texture2D(uI,u); float l=dot(t.rgb,vec3(.33)); vec3 c=t.rgb*mix(vec3(.8,.95,1.5),vec3(1.15,1.06,.95),smoothstep(.05,.45,l))*(1.15+.35*uH); c=mix(vec3(.03,.07,.27),c,uK); float a=t.a*uP; if(uMi>.5) a*=.42*pow(vU.y,2.2)*smoothstep(-1.,-.68,vY); gl_FragColor=vec4(c,a); }';
const SOMMETS = 'varying vec2 vU; varying float vY; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); vY=gl_Position.y/gl_Position.w; }';

export const cortege = (_: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 2, 0.1, 80), N = 10; let but = 10, vitesse = 0, dist = 0, cx = 0;
  const lieux = Array.from({ length: N }, () => new THREE.Vector2(0, -60)), forces = Array(N).fill(0);
  const mr = matiere(ROUTE, { uA: { value: 0 }, uP: { value: 1 }, uX: { value: lieux }, uI: { value: forces } }, { depthTest: true }, 'varying vec2 vU; varying vec3 vP; varying float vY; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; vY=gl_Position.y/gl_Position.w; }');
  const route = new THREE.Mesh(new THREE.PlaneGeometry(22, 44, 8, 40), mr); route.rotation.x = -Math.PI / 2; route.position.z = -17; route.renderOrder = -2; scene.add(route);
  const r = hasard(3), motos = Array.from({ length: N }, (_, i) => {
    const g = new THREE.Group(), gauche = i % 2 === 0, tex = image(gauche ? 'moto-g1' : 'moto-d1'), l = (gauche ? 520 : 560) / 790 * 1.75;
    const fait = (mi: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(l, 1.75), matiere(PHOTO, { uI: { value: tex }, uP: { value: 0 }, uK: { value: 1 }, uMi: { value: mi } }, { depthTest: true }, SOMMETS)); m.position.y = mi ? -0.82 : 0.84; return m; };
    const corps = new THREE.Group(), haut = fait(0), bas = fait(1); corps.add(haut); g.add(corps, bas); bas.renderOrder = -1;
    const h = [0, 1].map((k) => { const x = halo('#fff0cf', 0.55, 1); x.position.set(((gauche ? 0.223 + k * 0.25 : 0.518 + k * 0.225) - 0.5) * l, 0.915, 0.03); corps.add(x); return x; });
    g.position.z = -60; scene.add(g); return { g, corps, haut, bas, h, k: 0, ph: r() * 6, z0: -Math.floor(i / 2) * 1.55, cote: gauche ? -1 : 1, rang: Math.floor(i / 2) };
  });
  // filets de lumière qui filent sur les côtés, de plus en plus vite
  const filets = Array.from({ length: 26 }, (_, i) => { const m = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.018, 1), new THREE.MeshBasicMaterial({ color: col([C.or, C.orClair, C.rose, C.turquoise, C.lilas][i % 5]), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false })); m.position.set((i % 2 ? 1 : -1) * (3.4 + r() * 3), 0.2 + r() * 2.2, -r() * 34); scene.add(m); return { m, v: 0.7 + r() * 0.7 }; });
  return { scene, cam, attend: [image('moto-g1'), image('moto-d1')], regle(o) { if (typeof o.nombre === 'number') but = o.nombre; }, clic() { vitesse += 16; },
    maj(e: Etat) {
      mr.uniforms.uT.value = e.t; mr.uniforms.uV.value = e.vu; mr.uniforms.uH.value = e.hov; vitesse = versDt(vitesse, 5 + e.hov * 11, 2.2, e.dt); dist += vitesse * e.dt; mr.uniforms.uA.value = dist; cx = versDt(cx, e.x * 0.75, 2.4, e.dt); const pench = (e.x * 0.75 - cx) * -0.16;
      const a = e.l / e.h; cam.fov = a > 1.7 ? 30 : a > 1 ? 38 : 47; cam.position.set(e.x * 0.35, 1.32 + e.y * 0.16, a > 1.2 ? 5.7 : 6.3); cam.lookAt(e.x * 0.12, a > 1.2 ? 1.62 : 1.5, -4); cam.updateProjectionMatrix();
      motos.forEach((m, i) => {
        const la = i < but && e.vu > 0 ? 1 : 0, vite = la ? 1.15 : 1.9; m.k = versDt(m.k, la && e.age > 0.12 * i ? 1 : 0, vite, e.dt); const z = mele(-46, m.z0, sortie(m.k)) + Math.sin(e.t * 0.7 + m.ph) * 0.1 + e.hov * 0.25;
        const large = serre((a - 0.7) / 1.3), dq = 5.7 - m.z0, x0 = m.cote * dq * (mele(0.125, 0.165, large) + m.rang * mele(0.05, 0.082, large)); m.g.position.set(x0 * mele(0.4, 1, m.k) + cx * (1 - i * 0.035) + Math.sin(e.t * 0.5 + m.ph) * 0.04, 0, z); m.corps.rotation.z = pench + Math.sin(e.t * 0.9 + m.ph) * 0.012; m.corps.position.y = Math.sin(e.t * 13 + m.ph * 5) * 0.006 * (1 + e.hov);
        const p = serre(m.k * 6), loin = serre(1 + (z + 1) / 17, 0.25, 1); for (const x of [m.haut, m.bas]) { x.material.uniforms.uP.value = p; x.material.uniforms.uK.value = loin; x.material.uniforms.uH.value = e.hov; }
        const f = p * (0.5 + 0.3 * e.hov) * (0.94 + 0.06 * Math.sin(e.t * 17 + m.ph)); m.h.forEach((h) => { h.material.uniforms.uF.value = f; h.scale.setScalar(0.5 + 0.3 * e.hov + 0.3 * (1 - loin)); }); lieux[i].set(m.g.position.x, z + 0.3); forces[i] = p;
        m.haut.renderOrder = 10 - Math.floor(i / 2) * 2; m.h.forEach((h) => { h.renderOrder = 11 - Math.floor(i / 2) * 2; });
      });
      filets.forEach(({ m, v }) => { m.position.z += vitesse * v * 1.5 * e.dt; if (m.position.z > 5) m.position.z -= 38; m.scale.z = 0.5 + vitesse * 0.13; (m.material as THREE.MeshBasicMaterial).opacity = serre(vitesse / 22) * 0.75 * e.vu * serre((m.position.z + 34) / 12); });
    } };
};
