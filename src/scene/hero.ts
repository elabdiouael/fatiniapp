import * as THREE from 'three';
import { C, commun, image, matiere, quad, serre, sortie, versDt, type Etat, type Vue } from './outils';
import { Feux } from './feux';

/** L'affiche de Zeffelys, rendue vivante : relief au curseur, phares qui s'allument deux par deux, flammes et feux calculés. Repères en pixels de l'affiche. */
const W = 1324, H = 880;
const PHARES = [[98, 645, 163, 648], [1165, 648, 1228, 645], [285, 632, 325, 628], [997, 630, 1040, 630], [385, 621, 412, 619], [910, 621, 935, 621], [450, 619, 468, 617], [850, 619, 868, 617]];
const MOTOS = [[158, 650, 150], [1165, 650, 150], [316, 630, 105], [1005, 630, 105], [400, 620, 70], [925, 620, 70], [458, 615, 52], [860, 615, 52]];
const JETS = [553, 607, 652, 693, 750], HAUTS = [84, 80, 70, 80, 92];

const FRAG = /* glsl */ `uniform sampler2D uI,uM; uniform vec4 uB; uniform vec3 uF; uniform vec2 uFo; uniform float uE,uZ,uD; uniform vec4 uL[8]; uniform vec4 uQ[8]; uniform float uK[8]; uniform float uJ[5]; uniform vec2 uSo;
void main(){
  vec2 P=vec2(vU.x,1.-vU.y)*uR; vec2 c=(P-uB.xy)/uB.z; vec2 ce=vec2(662.,600.);
  vec2 g=clamp(c/vec2(1324.,880.),0.,1.); float d=texture2D(uM,vec2(g.x,1.-g.y)).r;
  c=ce+(c-ce)/(1.+uZ*(.25+d*.9)); c+=(d-.25)*uSo; g=clamp(c/vec2(1324.,880.),0.,1.); d=texture2D(uM,vec2(g.x,1.-g.y)).r;
  vec3 mk=texture2D(uM,vec2(g.x,1.-g.y)).rgb; float eau=mk.b*smoothstep(612.,640.,c.y);
  float on=uE; for(int i=0;i<8;i++){ vec2 q=(c-uL[i].xy)/vec2(uL[i].z*.8,uL[i].z*1.45); float m=exp(-dot(q,q)*1.2); on=max(on,m*uL[i].w); c.x+=m*uK[i]*sin(uT*92.+c.y*.4)*.9; }
  vec2 r=c; r.x+=(bruit(vec2(c.x*.05,c.y*.12-uT*1.1))-.5)*eau*4.5; r.y+=(bruit(vec2(c.x*.03+9.,c.y*.05+uT*.7))-.5)*eau*5.;
  vec2 v=clamp(r/vec2(1324.,880.),0.001,.999); vec3 im=texture2D(uI,vec2(v.x,1.-v.y)).rgb; float bas=smoothstep(835.,880.,c.y); im*=1.-bas*.75;
  if(c.y>880.) im*=exp(-(c.y-880.)*.012);
  float feu=0.; vec3 fl=vec3(0.); for(int i=0;i<5;i++){ float bx=i==0?553.:i==1?607.:i==2?652.:i==3?693.:750.; vec2 q=vec2(c.x-bx,588.-c.y)/92.; float k=jet(q,uJ[i],uT+float(i)*3.1,float(i)); fl+=rampe(k*1.15,vec3(1.,.42,.1)); feu+=uJ[i]*exp(-pow((c.x-bx)/60.,2.)); }
  float lum=dot(im,vec3(.3,.55,.15)); vec3 im2=im*mix(vec3(.82,.95,1.45),vec3(1.05,1.,.93),smoothstep(.05,.5,lum)); im2*=on*1.12; im2*=1.+eau*(feu*.38-.12);
  float y=clamp((c.y+300.)/900.,0.,1.); vec3 ciel=mix(vec3(.01,.028,.14),vec3(.055,.14,.46),pow(y,2.2)); ciel+=vec3(.55,.3,.1)*exp(-dot((c-vec2(655.,560.))/vec2(420.,190.),(c-vec2(655.,560.))/vec2(420.,190.)))*uE*.55;
  float fu=fbm(vec2(c.x*.0045-uT*.03,c.y*.007)); ciel+=vec3(.05,.08,.2)*smoothstep(.4,.8,fu)*y;
  float fo=length(P-uFo)/uR.y; ciel+=uF*(exp(-fo*fo*14.)*(.12+.55*smoothstep(.35,.75,fu))+.03);
  vec2 e=floor(c/7.); float et=fract(sin(dot(e,vec2(12.9,78.2)))*43758.5); if(et>.985) ciel+=vec3(.8,.86,1.)*smoothstep(1.6,.2,length(fract(c/7.)*7.-3.5))*(.3+.5*sin(uT*(1.+et*3.)+et*900.))*(1.-y)*.9;
  float sol=smoothstep(600.,640.,c.y); vec3 nuit=vec3(.018,.05,.2)*(1.-lum)*(.5+sol*.5);
  vec3 co=mix(ciel+im2*.95,im2+nuit*mix(.7,1.,sol),max(mk.g,sol)); co+=fl;
  co+=uF*eau*.2*bruit(vec2(c.x*.09,c.y*.02+uT))*exp(-max(c.y-800.,0.)*.02); 
  for(int i=0;i<8;i++){ float k=uL[i].w,b=uK[i]; for(int j=0;j<2;j++){ vec2 q=(c-(j==0?uQ[i].xy:uQ[i].zw))/uL[i].z; float s=dot(q,q); co+=vec3(1.,.93,.78)*k*(.0032/(s+.006)*(.45+b*1.5)+(.05+.5*b)*exp(-abs(q.y)*38.)*exp(-abs(q.x)*2.2)); if(q.y>.35) co+=vec3(1.,.8,.5)*k*eau*.1*exp(-q.x*q.x*50.)*exp(-(q.y-.35)*1.6)*(.5+bruit(vec2(c.x*.1,c.y*.13+uT*1.5))); } }
  co*=smoothstep(0.,.35,uV+.15); float a=1.-smoothstep(uR.y*(1.-uD),uR.y,P.y); gl_FragColor=vec4(co,a);
}`;

