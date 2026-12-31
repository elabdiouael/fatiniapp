import * as THREE from 'three';
import type { Moteur } from './moteur';
import { C, commun, halo, image, matiere, or3, quad, serre, studio, versDt, type Etat, type Vue } from './outils';

/** Carte « portrait » : la lumière du curseur sculpte le visage du garde, tirée du relief de la photo. */
export const garde = (_: Moteur): Vue => {
  const scene = new THREE.Scene(), px = 1 / 1050;
  const m = matiere(/* glsl */ `uniform sampler2D uI; float gris(vec2 u){ return dot(texture2D(uI,u).rgb,vec3(.33)); } void main(){ float ar=uR.x/uR.y/1.1706; vec2 u=vU; u=ar>1.?vec2(u.x*ar-(ar-1.)*.62,u.y):vec2(u.x*ar+(1.-ar)*.36,u.y); u=(u-.5)/(1.+.05*uH)+.5; u-=uS/uR*.012; vec2 v=clamp(u,.002,.998); vec3 im=texture2D(uI,v).rgb; float k=${px.toFixed(6)}*4.;
    vec2 g=vec2(gris(v+vec2(k,0.))-gris(v-vec2(k,0.)),gris(v+vec2(0.,k))-gris(v-vec2(0.,k)))*1.3; vec3 n=normalize(vec3(-g,.55)); vec2 lp=uS/uR+.5; vec3 L=vec3((lp-vU)*vec2(uR.x/uR.y,1.),.32); float d=length(L); L/=d; float df=max(dot(n,L),0.)/(1.+d*d*3.4); float l=dot(im,vec3(.33));
    vec3 c=im*(.52+.3*uV)+im*df*vec3(1.35,1.12,.82)*(.7+uH*.75); c+=vec3(1.,.8,.5)*pow(df,5.)*.14*smoothstep(.02,.3,l)*uH; float corps=smoothstep(.2,.3,u.x)*smoothstep(.62,.52,u.x); float trait=smoothstep(.22,.6,l)*(1.-corps*step(.32,u.y))*step(.3,u.y); float pas=pow(.5+.5*sin(u.x*7.-uT*2.1),12.); c+=vec3(1.,.74,.38)*trait*(pas*1.8);
    vec3 nuit=mix(vec3(.02,.055,.24),vec3(.04,.11,.42),exp(-length((vU-vec2(.55,.55))*vec2(1.2,1.))*2.2)); c=c*mix(vec3(.85,.97,1.35),vec3(1.05,1.,.94),smoothstep(.03,.4,l))+nuit*(1.-smoothstep(0.,.3,l))*.75; float bx=smoothstep(0.,.2,vU.x)*smoothstep(1.,.84,vU.x),by=smoothstep(0.,.1,vU.y)*smoothstep(1.,.86,vU.y); float al=smoothstep(0.,1.,uV*1.6-abs(vU.y-.5)); gl_FragColor=vec4(c,bx*by*al*step(0.,u.x+.4)); }`, { uI: { value: image('garde') } });
  const p = new THREE.Mesh(quad, m); p.frustumCulled = false; scene.add(p);
  return { scene, attend: [image('garde')], cam: new THREE.OrthographicCamera(-1, 1, 1, -1, -1, 1), maj(e) { commun(m, e); } };
};

