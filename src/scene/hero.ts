import * as THREE from 'three';
import type { Moteur } from './moteur';
import { C, depasse, hasard, image, matiere, quad, serre, sortie, studio, versDt, type Etat, type Vue } from './outils';
import { Feux } from './feux';
import { habits, modele, Peloton, pieces } from './modeles';

/**
 * L'ouverture : une allée en vraie 3D. Le palais a été rendu dans Blender en trois lumières séparées (lanternes, flammes, ciel) que l'on dose ici en direct :
 * une gerbe rose rend la façade rose. Les motos et les lettres d'or sont des modèles : elles tournent, elles prennent la lumière du curseur.
 */
const Z = -26, HORIZON = 0.3, N = 8, PLACES = [-3.5567, -3.0917, -2.7148, -2.2123, -1.7924, -1.1314, -0.5578, -0.0729, 0.6042, 1.1519, 1.6581, 2.0472, 2.5332, 3.0512, 3.5361, -2.256, -1.7594, -1.4966, -1.0041, -0.4817, -0.0286, 0.4107, 0.9546, 1.2679, 1.6258, 2.1497];
/** mots : première et dernière lettre dans PLACES. */
const MOTS: [number, number][] = [[0, 4], [5, 7], [8, 14], [15, 25]];
const UNI = 'uniform sampler2D uOr,uFx; uniform vec3 uCi; uniform float uE,uFl,uPh;';
/** Couleur de la façade au point (x, y) en mètres. */
const FACADE = /* glsl */ `
vec2 replie(float x){ float a=abs(x),s=sign(x); if(a>15.2) a-=8.2; return vec2(a*s,1.); }
vec4 facade(vec2 m,float flou){ float x=replie(m.x).x; vec2 u=vec2((x+16.)/32.,(m.y+.4)/14.); vec4 o=texture2D(uOr,u,flou); vec3 c=o.rgb*o.rgb*vec3(1.75,1.6,1.4); float f=texture2D(uFx,vec2(u.x,u.y*.5+.5),flou).r,k=texture2D(uFx,vec2(u.x,u.y*.5),flou).r; f=f*f*2.; k=k*k*1.2;
  float vague=smoothstep(0.,.5,uE*1.5-abs(m.x)/30.); c*=vague*(.94+.06*sin(uT*6.+m.x)*sin(uT*2.7)); c+=vec3(1.,.46,.13)*f*uFl*.75+uCi*k*1.5+vec3(1.,.86,.62)*k*uPh; return vec4(c,o.a); }
vec3 ton(vec3 x){ x=1.-exp(-x*1.55); return pow(max(x,0.),vec3(1./2.2)); }`;
const PLAQUE_V = `varying vec2 vU; varying vec2 vM; uniform sampler2D uPr; float rep(float x){ float a=abs(x),s=sign(x); if(a>15.2) a-=8.2; return a*s; }
void main(){ vM=position.xy; vec2 u=vec2((rep(position.x)+16.)/32.,(position.y+.4)/14.); float d=(texture2D(uPr,u).r*16.+21.)/27.; vec3 o=vec3(0.,1.55,27.); vec3 p=o+(vec3(position.xy,0.)-o)*d; vU=u; gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.); }`;
const CIEL = /* glsl */ `uniform vec3 uCi; uniform vec2 uFo; uniform float uE,uHo; void main(){ vec2 p=(vU*2.-1.)*vec2(uR.x/uR.y,1.); float y=vU.y*2.-1.-uHo, h=clamp(y/1.2,0.,1.); vec3 c=mix(vec3(.10,.17,.50),vec3(.016,.034,.17),pow(h,.55)); float cime=.035+.05*fbm(vec2(p.x*5.,3.))+.02*fbm(vec2(p.x*31.,9.)); c=mix(vec3(.018,.036,.125),c,smoothstep(cime-.008,cime+.012,y)); if(y<0.) c=vec3(.014,.028,.10);
  c+=vec3(.75,.38,.14)*exp(-pow(max(y,0.)*3.4,1.2))*exp(-p.x*p.x*.55)*uE*.75; float n=fbm(vec2(p.x*1.5-uT*.02,y*3.2+uT*.006)); c+=vec3(.06,.09,.24)*smoothstep(.45,.85,n)*smoothstep(0.,.5,y);
  float f=length(p-uFo); c+=uCi*(exp(-f*f*3.2)*(.05+.34*smoothstep(.35,.8,n))+.012)*step(0.,y);
  vec2 g=p*46.; vec2 e=floor(g); float r=fract(sin(dot(e,vec2(12.9,78.2)))*43758.5); if(r>.965&&y>.12) c+=vec3(.85,.9,1.)*smoothstep(.36,.0,length(fract(g)-.5-.25*vec2(fract(r*91.)-.5,fract(r*57.)-.5)))*(.35+.4*sin(uT*(.7+r*2.)+r*900.))*smoothstep(.12,.7,y);
  gl_FragColor=vec4(c*smoothstep(0.,.3,uV+.1),1.); }`;
