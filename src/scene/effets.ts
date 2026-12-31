import * as THREE from 'three';
import type { Moteur } from './moteur';
import { C, col, commun, depasse, halo, matiere, quad, serre, sortie, studio, TOUCHES, versDt, type Etat, type Vue } from './outils';
import { ombre } from './autos';
import { habits, modele, objet } from './modeles';
import { Feux } from './feux';
import { Fontaine } from './fontaine';

const pixels = () => new THREE.OrthographicCamera(-1, 1, 1, -1, -900, 900);
/** Un objet Blender posé devant une carte peinte : ses unités deviennent des pixels. */
const devant = (o: THREE.Object3D) => { o.traverse((x) => { if (x instanceof THREE.Mesh) { x.renderOrder = 3; (x.material as THREE.Material).transparent = true; } }); return o; };
const ortho = () => new THREE.OrthographicCamera(-1, 1, 1, -1, -10, 10);
const regleOrtho = (c: THREE.OrthographicCamera, e: Etat) => { if (c.right !== e.l / 2 || c.top !== e.h / 2) { c.left = -e.l / 2; c.right = e.l / 2; c.top = e.h / 2; c.bottom = -e.h / 2; c.updateProjectionMatrix(); } };

/** Carte « hublot » : le ciel et l'eau qui le reflète. Les gerbes éclatent là où passe le curseur. */
export const hublot = (_: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = ortho(), k = new THREE.Vector4(0, 0, 100, 1), k2 = new THREE.Vector4(0, 0, 100, 0.34), feux = new Feux(8, k), reflet = new Feux(8, k2); let suite = 0.5, tour = 0, lx = 0, ly = 0;
  const m = matiere(/* glsl */ `uniform vec3 uF; void main(){ vec2 p=(vU-.5)*uR; float R=min(uR.x,uR.y)*.5-10.; R*=uV*(2.-uV); float d=length(p)-R; vec2 q=p/R; float eau=smoothstep(-.42,-.44,q.y);
    float nu=fbm(q*2.4+vec2(uT*.05,0.)); vec3 c=mix(vec3(.02,.06,.27),vec3(.055,.15,.52),smoothstep(1.,-.5,q.y)); c+=uF*(.1+.5*smoothstep(.35,.8,nu)); vec3 w=vec3(.012,.035,.17)+uF*.16*bruit(vec2(q.x*9.,q.y*34.-uT*1.4)); w+=vec3(1.,.75,.35)*.12*pow(bruit(vec2(q.x*14.,q.y*42.+uT)),5.)*6.; c=mix(c,w,eau); c+=vec3(1.,.7,.35)*.5*exp(-abs(q.y+.43)*46.);
    float a=smoothstep(1.,-1.,d); c*=1.-smoothstep(-.42*R,0.,d)*.45; float an=atan(p.y,p.x); float o=smoothstep(3.4+uH*2.,2.,abs(d)); vec3 orr=vec3(1.,.74,.34)*(.55+1.4*pow(.5+.5*cos(an-uT*.9),8.)+.5*uH); float cr=smoothstep(1.2,0.,abs(d+9.))*step(.5,fract(an*19.1)); c+=orr*cr*.7; c=mix(c,orr,o); float ex=exp(-max(d,0.)*.09)*.32*(1.+uH); gl_FragColor=vec4(d>2.?orr*ex:c,max(a,max(o,d>0.?ex:0.))*smoothstep(0.,.2,uV)); }`, { uF: { value: new THREE.Vector3() } });
  const p = new THREE.Mesh(quad, m); p.frustumCulled = false; p.renderOrder = -1; scene.add(p, feux.groupe, reflet.groupe);
  const tire = (e: Etat, x: number, y: number, r: number) => { const R = k.z, c = TOUCHES[tour++ % TOUCHES.length], f = tour % 2 ? C.or : C.orClair, bas = -R * 0.43; y = Math.max(y, -R * 0.1); feux.tire(x, y, r, c, { fin: f, bas, monte: e.hov > 0.5 ? 0.45 : 0.8 }); reflet.tire(x, 2 * bas - y, r * 0.8, c, { fin: f, bas, monte: e.hov > 0.5 ? 0.45 : 0.8, chute: -0.1 }); };
  return { scene, cam, clic(e) { for (let i = 0; i < 3; i++) tire(e, (e.x * e.l) / 2 + (i - 1) * k.z * 0.4, (e.y * e.h) / 2 + (i === 1 ? 30 : 0), k.z * 0.42); },
    maj(e) {
      regleOrtho(cam, e); commun(m, e); k.z = Math.min(e.l, e.h) * 0.5 - 14; k2.z = k.z; k.w = 1; (reflet.clip as THREE.Vector4).w = 0.32;
      const loin = Math.hypot(e.x - lx, e.y - ly); if (e.vu > 0.6 && ((suite -= e.dt) < 0 || (e.hov > 0.5 && loin > 0.45))) { suite = e.hov > 0.5 ? 0.8 : 1.5; lx = e.x; ly = e.y; const h = e.hov > 0.5; tire(e, h ? (e.x * e.l) / 2 : (Math.random() - 0.5) * k.z * 1.1, h ? (e.y * e.h) / 2 : k.z * (0.15 + Math.random() * 0.45), k.z * (0.3 + Math.random() * 0.22)); }
      feux.maj(e.dt, e.ratio); reflet.maj(e.dt, e.ratio); m.uniforms.uF.value.set(feux.lueur.r, feux.lueur.g, feux.lueur.b);
    } };
};

