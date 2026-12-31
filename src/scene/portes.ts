import * as THREE from 'three';
import type { Moteur } from './moteur';
import { auto, ombre } from './autos';
import { habits, modele, Peloton } from './modeles';
import { C, col, depasse, formeArche, halo, image, matiere, mele, or3, serre, sortie, studio, versDt, type Etat, type Vue } from './outils';
import { Fontaine } from './fontaine';

/** Carte « porte » : deux battants d'émail gravé d'or. Le pack se voit quand ils s'ouvrent. */
const EMAIL: Record<string, [string, string, string]> = { signature: ['#0d2a96', '#061347', C.or], nour: ['#0a5a78', '#052a4a', C.turquoise], sultan: ['#3d1c72', '#180c46', C.rose] };
const BATTANT = /* glsl */ `varying vec3 vP,vN,vW; uniform vec3 uA,uB,uC,uLu; uniform float uL;
float etoile(vec2 p){ vec2 q=abs(p); float a=max(q.x,q.y); vec2 r=abs(tourne(.785398)*p); return min(a,max(r.x,r.y)); }
float relief(vec2 p){ vec2 g=p*3.1; vec2 c=fract(g)-.5; float e=etoile(c); vec2 c2=fract(g+.5)-.5; float f=etoile(c2); float l=min(abs(e-.34),abs(f-.13)); l=min(l,abs(e-.2)); l=min(l,max(abs(abs(c.x)-abs(c.y)),.33-e)); return smoothstep(.034,.012,l); }
void main(){ vec2 p=vP.xy; float bord=smoothstep(.07,.05,min(abs(p.x)-.015,min(p.y-.03,min(.94-abs(p.x),3.)))); float h=relief(p),k=.012; vec2 d=vec2(relief(p+vec2(k,0.))-h,relief(p+vec2(0.,k))-h); h=max(h,bord);
  vec3 n=normalize(vN+vec3(-d*.7,0.)); vec3 L=normalize(uLu-vW),V=normalize(vec3(0.,1.3,6.)-vW),Hv=normalize(L+V); float di=length(uLu-vW),at=1./(1.+di*di*.32);
  float df=max(dot(n,L),0.)*at; float sp=pow(max(dot(n,Hv),0.),h>.5?26.:60.)*at; float nu=fbm(p*vec2(7.,2.)); vec3 email=mix(uB,uA,.35+.75*nu)*(.42+df*2.4)+sp*vec3(.75,.85,1.)*.9;
  vec3 orr=uC*(.24+df*1.5)+vec3(1.,.93,.75)*sp*2.6; float balaie=exp(-pow((p.y+p.x*.4-mod(uT*.55,6.)+1.)*3.,2.)); orr+=vec3(1.,.9,.6)*balaie*.8; vec3 c=mix(email,orr,h); c*=.35+.65*uL; gl_FragColor=vec4(c,1.); }`;
const DEDANS = /* glsl */ `uniform sampler2D uI; uniform float uP; uniform vec3 uC; uniform vec4 uCa; varying vec2 vQ; void main(){ vec2 q=vQ; vec2 uv=uCa.xy+q*uCa.zw+uS/uR*.012; vec3 im=texture2D(uI,uv,3.).rgb*.62; float l=dot(im,vec3(.33)); im=im*mix(vec3(.85,1.,1.5),vec3(1.1,1.02,.92),smoothstep(.05,.5,l)); vec3 c=mix(vec3(.02,.05,.24),uC*.55,pow(1.-q.y,2.)*.55)+im*1.25; c+=uC*exp(-length((q-vec2(.5,.28))*vec2(1.5,1.))*3.6)*.5; gl_FragColor=vec4(c*(.12+.95*uP),1.); }`;