/** Le cordon de l'accueil VIP : une vraie corde qui pend, se balance, et se décroche quand on s'approche. */
export const cordon = (mo: Moteur): Vue => {
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(28, 2, 0.1, 30); scene.environment = studio(mo.r); const N = 16, P = Array.from({ length: N }, () => new THREE.Vector3()), A = P.map(() => new THREE.Vector3());
  const profil = [[0.24, 0], [0.24, 0.03], [0.2, 0.05], [0.06, 0.09], [0.035, 0.14], [0.03, 0.86], [0.055, 0.9], [0.055, 0.93], [0.03, 0.96], [0.07, 1.02], [0.085, 1.08], [0.06, 1.14], [0, 1.17]].map(([x, y]) => new THREE.Vector2(x, y));
  const pieds = [-1.5, 1.5].map((x) => { const m = new THREE.Mesh(new THREE.LatheGeometry(profil, 40), or3({ roughness: 0.14 })); m.position.x = x; scene.add(m); const o = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.014, 8, 20), or3()); o.position.set(x - Math.sign(x) * 0.06, 0.915, 0); scene.add(o); return m; });
  const tapis = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 5), matiere('void main(){ vec2 p=vU; float b=smoothstep(.02,.0,abs(abs(p.x-.5)-.44)); float t=fbm(p*vec2(60.,120.)); vec3 c=mix(vec3(.02,.07,.36),vec3(.05,.13,.52),t); c=mix(c,vec3(1.,.75,.36),b*.9); c*=.55+.65*exp(-pow((p.y-fract(uT*.16)*1.6+.3)*5.,2.))+.5*uH; gl_FragColor=vec4(c,smoothstep(0.,.12,p.y)*smoothstep(1.,.5,p.y)*uV); }', {}, { depthTest: true }, 'varying vec2 vU; void main(){ vU=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }')); tapis.rotation.x = -Math.PI / 2; tapis.position.z = -0.7; scene.add(tapis);
  const velours = new THREE.MeshPhysicalMaterial({ color: '#c02350', roughness: 0.62, sheen: 1, sheenColor: new THREE.Color(C.rose), sheenRoughness: 0.35, envMapIntensity: 0.7 }), corde = new THREE.Mesh(new THREE.BufferGeometry(), velours); corde.frustumCulled = false; scene.add(corde);
  const bout = [0, 1].map(() => { const b = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.13, 18), or3()); scene.add(b); return b; }); const lum = new THREE.PointLight('#ffd9a0', 9, 9); lum.position.set(0, 2, 2); scene.add(lum, new THREE.AmbientLight('#6f8cff', 0.5));
  const reflet = halo(C.or, 2.4, 0.12); reflet.position.set(0, 0.4, -1); scene.add(reflet);
  const crochet = new THREE.Vector3(1.44, 0.89, 0), fixe = new THREE.Vector3(-1.44, 0.89, 0), sol = new THREE.Vector3(-0.72, 0.09, 0.55), main = crochet.clone(), L = 3.35 / (N - 1), haut = new THREE.Vector3(0, 1, 0), d = new THREE.Vector3(); let ouvert = 0, coup = 0;
  P.forEach((q, i) => { q.lerpVectors(fixe, crochet, i / (N - 1)); A[i].copy(q); });
  return { scene, cam, clic() { coup = 1; }, maj(e: Etat) {
    const loin = e.l / e.h < 1.35 ? 1.35 / (e.l / e.h) : 1; cam.position.set(e.x * 0.45, 1.25 + e.y * 0.2, 6.1 * loin); cam.lookAt(0, 0.56, 0); tapis.material.uniforms.uT.value = e.t; tapis.material.uniforms.uV.value = e.vu; tapis.material.uniforms.uH.value = e.hov; lum.position.x = e.x * 2.4;
    pieds.forEach((q, i) => { q.scale.y = Math.max(0.01, serre((e.age - i * 0.15) / 0.6)); }); ouvert = versDt(ouvert, e.hov > 0.35 || e.age < 0.8 ? 1 : 0, 3.6, e.dt); coup = versDt(coup, 0, 3, e.dt);
    main.lerpVectors(crochet, sol, ouvert); main.z += Math.sin(ouvert * Math.PI) * 0.7; main.y += Math.sin(ouvert * Math.PI) * 0.16;
    for (let s = 0; s < 3; s++) {
      const h = Math.min(e.dt, 0.033) / 3;
      P.forEach((q, i) => { const vx = (q.x - A[i].x) * 0.985, vy = (q.y - A[i].y) * 0.985, vz = (q.z - A[i].z) * 0.985; A[i].copy(q); q.x += vx; q.y += vy - 9 * h * h; q.z += vz + (Math.sin(e.t * 1.7 + i * 0.4) * 0.35 + coup * 9 + e.vx * 0.5 * Math.exp(-((q.x - e.x * 1.8) ** 2) * 3)) * h * h; if (q.y < 0.055) q.y = 0.055; });
      for (let k = 0; k < 10; k++) { P[0].copy(fixe); P[N - 1].copy(main); for (let i = 0; i < N - 1; i++) { d.subVectors(P[i + 1], P[i]); const f = (d.length() - L) / Math.max(d.length(), 1e-4) * 0.5; P[i].addScaledVector(d, f); P[i + 1].addScaledVector(d, -f); } } P[0].copy(fixe); P[N - 1].copy(main);
    }
    corde.geometry.dispose(); corde.geometry = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(P), 44, 0.043, 10); bout.forEach((b, i) => { const a = i ? N - 1 : 0, c = i ? N - 2 : 1; b.position.copy(P[a]); b.quaternion.setFromUnitVectors(haut, d.subVectors(P[c], P[a]).normalize()); });
  } };
};