/** Carte « orgue » : sept jets de flamme dans une arche. Le curseur joue leur hauteur, comme un clavier. */
export const orgue = (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = pixels(), bec = modele('bec'), becs = Array.from({ length: 7 }, () => new THREE.Group()), h = Array(7).fill(0) as number[]; let tout = 0; scene.environment = studio(mo.r); scene.add(...becs);
  const m = matiere(/* glsl */ `uniform float uJ[7]; void main(){ vec2 p=(vU-.5)*uR; vec2 b=uR*.5-9.; float d=arche(p,b); vec2 q=vec2(p.x,p.y+b.y)/uR.y; vec3 c=mix(vec3(.05,.02,.12),vec3(.02,.05,.24),smoothstep(0.,.8,q.y)); float s=.115; float fe=0.;
    for(int i=0;i<7;i++){ float x=(float(i)-3.)/3.*(b.x/uR.y)*.82; vec2 f=vec2((q.x-x)*1.5,q.y-s)/.66; float k=jet(f,uJ[i],uT*.9+float(i)*2.3,float(i)); vec3 t=mix(vec3(1.,.4,.08),mix(vec3(.15,.95,.8),vec3(1.,.25,.5),step(.5,fract(float(i)*.5))),clamp(uJ[i]*1.5-.85,0.,.75)); c=max(c,rampe(k*.95,t)); fe+=uJ[i]*exp(-pow((q.x-x)*9.,2.)); }
    float sol=smoothstep(s+.004,s-.004,q.y); c=mix(c,vec3(.02,.03,.1)+vec3(1.,.5,.18)*fe*.42*bruit(vec2(q.x*70.,q.y*30.-uT*2.))*smoothstep(0.,s,q.y),sol); c+=vec3(1.,.75,.4)*smoothstep(.004,.0,abs(q.y-s))*.7; c+=vec3(1.,.42,.12)*fe*.05*exp(-q.y*1.6);
    vec2 e=vec2(q.x*30.,q.y*22.-uT*2.6); vec2 ie=floor(e); float r=fract(sin(dot(ie,vec2(41.3,17.7)))*4375.5); if(r>.93) c+=vec3(1.,.7,.3)*smoothstep(.16,.02,length(fract(e)-.5-vec2(sin(uT*3.+r*60.)*.25,0.)))*fe*(1.-q.y);
    float a=smoothstep(1.,-1.,d); vec3 orr=vec3(1.,.74,.34)*(.5+1.5*pow(.5+.5*sin(p.y*.012-uT*1.6),10.)+.6*uH); float o=smoothstep(3.2+uH*2.,1.8,abs(d)); c=mix(c,orr,o); c+=orr*smoothstep(1.3,0.,abs(d+10.))*.6; float ex=exp(-max(d,0.)*.09)*.3*(1.+uH); gl_FragColor=vec4(d>2.?orr*ex:c,max(a,max(o,d>0.?ex:0.))*smoothstep(0.,.25,uV)); }`, { uJ: { value: h } });
  const p = new THREE.Mesh(quad, m); p.frustumCulled = false; scene.add(p);
  return { scene, cam, attend: [bec], clic() { tout = 1; }, monte() { const x = habits(); becs.forEach((g) => g.add(devant(objet(bec, x).tout))); }, maj(e) { commun(m, e); regleOrtho(cam, e); tout = versDt(tout, 0, 1.6, e.dt); for (let i = 0; i < 7; i++) { const g = becs[i], S = e.h * 0.23; g.position.set(((i - 3) / 3) * (e.l / 2 - 9) * 0.82, 9 - e.h / 2 + e.h * (0.115 - 0.056) - (1 - serre((e.age - i * 0.08) / 0.5)) * S * 0.4, 0); g.scale.setScalar(S * (1 + 0.12 * h[i])); g.rotation.set(0.32, e.t * 0.4 + i, 0); const x = ((i - 3) / 3) * 0.8, seq = e.age < 0.5 + i * 0.13 ? 0 : 0.42 + 0.3 * Math.max(0, Math.sin(e.t * 2.1 - i * 0.9)), main = Math.exp(-(((e.x - x) / 0.24) ** 2)) * serre((e.y + 1.1) / 1.7) * 1.25; h[i] = versDt(h[i], Math.max(seq * (1 - e.hov * 0.45), main * e.hov, tout * 1.15), 7, e.dt); } } };
};

