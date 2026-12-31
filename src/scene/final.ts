import * as THREE from 'three';
import type { Moteur } from './moteur';
import { C, commun, depasse, halo, matiere, or3, quad, rebond, serre, sortie, studio, versDt, type Etat, type Vue } from './outils';

/** Le billet : une feuille d'or guillochée dont les couleurs glissent avec le curseur, comme un hologramme. */
export const billet = (_: Moteur): Vue => {
  const scene = new THREE.Scene(); let tampon = 0;
  const m = matiere(/* glsl */ `uniform float uC,uB; void main(){ vec2 p=(vU-.5)*uR,b=uR*.5-8.; float d=boite(p,b,14.); float yc=uB-uR.y*.5; float en=min(length(p-vec2(-b.x,yc)),length(p-vec2(b.x,yc)))-13.; d=max(d,-en); vec2 q=p/160.; vec2 L=uS/160.; float n=fbm(p*.02),gr=fbm(vec2(p.x*.012,p.y*.35));
    float r=length(q-vec2(0.,b.y/160.-1.4)),a=atan(q.y-b.y/160.+1.4,q.x); float g=sin(r*46.+sin(a*12.)*3.2)*sin(r*31.-sin(a*8.)*4.); float g2=sin((q.x+sin(q.y*3.)*.22)*58.)*.6+sin((q.x-sin(q.y*3.+1.)*.22)*58.)*.6; float gu=smoothstep(.35,.9,abs(mix(g2,g,smoothstep(2.1,1.5,r))));
    float lu=exp(-length(q-L)*.62); float bande=pow(.5+.5*sin((q.x*.9+q.y*.6)*1.5-uT*.45+L.x*1.4),3.); vec3 o=mix(vec3(.72,.47,.17),vec3(.98,.79,.42),.35+.45*bande+.2*gr); o=mix(o,vec3(1.,.95,.78),lu*.62+bande*.2); vec3 ar=.5+.5*cos(6.283*(q.x*.22+q.y*.34+L.x*.25+L.y*.2+n*.35+vec3(0.,.33,.67))); ar=mix(ar,vec3(1.,.8,.5),.35); vec3 c=mix(o,o*.55+ar*.62,gu*(.16+.4*lu*uH+.12*bande)); c*=1.-gu*.07; c+=(n-.5)*.05+uC*.4;
    float per=step(abs(p.y-yc),.9)*step(.45,fract(p.x/11.)); c=mix(c,vec3(.3,.19,.08),per*.75); float bo=smoothstep(1.6,.4,abs(d+7.)); c=mix(c,vec3(.36,.22,.08),bo*.55); float al=smoothstep(1.,-1.,d)*smoothstep(0.,.02,uV*1.25-vU.x*1.1); float br=exp(-pow((uV*1.25-vU.x*1.1)*16.,2.))*step(uV,.99); c+=vec3(1.,.95,.8)*br*1.4; float om=exp(-max(d,0.)*.2)*.35*step(0.,d); gl_FragColor=vec4(c,max(al,om*uV)); if(d>1.) gl_FragColor.rgb=vec3(.9,.6,.2)*.8; }`, { uC: { value: 0 }, uB: { value: 150 } });
  const p = new THREE.Mesh(quad, m); p.frustumCulled = false; scene.add(p);
  return { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1), regle(o) { if (o.tampon) tampon = 1; if (typeof o.souche === 'number') m.uniforms.uB.value = o.souche; }, maj(e) { commun(m, e); tampon = versDt(tampon, 0, 3, e.dt); m.uniforms.uC.value = tampon; } };
};

/** La lune du soir choisi, à sa vraie phase. */
export const lune = (_: Moteur): Vue => {
  const scene = new THREE.Scene(); let ph = 0.5, but = 0.5, eclat = 0;
  const m = matiere(/* glsl */ `uniform float uP,uE; void main(){ vec2 p=(vU-.5)*uR; float R=min(uR.x,uR.y)*.36; vec2 q=p/R; q.y-=(1.-uV)*(1.-uV)*-1.6; float r=length(q); float a=(uP*2.-1.)*3.14159; float z=sqrt(max(1.-r*r,0.)); vec3 n=vec3(q,z); vec3 L=normalize(vec3(-sin(a),.12,cos(a))); float d=smoothstep(-.06,.22,dot(n,L)); vec2 t=q/(1.+z*.75)*3.4+uS/uR*.5+vec2(uT*.012,0.); float c1=fbm(t*1.4+3.),c2=fbm(t*4.6); float me=smoothstep(.4,.66,c1); float cr=smoothstep(.62,.7,c2)-smoothstep(.7,.78,c2);
    vec3 s=mix(vec3(1.,.95,.83),vec3(.66,.66,.74),me*.75)*(.72+.5*c2)+cr*.16; s*=d*(1.05+.25*uH); s+=vec3(.045,.08,.24)*(1.-d); float bo=smoothstep(1.012,.988,r); float k=.5+.5*cos(a); vec3 ha=(vec3(1.,.82,.5)*exp(-max(r-1.,0.)*3.4)*(.22+.35*k+.25*uH+uE*.8)+vec3(.35,.5,1.)*exp(-max(r-1.,0.)*1.5)*.14); float an=smoothstep(.02,.0,abs(r-1.24-.02*sin(uT)))*(.25+.75*pow(.5+.5*cos(atan(q.y,q.x)-uT*.7),6.))*(.35+uH); vec3 c=mix(ha+vec3(1.,.76,.38)*an,s,bo); float fin=smoothstep(uR.y*.5/R,uR.y*.5/R-.35,r); gl_FragColor=vec4(c,max(bo,clamp(max(ha.r,an),0.,1.)*fin)*smoothstep(0.,.4,uV)); }`, { uP: { value: 0.5 }, uE: { value: 0 } });
  const p = new THREE.Mesh(quad, m); p.frustumCulled = false; scene.add(p);
  return { scene, cam: new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1), regle(o) { if (typeof o.phase === 'number') { if (o.phase !== but) eclat = 1; but = o.phase; } }, clic() { eclat = 1; }, maj(e) { commun(m, e); let d = but - ph; d -= Math.round(d); ph += d * (1 - Math.exp(-3.4 * e.dt)); eclat = versDt(eclat, 0, 1.6, e.dt); m.uniforms.uP.value = ph; m.uniforms.uE.value = eclat; } };
};

