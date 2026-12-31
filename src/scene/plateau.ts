import * as THREE from 'three';
import type { Moteur } from './moteur';
import { C, col, halo, image, laque, matiere, or3, serre, sortie, studio, versDt, type Etat, type Vue } from './outils';

/** Carte « plateau tournant » : la voiture tourne sous un rai de lumière ; on la fait pivoter à la main. */
const AUTO = /* glsl */ `uniform sampler2D uI; uniform float uF,uP,uMi,uB; vec4 vue(float f,vec2 u){ f=mod(f,16.); vec2 c=vec2(mod(f,4.),floor(f/4.)); return texture2D(uI,(vec2(c.x,3.-c.y)+clamp(u,.002,.998))/4.); }
void main(){ vec2 u=vU; if(uMi>.5) u.y=1.-u.y; float i=floor(uF),k=smoothstep(.25,.75,fract(uF)); vec4 a=vue(i,u),b=vue(i+1.,u); vec4 t=vec4(mix(a.rgb*a.a,b.rgb*b.a,k),mix(a.a,b.a,k)); t.rgb/=max(t.a,.001); float l=dot(t.rgb,vec3(.33));
  float ba=exp(-pow((u.x-uB+(u.y-.5)*.35)*7.,2.)); vec3 c=t.rgb*(1.12+.25*uH)+vec3(1.,.86,.6)*ba*smoothstep(.12,.8,l)*.75; c+=vec3(.05,.1,.3)*(1.-l)*.2; float al=t.a*uP; if(uMi>.5) al*=.34*smoothstep(.45,1.,vU.y); gl_FragColor=vec4(c,al); }`;
const SOMMETS = 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }';
const DISQUE = /* glsl */ `uniform float uA; void main(){ vec2 p=(vU-.5)*2.; float r=length(p),an=atan(p.y,p.x)+uA; if(r>1.) discard; float d=fbm(p*6.); vec3 c=mix(vec3(.03,.075,.3),vec3(.012,.03,.14),r);
  float o=smoothstep(.006,.0,abs(r-.94))+smoothstep(.004,.0,abs(r-.88)); float s=abs(sin(an*12.)); float dent=smoothstep(.02,.0,abs(r-.62-.09*pow(s,.7))); float ray=smoothstep(.05,.0,abs(sin(an*24.)))*smoothstep(.8,.82,r)*smoothstep(.88,.86,r); o=max(o,max(dent*.8,ray));
  float lu=pow(.5+.5*cos(atan(p.y,p.x)-uT*.8),6.); c+=vec3(1.,.72,.32)*o*(.35+1.1*lu+.5*uH); c+=vec3(.5,.55,.9)*exp(-dot(p,p)*3.)*.16*(1.+uH); gl_FragColor=vec4(c,smoothstep(1.,.985,r)*uV); }`;

export const plateau = (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(27, 1.6, 0.1, 40), tout = new THREE.Group(); scene.add(tout); scene.environment = studio(mo.r);
  const md = matiere(DISQUE, { uA: { value: 0 } }, { depthTest: true }, SOMMETS), disque = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), md); disque.rotation.x = -Math.PI / 2; tout.add(disque);
  const anneau = new THREE.Mesh(new THREE.TorusGeometry(2.33, 0.035, 14, 120), or3()); anneau.rotation.x = Math.PI / 2; tout.add(anneau); const socle = new THREE.Mesh(new THREE.CylinderGeometry(2.31, 2.24, 0.14, 90, 1, true), laque('#0a1a5a', { roughness: 0.16 })); socle.position.y = -0.075; tout.add(socle);
  const perles = Array.from({ length: 24 }, (_, i) => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.032, 12, 10), new THREE.MeshBasicMaterial({ color: '#fff' })); const a = (i / 24) * Math.PI * 2; m.position.set(Math.cos(a) * 2.29, -0.08, Math.sin(a) * 2.29); tout.add(m); return m; });
  const auto = [0, 1].map((mi) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(5.7, 5.7 * 348 / 640), matiere(AUTO, { uI: { value: image('tour-maybach') }, uF: { value: 2 }, uP: { value: 0 }, uMi: { value: mi }, uB: { value: -1 } }, { depthTest: false }, SOMMETS)); m.renderOrder = mi ? 1 : 3; tout.add(m); return m; });
  const cone = halo('#ffe2ad', 4.2, 0.3); cone.position.set(0, 1.0, -0.6); cone.renderOrder = 0; tout.add(cone);
  let angle = 2, vit = 9, fondu = 0, cle = 'maybach', veut = 'maybach', prise = 0;
  return { scene, cam, attend: [image('tour-maybach')], regle(o) { if (typeof o.auto === 'string') { veut = o.auto; image(`tour-${veut}`); } }, clic() { vit += 14; },
    maj(e: Etat) {
      if (e.vu <= 0) return; const v = sortie(e.vu); for (const m of [md, ...auto.map((a) => a.material)]) { m.uniforms.uT.value = e.t; m.uniforms.uH.value = e.hov; m.uniforms.uV.value = v; }
      if (cle !== veut) { fondu = versDt(fondu, 0, 11, e.dt); vit = 16; if (fondu < 0.04 && image(`tour-${veut}`).image) { cle = veut; const t = image(`tour-${cle}`); auto.forEach((a) => { a.material.uniforms.uI.value = t; }); } } else fondu = versDt(fondu, 1, 3.2, e.dt);
      // au repos elle tourne lentement ; sous la main, elle suit
      prise = versDt(prise, e.vx * 2.6 * e.hov, 14, e.dt); vit = versDt(vit, 0.75 * (1 - e.hov), 2.1, e.dt); angle += (vit + prise) * e.dt;
      const f = ((angle % 16) + 16) % 16, a = -(angle / 16) * Math.PI * 2; md.uniforms.uA.value = a; perles.forEach((p, i) => { const l = 0.5 + 0.5 * Math.sin(e.t * 2.6 - i * 0.52); (p.material as THREE.MeshBasicMaterial).color.set(i % 6 === 0 ? C.rose : i % 6 === 3 ? C.turquoise : C.orClair).multiplyScalar(0.25 + l * 1.6 + e.hov); });
      const loin = e.l / e.h < 1.25 ? 1.25 / (e.l / e.h) : 1; cam.position.set(e.x * 0.35, 2.35 + e.y * 0.3, 9.6 * loin); cam.lookAt(0, 0.62, 0);
      auto.forEach((m, i) => { const u = m.material.uniforms; u.uF.value = f; u.uP.value = fondu * v; u.uB.value = ((e.t * 0.34) % 2.2) - 0.6 + (e.hov ? e.x * 0.15 : 0); m.position.set((1 - v) * 5 + (1 - fondu) * -1.2, i ? -0.52 : 0.92 + (1 - fondu) * 0.12, 0.25); m.lookAt(cam.position.x, m.position.y, cam.position.z); if (i) m.position.y = -0.76; });
      cone.material.uniforms.uF.value = (0.18 + 0.16 * e.hov) * v; (cone.material.uniforms.uC.value as THREE.Color).copy(col('#ffe2ad')); tout.position.y = (1 - serre(e.vu * 1.4)) * -1.4;
    } };
};