export function porte(id: string) { return (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40), T = EMAIL[id] ?? EMAIL.signature, grand = id === 'signature'; scene.environment = studio(mo.r); scene.environmentIntensity = 0.9;
  const tout = new THREE.Group(), l = 2, h = 3.35; scene.add(tout); const lampe = new THREE.Vector3(0, 1.6, 1.6);
  const mb = matiere(BATTANT, { uA: { value: col(T[0]) }, uB: { value: col(T[1]) }, uC: { value: col(C.or) }, uLu: { value: lampe }, uL: { value: 0 } }, { transparent: false, depthTest: true, depthWrite: true, side: THREE.DoubleSide }, 'varying vec2 vU; varying vec3 vP,vN,vW; void main(){ vU=uv; vP=position; vN=normalize(mat3(modelMatrix)*normal); vec4 w=modelMatrix*vec4(position,1.); vW=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }');
  const bat = ([-1, 1] as const).map((c) => { const g = new THREE.Group(), geo = new THREE.ExtrudeGeometry(formeArche(l, h, c), { depth: 0.07, bevelEnabled: false, curveSegments: 18 }), me = new THREE.Mesh(geo, mb); g.position.set(c * l * 0.5, 0, 0); me.position.set(-c * l * 0.5, 0, 0); g.add(me); const b = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 10, 28), or3()); b.position.set(-c * (l * 0.5 - 0.17), 1.36, 0.1); g.add(b); g.userData.b = b; tout.add(g); return g; });
  // le cadre d'or
  const cadre = formeArche(l + 0.34, h + 0.26); cadre.holes.push(new THREE.Path(formeArche(l + 0.04, h + 0.02).getPoints(20))); const mc = or3({ color: '#ffdf9c', roughness: 0.24, emissive: '#7a5a1e', emissiveIntensity: 0.32 }); const c1 = new THREE.Mesh(new THREE.ExtrudeGeometry(cadre, { depth: 0.12, bevelEnabled: true, bevelSize: 0.025, bevelThickness: 0.03, bevelSegments: 3, curveSegments: 26 }), mc); c1.position.z = -0.02; tout.add(c1);
  const marche = new THREE.Mesh(new THREE.BoxGeometry(l + 0.8, 0.1, 0.9), or3({ color: '#20357f', metalness: 0.7, roughness: 0.3 })); marche.position.set(0, -0.05, 0.25); tout.add(marche);
  // ce qu'il y a derrière
  const cadrage = grand ? new THREE.Vector4(0.36, 0.22, 0.27, 0.62) : id === 'nour' ? new THREE.Vector4(0.0, 0.2, 0.3, 0.8) : new THREE.Vector4(0.69, 0.2, 0.31, 0.8);
  const md = matiere(DEDANS, { uI: { value: image('scene') }, uP: { value: 0 }, uC: { value: col(T[2]) }, uCa: { value: cadrage } }, { transparent: false, depthTest: true, depthWrite: true }, `varying vec2 vU,vQ; void main(){ vU=uv; vQ=vec2(position.x/${l.toFixed(1)}+.5,position.y/${h.toFixed(2)}); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`);
  const fond = new THREE.Mesh(new THREE.ShapeGeometry(formeArche(l + 0.04, h + 0.02), 20), md); fond.position.z = -0.06; fond.renderOrder = -1; md.depthWrite = false; tout.add(fond);
  // le vrai cortège attend derrière : trois motos, une moto, ou la voiture
  const vrai = modele(id === 'sultan' ? 'auto-phantom' : 'moto-l'), nb = grand ? 3 : 1, scenette = new THREE.Group(), H = habits(), M = new THREE.Matrix4(); let p3: Peloton | null = null, v3: ReturnType<typeof auto> | null = null, avance = 0, dist = 0; const doux: [THREE.MeshStandardMaterial, number][] = [];
  scenette.visible = false; tout.add(scenette); const sol = new THREE.Mesh(new THREE.PlaneGeometry(l - 0.02, 3.4).translate(0, 1.7, 0), new THREE.MeshStandardMaterial({ color: '#0a1a5c', metalness: 0.7, roughness: 0.28, transparent: true, opacity: 0.8 })); sol.rotation.x = -Math.PI / 2; sol.position.set(0, 0.002, -0.05); scenette.add(sol); doux.push([sol.material, 0.6]);
  const spot = new THREE.PointLight(T[2], 0, 6, 1.4), face = new THREE.PointLight('#ffe9c4', 0, 7, 1.2); spot.position.set(-1.1, 2.7, -1.2); face.position.set(0.7, 2.1, 1.9); tout.add(spot, face);
  const ph = id === 'sultan' ? [] : Array.from({ length: nb * 2 }, () => halo('#fff1cf', 0.6, 1)); ph.forEach((x) => { x.renderOrder = 3; tout.add(x); });
  const jets = [-0.72, 0.72].map((x) => { const f = new Fontaine(260, id === 'nour' ? C.turquoise : id === 'sultan' ? C.rose : C.ambre, 0.02); f.points.position.set(x, 0.05, 0.03); f.points.renderOrder = 4; tout.add(f.points); return f; });
  const rai = halo(T[2], 3.4, 0.5); rai.position.set(0, 1.4, 0.2); rai.renderOrder = 5; tout.add(rai);
  let ouvre = 0;
  return { scene, cam, attend: [image('scene'), vrai], monte() {
    if (id === 'sultan') { v3 = auto(vrai, 'phantom'); v3.tout.scale.setScalar(0.8); scenette.add(v3.tout, ombre(2.1, 5.4)); } else { p3 = new Peloton(vrai, H, nb); scenette.add(p3.groupe); }
    scenette.traverse((o) => { if (o instanceof THREE.Mesh) for (const x of [o.material].flat() as THREE.Material[]) if (x instanceof THREE.MeshStandardMaterial && !doux.some(([y]) => y === x)) doux.push([x, x.envMapIntensity]); });
  }, maj(e: Etat) {
    const v = sortie(e.vu), d = depasse(serre(e.age / 1.2)); cam.position.set(e.x * 0.7, 1.75 + e.y * 0.25, 7.6); cam.lookAt(0, 1.62, 0); const f = e.l / e.h < 0.68 ? 0.68 / (e.l / e.h) : 1; cam.position.z *= f;
    tout.position.y = mele(-1.6, 0, d); tout.rotation.y = mele(0.6, 0, v);
    const repos = 0.2 + 0.07 * Math.sin(e.t * 0.9 + (grand ? 0 : 1.3)); ouvre = versDt(ouvre, e.age < 1 ? 0 : mele(grand ? repos + 0.25 : repos, 1.74, e.hov), 4.2, e.dt);
    bat.forEach((g, i) => { const c = i ? 1 : -1; g.rotation.y = c * ouvre; (g.userData.b as THREE.Mesh).rotation.x = Math.sin(e.t * 2.2 + i) * 0.12 + ouvre * 0.2; });
    const p = serre(ouvre / 1.4); mb.uniforms.uT.value = e.t + (grand ? 0 : 2); mb.uniforms.uL.value = v; lampe.set(e.x * 1.3, 1.7 + e.y * 1.7, 1.5 - 0.4 * e.hov);
    md.uniforms.uP.value = p; md.uniforms.uS.value.set(e.x * e.l, e.y * e.h); md.uniforms.uR.value.set(e.l, e.h); scenette.visible = ouvre > 0.05; avance = versDt(avance, serre((ouvre - 0.5) / 1.1), 3, e.dt); doux.forEach(([x, k]) => { x.envMapIntensity = k * (0.12 + 0.95 * p); }); spot.intensity = 26 * p; face.intensity = 15 * p; dist += e.dt * (0.4 + 5 * avance * (1 - avance));
    if (v3) { v3.tout.position.set(e.x * 0.03, 0, mele(-2.75, -1.75, avance)); v3.roule(dist); v3.braque(e.x * 0.35 * e.hov); }
    if (p3) { const S = grand ? 0.86 : 0.98; for (let i = 0; i < nb; i++) { const x = i ? (i - 1.5) * 1.16 : 0, z = mele(-1.5, i ? -0.95 : 0.05, avance) - (i ? 1 : 0); M.makeScale(S, S, S).setPosition(x + e.x * 0.03, 0, z); p3.met(i, M, e.x * 0.3 * e.hov + Math.sin(e.t * 0.8 + i) * 0.05, serre(e.x * 0.7), serre(-e.y * 0.3), 0.3 + p); for (const c of [0, 1]) { const y = ph[i * 2 + c]; y.position.set(x + (c - 0.5) * 0.36 * S, 0.955 * S, z + 1.12 * S); y.material.uniforms.uF.value = p * (0.35 + 0.6 * e.hov); } } p3.envoie(); }
    jets.forEach((x) => { x.force = p * (0.22 + 0.42 * e.hov); x.maj(e.t, e.ratio, e.h); }); rai.material.uniforms.uF.value = p * 0.22;
  } };
}; }