/** Le Z et sa couronne, fondus en or. La couronne tombe sur la lettre, puis se redresse. */
export const embleme = (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 1, 0.1, 30), g = new THREE.Group(), or = or3({ color: '#ffd68a', roughness: 0.2, emissive: '#8a5a18', emissiveIntensity: 0.34 }); scene.environment = studio(mo.r); scene.environmentIntensity = 1.45; scene.add(g); const l = new THREE.DirectionalLight('#ffe9c4', 2.2); l.position.set(-2, 3, 5); scene.add(l);
  const s = new THREE.Shape(); s.moveTo(-0.72, 1); s.lineTo(0.78, 1); s.lineTo(0.78, 0.93); s.lineTo(-0.3, -0.84); s.bezierCurveTo(0.1, -0.98, 0.42, -0.86, 0.62, -0.62); s.lineTo(0.74, -0.34); s.lineTo(0.82, -0.36); s.lineTo(0.76, -1); s.lineTo(-0.84, -1); s.lineTo(-0.84, -0.93); s.lineTo(0.27, 0.9); s.lineTo(-0.1, 0.9); s.bezierCurveTo(-0.38, 0.88, -0.55, 0.72, -0.66, 0.44); s.lineTo(-0.74, 0.46); s.closePath();
  const ex = { depth: 0.2, bevelEnabled: true, bevelSize: 0.022, bevelThickness: 0.035, bevelSegments: 4, curveSegments: 20 }, z = new THREE.Mesh(new THREE.ExtrudeGeometry(s, ex), or); z.position.z = -0.1; g.add(z);
  const k = new THREE.Shape(); k.moveTo(-0.4, 0); k.lineTo(0.4, 0); k.lineTo(0.56, 0.4); k.bezierCurveTo(0.44, 0.3, 0.32, 0.24, 0.26, 0.24); k.bezierCurveTo(0.16, 0.36, 0.06, 0.44, 0, 0.62); k.bezierCurveTo(-0.06, 0.44, -0.16, 0.36, -0.26, 0.24); k.bezierCurveTo(-0.32, 0.24, -0.44, 0.3, -0.56, 0.4); k.closePath();
  const co = new THREE.Group(), c1 = new THREE.Mesh(new THREE.ExtrudeGeometry(k, { ...ex, depth: 0.12, bevelSize: 0.014 }), or); c1.position.z = -0.06; co.add(c1); [[0, 0.66, C.rose], [-0.57, 0.44, C.turquoise], [0.57, 0.44, C.turquoise]].forEach(([x, y, c]) => { const b = new THREE.Mesh(new THREE.SphereGeometry(0.05, 24, 18), new THREE.MeshStandardMaterial({ color: c as string, metalness: 0.5, roughness: 0.08, emissive: new THREE.Color(c as string), emissiveIntensity: 0.35 })); b.position.set(x as number, y as number, 0); co.add(b); }); const ba = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.05, 0.16), or); ba.position.y = -0.05; co.add(ba); g.add(co);
  const h = halo('#ffd48a', 5, 0.16); h.position.z = -1; scene.add(h); let saut = 0, ry = 0, rx = 0;
  return { scene, cam, clic() { saut = 1; }, maj(e: Etat) {
    const loin = e.l / e.h < 0.8 ? 0.8 / (e.l / e.h) : 1; cam.position.set(0, 0.32, 7 * loin); cam.lookAt(0, 0.3, 0); ry = versDt(ry, e.hov > 0.2 ? e.x * 0.85 : Math.sin(e.t * 0.7) * 0.5, 4, e.dt); rx = versDt(rx, e.hov > 0.2 ? -e.y * 0.4 : Math.sin(e.t * 0.5) * 0.08, 4, e.dt); g.rotation.set(rx, ry + (1 - sortie(e.age / 2)) * -4.5, 0); g.scale.setScalar(Math.max(0.001, depasse(serre(e.age / 1.1)))); saut = versDt(saut, 0, 1.7, e.dt);
    const chute = rebond(serre((e.age - 0.8) / 0.9)); co.position.set(0, 1.2 + (1 - chute) * 2.4 + Math.abs(Math.sin(saut * Math.PI * 2)) * saut * 0.9 + Math.sin(e.t * 1.8) * 0.018, 0); co.rotation.set(0, saut * 6.283, (1 - chute) * 0.7 + Math.sin(e.t * 1.3) * 0.03); h.material.uniforms.uF.value = 0.13 + 0.14 * e.hov;
  } };
};