/** Sans cadre : deux machines à étincelles froides posées sur leur ligne d'or. Le curseur les couche et les fait monter. */
export const etincelles = (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 0.1, 30); scene.environment = studio(mo.r); const boite = modele('cube'); let coup = 0;
  const m = [-1, 0, 1].map((k) => { const g = new THREE.Group(); const f = new Fontaine(520, [C.turquoise, C.or, C.lilas][k + 1], 0.026); f.points.position.y = 0.26; const h = halo('#ffe7b0', 0.9); h.position.y = 0.36; g.add(f.points, h, ombre(0.8, 0.8, 0.6)); g.position.set(k * 0.92, 0, k ? 0 : -0.35); scene.add(g); return { g, f, h, k }; });
  return { scene, cam, attend: [boite], clic() { coup = 1.3; }, monte() { const x = habits(); m.forEach(({ g, k }) => { const o = objet(boite, x).tout; o.rotation.y = 0.5 * k + 0.4; o.scale.setScalar(1.08); g.add(o); }); }, maj(e) {
    const loin = e.l / e.h < 0.95 ? 0.95 / (e.l / e.h) : 1; cam.position.set(e.x * 0.3, 1.25 + e.y * 0.12, 5.1 * loin); cam.lookAt(0, 1.02, 0); coup = versDt(coup, 0, 1.5, e.dt);
    m.forEach(({ g, f, h, k }) => { const a = depasse(serre((e.age - (k + 1) * 0.15) / 0.7)); g.scale.setScalar(Math.max(0.001, a)); const main = e.hov * Math.exp(-(((e.x * 1.4 - k * 0.92) / 0.75) ** 2)); f.force = e.age < 0.8 + (k + 1) * 0.2 ? 0 : serre(0.4 + 0.16 * Math.sin(e.t * 1.4 + k * 2.1) + main * 0.62 + coup, 0, 1.35); f.vent = e.hov * serre(e.vx * 0.35 + (e.x - k * 0.6) * 0.5, -1.6, 1.6); f.ouvert = 0.075 + 0.08 * main; f.maj(e.t, e.ratio, e.h); h.material.uniforms.uF.value = f.force * 0.9; });
  } };
};