const SOL = /* glsl */ `varying vec3 vP; ${UNI} uniform vec3 uCam; uniform float uJ[5]; uniform vec4 uB[${N}]; uniform vec2 uCu; uniform float uLu; ${FACADE}
void main(){ vec3 V=normalize(vP-uCam); float d=length(vP-uCam); vec2 q=vP.xz; vec2 t=q/1.5; t.x+=.5*step(1.,mod(t.y,2.)); vec2 g=abs(fract(t)-.5); float fw=fwidth(t.y)+.004; float joint=max(smoothstep(.5-.012-fw,.5,g.x),smoothstep(.5-.012-fw,.5,g.y))*smoothstep(26.,6.,d);
  float grain=fbm(q*1.7),veine=fbm(q*vec2(.8,2.3)+grain*2.); float ri=(fbm(q*vec2(2.6,1.1)+vec2(0.,uT*.12))-.5); float flaque=smoothstep(.36,.62,fbm(q*.35+4.));
  vec3 r=normalize(vec3(V.x+ri*.035,-V.y,V.z)); float fres=.16+.84*pow(1.-max(-V.y,0.),3.2);
  float tm=(${Z.toFixed(1)}-vP.z)/r.z; vec2 h=vP.xy+r.xy*tm; h.x+=ri*tm*.05; vec3 re=vec3(0.); float esp=(.25+.9*(1.-flaque))*(.4+tm*.035);
  for(int i=0;i<4;i++){ float s=(float(i)-1.2)*esp; vec2 m=vec2(h.x,h.y+s); if(m.y>0.&&m.y<13.4&&abs(m.x)<23.2){ vec4 f=facade(m,1.6); re+=f.rgb*f.a*.25; } }
  re+=vec3(.012,.026,.11)*(.6+.4*grain)+uCi*.10;
  for(int i=0;i<5;i++){ float zf=${(Z + 4.6).toFixed(1)}; float tf=(zf-vP.z)/r.z; vec2 k=vP.xy+r.xy*tf; float x=k.x-(float(i)-2.)*1.75; re+=vec3(1.,.55,.18)*uJ[i]*exp(-x*x*(2.2))*smoothstep(-1.,1.,k.y)*exp(-max(k.y-1.,0.)*.42)*1.5; }
  for(int i=0;i<${N};i++){ vec4 b=uB[i]; if(b.w<.01) continue; float tb=(b.z-vP.z)/r.z; if(tb>0.){ vec2 k=vP.xy+r.xy*tb; for(int j=0;j<2;j++){ float x=k.x-b.x-(float(j)-.5)*.36; re+=vec3(1.,.9,.72)*b.w*exp(-x*x*(16./(1.+tb*.04)))*exp(-pow((k.y-.98)*(.95),2.)*.8)*1.1; } }
    vec2 p=q-vec2(b.x,b.z); float f=exp(-p.x*p.x*(1.4/(.5+max(p.y,0.)*.3)))*exp(-max(p.y,0.)*.3)*smoothstep(-.2,1.1,p.y); re+=vec3(1.,.82,.55)*b.w*f*.16*(.6+grain); }
  float cu=exp(-dot(q-uCu,q-uCu)*.22)*uLu; vec3 base=mix(vec3(.006,.010,.036),vec3(.016,.020,.052),veine)*(1.+cu*3.); base+=vec3(1.,.7,.36)*cu*.05*(.5+grain); base+=uCi*.05;
  vec3 c=base+re*fres*(.55+.5*flaque)*(1.-joint*.75); c+=vec3(1.,.72,.34)*joint*.018*(1.+cu*14.);
  for(int i=0;i<${N};i++){ vec2 p=(q-uB[i].xz-vec2(0.,-1.05))*vec2(1.5,.62); c*=1.-.72*exp(-dot(p,p)*1.6); }
  c=mix(c,vec3(.002,.004,.016),smoothstep(22.,44.,d)*smoothstep(7.,14.,abs(q.x))); float a=mix(.96,.70,smoothstep(.0,.5,fres)*(.5+.5*flaque)); gl_FragColor=vec4(ton(c)*smoothstep(0.,.3,uV+.1),a); }`;