export function hero(): Vue {
  const scene = new THREE.Scene(), feux = new Feux(9), allume = MOTOS.map(() => 0), plein = MOTOS.map(() => 0), jets = JETS.map(() => 0), so = new THREE.Vector2();
  const m = matiere(FRAG, { uI: { value: image('scene') }, uM: { value: image('scene-cartes') }, uB: { value: new THREE.Vector4() }, uF: { value: new THREE.Vector3() }, uFo: { value: new THREE.Vector2() }, uE: { value: 0 }, uZ: { value: 0 }, uD: { value: 0.16 }, uL: { value: MOTOS.map((x) => new THREE.Vector4(x[0], x[1], x[2], 0)) }, uQ: { value: PHARES.map((p) => new THREE.Vector4(...(p as [number, number, number, number]))) }, uK: { value: plein }, uJ: { value: jets }, uSo: { value: so } });
  const p = new THREE.Mesh(quad, m); p.frustumCulled = false; p.renderOrder = -1; scene.add(p);
  const cam = new THREE.OrthographicCamera(0, 1, 0, -1, -10, 10); scene.add(feux.groupe);
  let prochain = 2.6, tour = 0, defile = 0;
  const place = (e: Etat) => { const haut = e.l / e.h < 0.85, s = haut ? (e.l * 1.42) / W : Math.max((e.l * 1.06) / W, (e.h * 0.94) / H), y = haut ? e.h * 0.76 - H * s : e.h - H * s; return { s, x: e.l / 2 - 655 * s, y, haut }; };
  const tire = (e: Etat, x: number, y: number, r: number, c: string, fin?: string) => feux.tire(x, -y, r, c, { fin, bas: -(place(e).y + 420 * place(e).s), chute: 0.1 });
  return {
    scene, cam, attend: [image('scene'), image('scene-cartes')],
    clic(e) { const x = ((e.x + 1) / 2) * e.l, y = ((1 - e.y) / 2) * e.h; if (y < e.h * 0.55) feux.tire(x, -y, 90 + Math.random() * 60, [C.rose, C.turquoise, C.or, C.lilas, C.ambre][tour++ % 5], { fin: C.orClair, bas: -e.h * 0.6, monte: 0.55 }); else plein.forEach((_, i) => { plein[i] = 1.4; }); },
    maj(e) {
      commun(m, e); const a = e.age, u = m.uniforms, b = place(e); u.uB.value.set(b.x, b.y, b.s, 0); u.uD.value = b.haut ? 0.1 : 0.15;
      if (cam.right !== e.l || cam.bottom !== -e.h) { cam.right = e.l; cam.bottom = -e.h; cam.updateProjectionMatrix(); }
      if (typeof document !== 'undefined') defile = versDt(defile, serre(scrollY / Math.max(1, e.h)), 8, e.dt); u.uZ.value = defile * 0.55 + (1 - sortie(a / 3.4)) * 0.16;
      so.set(e.x * 17, e.y * -7);
      // l'ouverture : les phares du fond vers nous, puis le palais, puis les flammes, puis le ciel
      u.uE.value = serre((a - 1.5) / 1.6) * (0.95 + 0.05 * Math.sin(e.t * 7) * Math.sin(e.t * 3.1));
      const cx = ((((e.x + 1) / 2) * e.l) - b.x) / b.s, cy = ((((1 - e.y) / 2) * e.h) - b.y) / b.s;
      MOTOS.forEach((q, i) => {
        const debut = 0.25 + (3 - Math.floor(i / 2)) * 0.32, k = serre((a - debut) / 0.12); allume[i] = k * (a - debut < 0.35 ? 0.55 + 0.45 * Math.sign(Math.sin((a - debut) * 60)) : 1);
        (u.uL.value as THREE.Vector4[])[i].w = allume[i]; const d = Math.hypot((cx - q[0]) / q[2], (cy - q[1] + 10) / (q[2] * 1.5)); plein[i] = versDt(plein[i], e.hov * serre(1.35 - d), 7, e.dt) + 0;
      });
      JETS.forEach((x, i) => {
        const cycle = Math.sin(e.t * 1.25 - Math.abs(i - 2) * 0.85), pres = e.hov * Math.exp(-(((cx - x) / 50) ** 2)) * serre(1 - Math.abs(cy - 520) / 150), but = a < 2.3 + Math.abs(i - 2) * 0.16 ? 0 : (HAUTS[i] / 92) * (0.62 + 0.42 * Math.max(0, cycle)) + pres * 1.5;
        jets[i] = versDt(jets[i], but, 6, e.dt);
      });
      if (a > prochain) {
        const g = tour % 2 ? 1 : -1, i = tour++; prochain = a + (i < 4 ? 0.42 : 1.5 + Math.random() * 1.7);
        const x = e.l * (0.5 + g * (b.haut ? 0.16 + Math.random() * 0.24 : 0.2 + Math.random() * 0.2)), y = Math.max(e.h * 0.12, b.y + 290 * b.s) * (0.62 + Math.random() * 0.5), c = i % 5 === 3 ? C.rose : i % 7 === 4 ? C.turquoise : i % 9 === 6 ? C.lilas : i % 2 ? C.orClair : C.or;
        tire(e, x, y, Math.min(e.l, e.h) * (0.13 + Math.random() * 0.09), c, i % 3 ? C.or : C.orClair);
      }
      feux.maj(e.dt, e.ratio); (u.uF.value as THREE.Vector3).set(feux.lueur.r, feux.lueur.g, feux.lueur.b); u.uFo.value.set(feux.ou.x, -feux.ou.y);
    },
  };
}