/** Fumigène : une fumée de couleur que la main traverse et écarte. */
export const fumee = (mo: Moteur): Vue => {
  const tube = modele('fumi'), main = new THREE.Group(), scene = new THREE.Scene(), cible = col(C.rose), teinte = col(C.rose), mains = Array.from({ length: 6 }, () => new THREE.Vector3(0, 0, 0)); let n = 0, pose = 0;
  const m = matiere(/* glsl */ `uniform vec3 uC,uW[6]; void main(){ vec2 q=(vU-vec2(.5,.16))*vec2(uR.x/uR.y,1.); vec2 g=q; float trou=0.; for(int i=0;i<6;i++){ vec2 d=q-uW[i].xy; float k=exp(-dot(d,d)*34.)*uW[i].z; g-=d*k*1.5; trou+=k; }
    float t=uT*.32; float w=.1+.62*pow(clamp(g.y,0.,1.),.75); vec2 s=vec2(g.x*2.3,g.y*2.1-t*1.5); float a=fbm(s+vec2(fbm(s*1.1+t),fbm(s*1.3-t+4.))*1.5); float b=fbm(s*1.9+a*2.2-vec2(0.,t)); float x=(g.x+(a-.5)*.34*g.y*1.6)/w; float de=(1.-smoothstep(.25,1.,abs(x)))*smoothstep(.2,.72,a*.62+b*.6)*smoothstep(-.02,.1,g.y)*(1.-smoothstep(.45,.84,g.y+(b-.5)*.3)); de*=smoothstep(0.,1.,uV*2.2-g.y*1.1); de*=1.-clamp(trou,0.,.85);
    vec2 f=q-vec2(0.,.035); float r=length(f*vec2(1.,.8)); float l=exp(-r*3.6)*(.9+.1*sin(uT*23.)); vec3 c=uC*(.32+.95*b)+vec3(1.,.95,.9)*pow(b,4.)*.5; c+=mix(uC,vec3(1.),.45)*l*1.25; float co=exp(-r*30.)*2.+exp(-r*9.)*.35; vec2 e=f*rotation(uT*.7); gl_FragColor=vec4(c*de+mix(uC,vec3(1.,.95,.85),.7)*co*uV,clamp(de*.86+co,0.,1.)); }`.replace('rotation(', 'tourne('), { uC: { value: teinte }, uW: { value: mains } });
  const p = new THREE.Mesh(quad, m); p.frustumCulled = false; scene.add(p); const cam = pixels(); scene.environment = studio(mo.r); scene.add(main);
  return { scene, cam, attend: [tube], monte() { main.add(devant(objet(tube, habits()).tout)); }, regle(o) { if (typeof o.couleur === 'string') cible.copy(col(o.couleur)); }, clic(e) { mains.forEach((w, i) => w.set((e.x * e.l) / 2 / e.h + Math.cos(i) * 0.12, (e.y + 1) / 2 - 0.16 + Math.sin(i) * 0.12, 1.2)); }, maj(e) { commun(m, e); regleOrtho(cam, e); { const S = e.h * 0.4; main.scale.setScalar(S); main.position.set(0, -e.h / 2 + e.h * 0.185 - S * 0.345 * sortie(e.age / 0.8), 0); main.rotation.set(0.25, e.t * 0.7, Math.sin(e.t * 0.8) * 0.06 + e.x * -0.18 * e.hov); } teinte.lerp(cible, 1 - Math.exp(-3 * e.dt)); mains.forEach((w) => { w.z *= Math.exp(-1.5 * e.dt); w.y += 0.09 * e.dt; }); if ((pose -= e.dt) < 0 && e.hov > 0.2) { pose = 0.09; mains[n++ % 6].set((e.x * e.l) / 2 / e.h, (e.y + 1) / 2 - 0.16, e.hov * serre(0.45 + Math.hypot(e.vx, e.vy) * 0.4)); } } };
};