const FLAMME = /* glsl */ `uniform float uK,uG; void main(){ vec2 p=vec2((vU.x-.5)*1.05,vU.y*1.45-.04); float k=jet(p,uK,uT*1.05+uG*3.1,uG); vec3 c=rampe(k*1.2,vec3(1.,.42,.1)); c+=vec3(1.,.45,.12)*uK*exp(-pow(p.x*3.4,2.))*exp(-pow((p.y-.3)*1.8,2.))*.16*smoothstep(.0,.12,vU.x)*smoothstep(1.,.88,vU.x)*smoothstep(1.,.8,vU.y); gl_FragColor=vec4(c,1.); }`;
const PHARES_V = /* glsl */ `attribute vec4 a; attribute vec2 b; varying vec2 v; varying float k; uniform float uT; void main(){ v=uv*2.-1.; k=a.w; vec4 p=modelViewMatrix*vec4(a.xyz,1.); float t=b.x*(1.+.05*sin(uT*21.+a.x*9.)); p.xy+=position.xy*vec2(t*2.6,t); p.z+=.12; gl_Position=projectionMatrix*p; if(k<.01) gl_Position=vec4(9.); }`;
const PHARES_F = /* glsl */ `varying vec2 v; varying float k; void main(){ vec2 q=v*vec2(2.6,1.); float d=length(q); float a=pow(max(1.-d,0.),3.)*.75+.55*exp(-d*d*42.)+.30*exp(-abs(v.y)*34.)*pow(max(1.-abs(v.x),0.),2.4)+.05*exp(-abs(v.x)*30.)*pow(max(1.-abs(v.y),0.),2.); gl_FragColor=vec4(vec3(1.,.92,.76)*a*k,1.); }`;
/** Arbres, haies et lanternes : images détourées rendues dans Blender, posées à leur vraie place. */
const CARTE_V = /* glsl */ `attribute vec4 a,b; attribute vec2 d; varying vec2 vU,vQ; varying float vK; uniform float uT,uVent; void main(){ vQ=uv; float m=d.x; vec2 u=uv; if(m<0.) u.x=1.-u.x; vU=b.xy+u*b.zw; vK=d.y; vec4 p=vec4(a.x+position.x*a.w*abs(m),a.y+uv.y*a.w,a.z,1.); if(d.y<.5) p.x+=uv.y*uv.y*(sin(uT*.9+a.z*.7+uv.x*2.)*.05+uVent*.32)*a.w*.12; gl_Position=projectionMatrix*modelViewMatrix*p; }`;
const CARTE_F = /* glsl */ `varying vec2 vQ; varying float vK; uniform sampler2D uI; uniform vec3 uCi; uniform float uE,uFl,uMi; void main(){ vec4 t=texture2D(uI,vU); if(t.a<.04) discard; vec3 c=t.rgb*t.rgb; float l=dot(c,vec3(.33)); vec3 r=vK>.5?c*2.8*(.85+.15*sin(uT*7.+gl_FragCoord.x*.01)):c*vec3(1.55,1.12,.72)*(.35+.65*smoothstep(1.,.15,vQ.y))*1.25; r*=smoothstep(.1,.8,uE); r+=(vec3(.05,.10,.34)+uCi*1.5)*(l*1.1+.01)*(vK>.5?.3:1.); r=1.-exp(-r*1.6); gl_FragColor=vec4(pow(r,vec3(1./2.2)),t.a*uMi); }`;
/** L'atlas : x, y, largeur, hauteur de chaque sujet, puis largeur sur hauteur. */
export const ATLAS: Record<string, [number, number, number, number, number]> = { palma: [0, 0, 0.34180, 1, 0.7], palmb: [0.34180, 0.18, 0.34180, 0.82, 0.8537], olivier: [0.6836, 0.38, 0.3164, 0.62, 1], lant: [0.6836, 0, 0.1270, 0.36, 0.5652], haie: [0.8106, 0, 0.1894, 0.36, 2.923] };

export const hero = (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(40, 1.6, 0.1, 120), mob = mo.tactile, moto = modele(mob ? 'moto-l' : 'moto'), motoL = modele('moto-l'), lettres = modele('lettres'), r = hasard(11);
  const ci = new THREE.Vector3(), jets = [0, 0, 0, 0, 0], bs = Array.from({ length: N }, () => new THREE.Vector4(0, 0, -60, 0)), camP = new THREE.Vector3(), curseur = new THREE.Vector2(0, 14);
  scene.environment = studio(mo.r); scene.environmentRotation.set(0, 0.5, 0);
  const com = { uOr: { value: image('palais', true) }, uFx: { value: image('palais-feux', true) }, uCi: { value: ci }, uE: { value: 0 }, uFl: { value: 0 }, uPh: { value: 0 } };
  const ajoute = (g: THREE.BufferGeometry, m: THREE.Material, o: number, parent: THREE.Object3D = scene) => { const x = new THREE.Mesh(g, m); x.renderOrder = o; x.frustumCulled = false; parent.add(x); return x; };
  const mc = matiere(CIEL, { uCi: { value: ci }, uFo: { value: new THREE.Vector2(9, 9) }, uE: com.uE, uHo: { value: -HORIZON } }, { transparent: false }); ajoute(quad, mc, -30);
  const feux = new Feux(9); feux.groupe.position.z = Z - 14; feux.groupe.traverse((x) => { x.renderOrder = -20; }); scene.add(feux.groupe);
  const mp = matiere(`varying vec2 vM; ${UNI} ${FACADE} void main(){ vec4 f=facade(vM,-.4); if(f.a<.02) discard; gl_FragColor=vec4(ton(f.rgb)*smoothstep(0.,.3,uV+.1),f.a); }`, { ...com, uPr: { value: image('palais-relief') } }, { depthTest: true, depthWrite: true }, PLAQUE_V);
  const gp = new THREE.PlaneGeometry(46.4, 14, mob ? 180 : 300, mob ? 60 : 96); gp.translate(0, 6.6, 0); ajoute(gp, mp, -10).position.z = Z;
  const ms = matiere(SOL, { ...com, uCam: { value: camP }, uJ: { value: jets }, uB: { value: bs }, uCu: { value: curseur }, uLu: { value: 0 } }, { depthTest: true, depthWrite: true }, 'varying vec2 vU; varying vec3 vP; void main(){ vU=uv; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }');
  const sol = ajoute(new THREE.PlaneGeometry(90, 60).rotateX(-Math.PI / 2), ms, -4); sol.position.z = 4;
  // arbres, haies, lanternes
  const sujets: { n: string; x: number; z: number; h: number; m: number; k: number }[] = [];
  for (const s of [-1, 1]) {
    [[7.4, 13, 8.8, 0], [8.4, 5, 9.4, 1], [8.6, -3, 9, 0], [8.8, -11, 9.6, 1], [9.4, -18, 9, 0], [15, -8, 11, 0], [17, -16, 11, 1], [14.5, 4, 10.4, 1]].forEach(([x, z, h, t], i) => sujets.push({ n: t ? 'palmb' : 'palma', x: s * (x + r() * 0.5), z: z + r(), h, m: (i + (s > 0 ? 1 : 0)) % 2 ? 1 : -1, k: 0 }));
    [[6.6, 9, 4], [7, 1, 4.4], [7.2, -7, 4.2], [7.6, -15, 4.4], [12, -1, 5], [12.5, -13, 5]].forEach(([x, z, h]) => sujets.push({ n: 'olivier', x: s * x, z, h, m: s, k: 0 }));
    for (let z = 15; z > -23; z -= 2.6) sujets.push({ n: 'haie', x: s * (6.6 + r() * 0.3), z, h: 1.25, m: r() > 0.5 ? 1 : -1, k: 0 });
    for (let i = 0; i < 9; i++) sujets.push({ n: 'lant', x: s * 4.55, z: 17.5 - i * 4.6, h: 1.15, m: 1, k: 1 });
  }
  sujets.sort((a, b) => a.z - b.z);
  const gc = new THREE.InstancedBufferGeometry(); gc.index = quad.index; gc.setAttribute('position', new THREE.PlaneGeometry(1, 1).attributes.position); gc.setAttribute('uv', quad.attributes.uv); const A = new Float32Array(sujets.length * 4), B = new Float32Array(sujets.length * 4), D = new Float32Array(sujets.length * 2);
  sujets.forEach((s, i) => { const t = ATLAS[s.n]; A.set([s.x, 0, s.z, s.h], i * 4); B.set(t.slice(0, 4), i * 4); D.set([s.m * t[4], s.k], i * 2); }); const attA = new THREE.InstancedBufferAttribute(A, 4); gc.setAttribute('a', attA); gc.setAttribute('b', new THREE.InstancedBufferAttribute(B, 4)); gc.setAttribute('d', new THREE.InstancedBufferAttribute(D, 2)); gc.instanceCount = sujets.length;
  const uc = { uI: { value: image('allee', true) }, uCi: com.uCi, uE: com.uE, uFl: com.uFl, uVent: { value: 0 } }, mk = matiere(CARTE_F, { ...uc, uMi: { value: 1 } }, { depthTest: true, side: THREE.DoubleSide }, CARTE_V), mk2 = matiere(CARTE_F, { ...uc, uMi: { value: 0.5 } }, { depthTest: true, side: THREE.DoubleSide }, CARTE_V); ajoute(gc, mk, 0); ajoute(gc, mk2, -8).scale.y = -1;
  const fl = jets.map((_, i) => { const m = matiere(FLAMME, { uK: { value: 0 }, uG: { value: i } }, { depthTest: true, blending: THREE.AdditiveBlending }, 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }'), x = ajoute(new THREE.PlaneGeometry(3.3, 4.6).translate(0, 2.3, 0), m, 1); x.position.set((i - 2) * 1.75, 0.35, Z + 4.6); return m; });
  // phares
  const gh = new THREE.InstancedBufferGeometry(); gh.index = quad.index; gh.setAttribute('position', quad.attributes.position); gh.setAttribute('uv', quad.attributes.uv); const HA = new Float32Array(N * 8), HB = new Float32Array(N * 4), hA = new THREE.InstancedBufferAttribute(HA, 4), hB = new THREE.InstancedBufferAttribute(HB, 2); gh.setAttribute('a', hA); gh.setAttribute('b', hB); gh.instanceCount = N * 2;
  const mh = matiere(PHARES_F, {}, { depthTest: true, blending: THREE.AdditiveBlending }, PHARES_V); ajoute(gh, mh, 8);
  // lumières qui comptent pour les modèles
  const dos = new THREE.DirectionalLight('#ffb765', 0), ciel = new THREE.DirectionalLight('#fff', 0), main = new THREE.PointLight('#ffdf9e', 0, 14, 1.4), amb = new THREE.HemisphereLight('#4a6be0', '#0a1236', 0.5); dos.position.set(0, 4, -20); ciel.position.set(0, 14, -6); scene.add(dos, ciel, main, amb);
  let pres: Peloton, loin: Peloton, reflet: Peloton; const mots = MOTS.map(() => new THREE.Group()), titre = new THREE.Group(), lt: { g: THREE.Group; x: number; mot: number; i: number; p: number; sx: number; sy: number }[] = []; scene.add(titre); mots.forEach((m) => titre.add(m));
  const orT = habits().O as THREE.MeshStandardMaterial, or1 = new THREE.MeshStandardMaterial({ color: '#ffd894', metalness: 1, roughness: 0.2, envMapIntensity: 1.9, emissive: '#7a4a12', emissiveIntensity: 0.5 }), or2 = new THREE.MeshStandardMaterial({ color: '#f0a532', metalness: 1, roughness: 0.17, envMapIntensity: 1.9, emissive: '#6e3503', emissiveIntensity: 0.5 }); orT.dispose();
  const RG = Array.from({ length: N }, (_, i) => ({ x: 0, g: 0, tx: 0, ty: 0, k: 0, plein: 0, cote: i % 2 ? 1 : -1, rang: i >> 1 })), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), UN = new THREE.Vector3(1, 1, 1), v = new THREE.Vector3();
  let prochain = 3.1, tour = 0, defile = 0, onde = -9, vent = 0, haut = false;
  const demi = (d: number) => Math.tan((cam.fov * Math.PI) / 360) * cam.aspect * d;
  const tire = (x: number, y: number, R: number, c: string, fin: string = C.or, monte?: number) => feux.tire(x, y, R, c, { fin, bas: 2, monte, chute: 0.1 });
  return {
    scene, cam, attend: [image('palais', true), image('palais-feux', true), image('palais-relief'), image('allee', true), moto, motoL, lettres],
    monte() {
      const h = habits(); (h.J as THREE.MeshStandardMaterial).envMapIntensity = 0.25; (h.V as THREE.MeshStandardMaterial).opacity = 0.1; (h.V as THREE.MeshStandardMaterial).envMapIntensity = 0.7; pres = new Peloton(moto, h, 2); loin = new Peloton(motoL, h, N - 2); const hr = habits(); Object.values(hr).forEach((x) => { if (x instanceof THREE.MeshStandardMaterial) x.envMapIntensity *= 0.45; }); (hr.V as THREE.MeshStandardMaterial).opacity = 0.03; reflet = new Peloton(motoL, hr, N, true); reflet.groupe.traverse((x) => { if (x instanceof THREE.Mesh) x.renderOrder = -6; }); scene.add(pres.groupe, loin.groupe, reflet.groupe);
      const l = pieces(lettres).sort((a, b) => (a.noeud < b.noeud ? -1 : 1)); l.forEach((p, i) => { const mot = MOTS.findIndex(([a, b]) => i >= a && i <= b), [a, b] = MOTS[mot], m = new THREE.Mesh(p.geo, mot === 3 ? or2 : or1), g = new THREE.Group(); m.matrixAutoUpdate = false; m.matrix.copy(p.monde); m.frustumCulled = false; m.renderOrder = 4; g.add(m); mots[mot].add(g); lt.push({ g, x: PLACES[i] - (PLACES[a] + PLACES[b]) / 2, mot, i, p: 0, sx: 0, sy: 0 }); });
      if (lt.length && typeof document !== 'undefined') document.documentElement.dataset.titre3d = '1';
    },
    clic(e) {
      const d = 27 - Z + 14, hx = demi(d) * e.x, hy = Math.tan((cam.fov * Math.PI) / 360) * d * (e.y + HORIZON) + camP.y; onde = e.age;
      if (hy > 8) tire(hx, hy, 6 + Math.random() * 3, [C.rose, C.turquoise, C.or, C.lilas, C.ambre][tour++ % 5], C.orClair, 0.55); else RG.forEach((m) => { m.plein = 1.5; });
    },
    maj(e: Etat) {
      const a = e.age, as = e.l / e.h; haut = as < 0.85; cam.aspect = as; cam.fov = haut ? 54 : as < 1.35 ? 46 : 40;
      if (typeof document !== 'undefined') defile = versDt(defile, serre(scrollY / Math.max(1, e.h)), 7, e.dt); const av = (1 - sortie(a / 4.2)) * 5 - defile * 11;
      camP.set(e.x * (haut ? 0.35 : 0.9), 1.5 + e.y * 0.25 + defile * 0.5, 27 + av); cam.position.copy(camP); cam.rotation.set(0, e.x * -0.022, e.x * -0.004); cam.updateProjectionMatrix(); cam.projectionMatrix.elements[9] = HORIZON; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert(); cam.updateMatrixWorld();
      for (const m of [mc, mp, ms, mk, mk2, mh, ...fl]) { const u = m.uniforms; u.uT.value = e.t; u.uV.value = e.vu; u.uH.value = e.hov; u.uR.value.set(e.l, e.h); }
      vent = versDt(vent, serre(e.vx * 0.35, -1, 1) * e.hov, 2.2, e.dt); uc.uVent.value = vent;
      // les phares d'abord, puis le palais, les lettres, les flammes et le ciel
      com.uE.value = serre((a - 1.3) / 1.9); const th = Math.tan((cam.fov * Math.PI) / 360), solZ = 26.5 - 9 / Math.max(0.35, 0.75 - e.y * 0.9); curseur.set(versDt(curseur.x, demi(27 - solZ) * e.x, 6, e.dt), versDt(curseur.y, solZ, 6, e.dt)); ms.uniforms.uLu.value = e.hov * serre(a - 2);
      let fort = 0;
      RG.forEach((m, i) => {
        const rang = m.rang, z0 = 20 - rang * 4.1, dx = demi(27 - z0), x0 = m.cote * Math.min(3.15 - rang * 0.12, dx * (haut ? 0.70 - rang * 0.05 : 0.78)), arr = sortie((a - 0.1 - rang * 0.14) / 2.7), z = z0 - (1 - arr) * 9 - (rang ? 0 : 0) + defile * (rang === 0 ? 1.5 : 0), debut = 0.2 + (3 - rang) * 0.3, on = serre((a - debut) / 0.1), alu = on * (a - debut < 0.35 ? 0.55 + 0.45 * Math.sign(Math.sin((a - debut) * 60)) : 1);
        v.set(x0, 1, z).project(cam); const ds = Math.hypot((e.x - v.x) * as, e.y - v.y) / (0.34 + 1.6 / Math.max(1, camP.z - z)), but = e.hov * serre(1.5 - ds * 1.25); m.plein = versDt(m.plein, but, but > m.plein ? 9 : 2.4, e.dt); fort += m.plein;
        const vise = Math.atan2(camP.x + e.x * demi(5) - x0, camP.z - 4 - z); m.tx = versDt(m.tx, serre(vise * 0.75, -0.75, 0.75), 5 - rang, e.dt); m.ty = versDt(m.ty, serre(e.y * 0.35, -0.2, 0.3), 5 - rang, e.dt); m.g = versDt(m.g, serre(vise * 0.42 + e.x * 0.12, -0.34, 0.34) * (0.35 + 0.65 * e.hov), 3.2, e.dt);
        const pench = Math.sin(e.t * 0.8 + i * 1.7) * 0.008 - m.g * 0.10, lacet = -m.cote * (haut ? 0.16 : 0.20 - rang * 0.03) + m.g * 0.14; M.compose(P.set(x0, Math.sin(e.t * 23 + i) * 0.0012, z), Q.setFromEuler(E.set(0, lacet, pench)), UN);
        const feu = alu * (0.95 + m.plein * 0.9); (i < 2 ? pres : loin).met(i < 2 ? i : i - 2, M, m.g, m.tx, m.ty, feu); reflet.met(i, M, m.g, m.tx, m.ty, feu * 0.8);
        bs[i].set(x0, 0, z + 1.05, alu * (0.85 + m.plein * 0.9)); for (let j = 0; j < 2; j++) { v.set((j - 0.5) * 0.35, 0.955, 1.07).applyMatrix4(M); HA.set([v.x, v.y, v.z, alu * (0.62 + m.plein * 0.7)], (i * 2 + j) * 4); HB.set([0.46 + m.plein * 0.36, 0], (i * 2 + j) * 2); }
      });
      pres.envoie(); loin.envoie(); reflet.envoie(); hA.needsUpdate = hB.needsUpdate = true; com.uPh.value = fort * 0.16 + defile * 0.4;
      // sur téléphone l'allée se resserre pour garder les arbres dans l'image
      if (haut !== gc.userData.haut || Math.abs(as - (gc.userData.as ?? 0)) > 0.05) { gc.userData.haut = haut; gc.userData.as = as; sujets.forEach((s, i) => { const l = Math.min(1, (demi(27 - s.z) * (s.k ? 0.86 : 1.02) + (s.k ? 0 : 0.5)) / Math.abs(s.x) + (haut ? 0 : 1)); A[i * 4] = s.x * l; }); attA.needsUpdate = true; }
      let somme = 0; jets.forEach((_, i) => { v.set((i - 2) * 1.75, 2, Z + 4.6).project(cam); const pr = e.hov * serre(1 - Math.hypot((e.x - v.x) * as, e.y - v.y - 0.05) * 5), cy = Math.sin(e.t * 1.25 - Math.abs(i - 2) * 0.85), b = a < 2.5 + Math.abs(i - 2) * 0.16 ? 0 : 0.52 + 0.36 * Math.max(0, cy) + pr * 0.55; jets[i] = versDt(jets[i], b, 6, e.dt); fl[i].uniforms.uK.value = jets[i]; somme += jets[i]; }); com.uFl.value = somme * 0.2;
      if (a > prochain) {
        const g = tour % 2 ? 1 : -1, i = tour++; prochain = a + (i < 6 ? 0.35 : 0.8 + Math.random() * 1.1); const d = 27 - Z + 14, w = Math.min(28, demi(d)), x = g * w * (haut ? 0.2 + Math.random() * 0.6 : 0.36 + Math.random() * 0.5), y = th * d * (0.5 + Math.random() * 0.42 + HORIZON);
        tire(x, y, (haut ? 4.6 : 6) + Math.random() * 3.4, i % 5 === 3 ? C.rose : i % 7 === 4 ? C.turquoise : i % 9 === 6 ? C.lilas : i % 2 ? C.orClair : C.or, i % 3 ? C.or : C.orClair);
      }
      feux.maj(e.dt, e.ratio * (e.h > 900 ? 1.2 : 1)); const lu = feux.lueur; ci.set(versDt(ci.x, lu.r * lu.r, 16, e.dt), versDt(ci.y, lu.g * lu.g, 16, e.dt), versDt(ci.z, lu.b * lu.b, 16, e.dt)); v.set(feux.ou.x, feux.ou.y, Z - 14).project(cam); mc.uniforms.uFo.value.set(v.x * as, v.y);
      ciel.color.setRGB(ci.x, ci.y, ci.z); ciel.intensity = 2.4; ciel.position.x = feux.ou.x; dos.intensity = com.uE.value * 1.5 + com.uFl.value * 0.9; main.intensity = (7 + 9 * e.hov) * serre(a - 0.9); main.position.set(e.x * demi(5.4), 1.5 + (e.y + HORIZON) * th * 5.4, camP.z - 4.7);
      // les lettres d'or, accrochées devant nous
      const D = 11, W = demi(D), Hh = th * D, s = haut ? (W * 1.72) / 5.05 : Math.min((W * 1.34) / 7.6, (Hh * 0.46) / 1.05), y0 = camP.y + (0.985 - (haut ? 0.40 : 0.47) + HORIZON) * Hh;
      const pl: [number, number][] = haut ? [[-1.37, 0], [1.72, 0], [0, 1.02], [0, 2.04]] : [[-2.68, 0], [-0.6, 0], [2.09, 0], [0.12, 1.04]]; if (haut) { pl[0][0] = -1.02; pl[1][0] = 1.38; }
      titre.position.set(camP.x * 0.55, 0, camP.z - D); titre.scale.setScalar(s); titre.rotation.y = e.x * 0.05;
      main.position.lerp(v.set(titre.position.x + e.x * W, camP.y + (e.y + HORIZON) * Hh, titre.position.z + 2.6), 0.0);
      lt.forEach((q) => {
        const [px, li] = pl[q.mot], ecart = Math.abs(px + q.x) / 3.6, k = depasse((a - 0.75 - ecart * 0.55 - li * 0.28) / 1.25), on = Math.exp(-(((a - onde) * 9 - ecart * 7) ** 2) * 0.35) * (a - onde < 3 ? 1 : 0);
        const X = px + q.x + (px + q.x) * defile * 1.9, Y = (y0 / s - li * 1.0) + Math.sin(e.t * 0.9 + q.i * 0.42) * 0.018 - (1 - Math.min(1, k)) * (y0 / s + 1) * 0.9;
        v.set(titre.position.x + X * s, Y * s + 0.35 * s, titre.position.z).project(cam); const dx = (e.x - v.x) * as, dy = e.y - v.y, pr = e.hov * Math.exp(-(dx * dx + dy * dy) * 16); q.p = versDt(q.p, pr, pr > q.p ? 11 : 3, e.dt); q.sx = versDt(q.sx, serre(dx * 3, -1, 1) * pr, 7, e.dt); q.sy = versDt(q.sy, serre(-dy * 3, -1, 1) * pr, 7, e.dt);
        q.g.position.set(X, Y + on * 0.12, q.p * 0.75 + on * 0.5); q.g.rotation.set(q.sy * 0.55 + (1 - Math.min(1, k)) * -1.4 + defile * -0.4, q.sx * 0.95 + Math.sin(e.t * 0.6 - q.i * 0.3) * 0.09 + (1 - Math.min(1, k)) * 2.2 + on * 0.5 + defile * (px + q.x > 0 ? 0.9 : -0.9), 0); q.g.scale.setScalar(Math.max(0.001, k) * (1 + q.p * 0.08)); q.g.visible = a > 0.7;
      });
    },
  };
};

