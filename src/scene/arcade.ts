import * as THREE from 'three';

/** L'enfilade d'arcs outrepassés du hero : un seul arc balayé le long de sa courbe, répété en profondeur. */
export const ARC = { demi: 2.45, large: 0.6, prof: 0.9, z: [6.6, -4.2, -8.8, -13.4, -18, -22.6, -27.2, -31.8], n: 8 };
const c = 0.34, a0 = -0.52, R = (ARC.demi + c) / Math.cos(a0), cy = 3.05, naiss = cy + R * Math.sin(a0), a1 = Math.acos(c / R);
export const SOMMET = cy + Math.sqrt(R * R - c * c) + ARC.large;

interface Point { x: number; y: number; nx: number; ny: number; s: number }
type Bord = [number, number, number, number, number]; // u, z, u, z, matière (0 pierre, 1 or, 2 intrados)
const B = ARC.large, D = ARC.prof / 2;
const PROFIL: Bord[] = [
  [B, D - 0.05, B - 0.05, D, 0], [B - 0.05, D, B - 0.09, D, 0], [B - 0.09, D, B - 0.09, D + 0.03, 1], [B - 0.09, D + 0.03, B - 0.115, D + 0.03, 1], [B - 0.115, D + 0.03, B - 0.115, D, 1],
  [B - 0.115, D, 0.13, D, 0], [0.13, D, 0.13, D + 0.035, 1], [0.13, D + 0.035, 0.09, D + 0.035, 1], [0.09, D + 0.035, 0, D - 0.06, 1], [0, D - 0.06, 0, -D + 0.06, 2],
];
const miroir: Bord[] = PROFIL.slice(0, 9).map(([u, z, v, w, m]) => [v, -w, u, -z, m] as Bord).reverse();
const TOUT: Bord[] = [...PROFIL, ...miroir, [B, -D + 0.05, B, D - 0.05, 0]];

export function geometrieArc() {
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], mat: number[] = [], tan: number[] = [], idx: number[] = [];
  const balaye = (l: Point[], sens: 1 | -1, bords = TOUT) => {
    for (const [u0, z0, u1, z1, m] of bords) {
      const du = u1 - u0, dz = z1 - z0, k = Math.hypot(du, dz) || 1, nu = -dz / k, nz = du / k; // normale vers l'extérieur du profil
      const b = pos.length / 3;
      l.forEach((p) => { for (const [u, z] of [[u0, z0], [u1, z1]]) { pos.push(sens * (p.x + p.nx * u), p.y + p.ny * u, z); nor.push(-sens * p.nx * nu, -p.ny * nu, -nz); uv.push(p.s, Math.abs(du) > Math.abs(dz) ? u : z); mat.push(m); tan.push(-sens * p.ny, p.nx, 0); } });
      for (let i = 0; i < l.length - 1; i++) { const q = b + i * 2; if (sens > 0) idx.push(q, q + 1, q + 2, q + 1, q + 3, q + 2); else idx.push(q, q + 2, q + 1, q + 1, q + 2, q + 3); }
    }
  };
  const jambe: Point[] = [], arc: Point[] = [], N = 56; let s = 0;
  for (let i = 0; i <= 8; i++) jambe.push({ x: ARC.demi, y: (naiss * i) / 8, nx: 1, ny: 0, s: (naiss * i) / 8 });
  for (let i = 0; i <= N; i++) { const a = a0 + ((a1 - a0) * i) / N; s = naiss + (a - a0) * R; arc.push({ x: R * Math.cos(a) - c, y: cy + R * Math.sin(a), nx: Math.cos(a), ny: Math.sin(a), s }); }
  for (const k of [1, -1] as const) { balaye(jambe, k); balaye(arc, k); }
  const boite = (x: number, y: number, l: number, h: number, p: number, m: number) => { const g = new THREE.BoxGeometry(l, h, p), b = pos.length / 3, P = g.attributes.position, Q = g.attributes.normal; for (let i = 0; i < P.count; i++) { pos.push(P.getX(i) + x, P.getY(i) + y, P.getZ(i)); nor.push(Q.getX(i), Q.getY(i), Q.getZ(i)); uv.push(0.21, 0.21); mat.push(m); tan.push(1, 0, 0); } for (const i of Array.from(g.index!.array)) idx.push(i + b); };
  for (const k of [1, -1]) { // l'imposte sous l'arc et le socle
    const x = k * (ARC.demi + B / 2 - 0.02); boite(x, naiss + 0.02, B + 0.2, 0.2, ARC.prof + 0.16, 3); boite(x, naiss + 0.14, B + 0.28, 0.05, ARC.prof + 0.24, 1); boite(x, naiss - 0.1, B + 0.1, 0.035, ARC.prof + 0.08, 1); boite(x, 0.12, B + 0.16, 0.24, ARC.prof + 0.14, 3); boite(x, 0.25, B + 0.12, 0.03, ARC.prof + 0.1, 1);
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('aM', new THREE.Float32BufferAttribute(mat, 1)); g.setAttribute('aT', new THREE.Float32BufferAttribute(tan, 3)); g.setIndex(idx); return g;
}

/** Relief sculpté : étoiles à huit branches entrelacées. Rouge et vert : pente ; bleu : ombre des creux. */
export function relief() {
  const n = 512, k = document.createElement('canvas'); k.width = k.height = n; const x = k.getContext('2d', { willReadFrequently: true })!;
  x.fillStyle = '#000'; x.fillRect(0, 0, n, n); x.filter = 'blur(2.2px)'; x.lineJoin = 'miter';
  const etoile = (cx: number, cy2: number, r: number, l: number, t: string) => { x.strokeStyle = t; x.lineWidth = l; for (const a of [0, Math.PI / 4]) { x.save(); x.translate(cx, cy2); x.rotate(a); x.strokeRect(-r, -r, r * 2, r * 2); x.restore(); } };
  for (const [i, j] of [[0, 0], [1, 0], [0, 1], [1, 1], [0.5, 0.5]]) { const m = i === 0.5; etoile(i * n, j * n, n * (m ? 0.205 : 0.205), 20, '#fff'); etoile(i * n, j * n, n * 0.1, 11, '#ccc'); x.fillStyle = '#ddd'; x.beginPath(); x.arc(i * n, j * n, n * 0.034, 0, 7); x.fill(); }
  x.strokeStyle = '#eee'; x.lineWidth = 12; for (const [i, j] of [[0.5, 0], [0, 0.5], [0.5, 1], [1, 0.5]]) { x.save(); x.translate(i * n, j * n); x.rotate(Math.PI / 4); x.strokeRect(-n * 0.07, -n * 0.07, n * 0.14, n * 0.14); x.restore(); }
  const s = x.getImageData(0, 0, n, n).data, d = new Uint8Array(n * n * 4), h = (i: number, j: number) => s[(((j + n) % n) * n + ((i + n) % n)) * 4] / 255;
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const o = (j * n + i) * 4, m = (h(i + 9, j) + h(i - 9, j) + h(i, j + 9) + h(i, j - 9)) / 4; d[o] = 128 + (h(i - 1, j) - h(i + 1, j)) * 127; d[o + 1] = 128 + (h(i, j - 1) - h(i, j + 1)) * 127; d[o + 2] = 255 * Math.min(1, 0.45 + 0.55 * h(i, j) + 0.35 * (h(i, j) - m)); d[o + 3] = 255; }
  const t = new THREE.DataTexture(d, n, n); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = 8; t.needsUpdate = true; return t;
}

/** Ce que voient les surfaces polies : la nuit bleue, la lueur du fond, une longue lampe au-dessus. Aussi l'air de la scène. */
export const CIEL = /* glsl */ `
vec3 nuit(vec3 d){ float h=clamp(d.y,0.,1.); vec3 c=mix(vec3(.0045,.0185,.084),vec3(.0010,.0036,.020),pow(h,.40)); float f=max(dot(normalize(vec3(d.x,max(d.y,0.)*.8,d.z)),vec3(0.,0.,-1.)),0.); c+=(vec3(1.,.38,.08)*pow(f,120.)*.40+vec3(.9,.36,.14)*pow(f,20.)*.030)*uJour; return c; }
vec3 brume(vec3 c,vec3 v,float l){ float k=1.-exp(-pow(l*.0185,1.9)); return mix(c,nuit(v),k); }`;

const VERT = /* glsl */ `attribute float aM; attribute vec3 aT; attribute float aI; varying vec3 vP,vN,vT,vL; varying vec2 vU; varying float vM; varying float vI;
void main(){ vec4 w=modelMatrix*instanceMatrix*vec4(position,1.); vP=w.xyz; vL=position; vN=normal; vT=aT; vU=uv; vM=aM; vI=aI; gl_Position=projectionMatrix*viewMatrix*w; }`;
const FRAG = /* glsl */ `varying vec3 vP,vN,vT,vL; varying vec2 vU; varying float vM; varying float vI; uniform sampler2D uD; uniform float uLit[${ARC.n}]; uniform float uJour; uniform vec3 uC; uniform vec3 uCl;
${CIEL}
vec3 poli(vec3 r){ vec3 c=nuit(vec3(r.x,abs(r.y),r.z)); c+=vec3(1.,.86,.62)*smoothstep(.30,.0,abs(r.x))*smoothstep(.25,.9,r.y)*1.5; c+=vec3(1.,.62,.3)*smoothstep(.18,.0,abs(abs(r.x)-.78))*smoothstep(.62,.0,abs(r.y))*.9; return c; }
void main(){ int i=int(vI+.5); float lit=uLit[i]; vec3 n=normalize(vN), v=normalize(vP-cameraPosition); float d=length(vP-cameraPosition), ao=1.;
  float pierre=step(vM,.5)+step(1.5,vM);
  if(vM<.5||(vM>1.5&&vM<2.5)){ vec2 q=vec2(vU.x,vU.y+(vM>1.5?0.:-.09))/(vM>1.5?.95:.40); vec3 h=texture2D(uD,q*vec2(1.,1.)).xyz; float f=smoothstep(34.,6.,d); vec3 t=normalize(vT),b=cross(n,t); vec2 s=(h.xy*2.-1.)*2.3*f; n=normalize(n+t*s.x+b*s.y); ao=mix(.8,h.z,f); }
  /* trois lampes au pied de chaque pilier : devant, derrière, sous l'arc */
  vec3 p=vec3(abs(vL.x),vL.yz), m=vec3(vL.x<0.?-n.x:n.x,n.yz), e=vec3(0.); vec3 L[3]; L[0]=vec3(${(ARC.demi + B * 0.5).toFixed(2)},.06,${(D + 0.62).toFixed(2)}); L[1]=vec3(L[0].xy,-L[0].z); L[2]=vec3(${(ARC.demi - 0.42).toFixed(2)},.06,0.);
  for(int k=0;k<3;k++){ vec3 l=L[k]-p; float r=length(l); l/=r; float cone=smoothstep(.42,.985,-l.y); e+=vec3(1.,.60,.27)*max(dot(m,l)+.06,0.)*cone/(.10+r*r*.115)*(k==2?.75:1.); }
  float haut=smoothstep(1.6,6.8,vL.y); e*=vec3(1.,.90,.80)*1.02; e+=vec3(1.,.50,.20)*.040*(1.-haut*.6);
  vec3 bleu=vec3(.012,.028,.105)*(.55+.45*n.y)+vec3(.008,.018,.062);
  vec3 cu=vP-uC; float cl=dot(n,-normalize(cu))*.5+.5; e+=uCl*cl/(1.+dot(cu,cu)*.35);
  vec3 c; if(pierre>.5){ vec3 al=vM>2.5?vec3(.50,.45,.40):vec3(.60,.53,.455); c=al*ao*(e*2.1*lit+bleu); vec3 r=reflect(v,n); c+=poli(r)*.045*pow(1.-max(dot(-v,n),0.),3.); }
  else { vec3 r=reflect(v,n); c=vec3(1.,.69,.33)*(poli(r)*(.55+.6*lit)+e*lit*.9)*.95+vec3(.05,.03,.012); }
  gl_FragColor=vec4(brume(c,v,d),1.); }`;

let reliefT: THREE.Texture | null = null;
export function enfilade(u: Record<string, THREE.IUniform>, z: number[] = ARC.z) {
  const g = geometrieArc(), n = ARC.n, i = new Float32Array(n); for (let k = 0; k < n; k++) i[k] = k; g.setAttribute('aI', new THREE.InstancedBufferAttribute(i, 1));
  const m = new THREE.ShaderMaterial({ uniforms: { uD: { value: (reliefT ??= relief()) }, ...u }, vertexShader: VERT, fragmentShader: FRAG, side: THREE.DoubleSide }), x = new THREE.InstancedMesh(g, m, n), t = new THREE.Matrix4();
  for (let k = 0; k < n; k++) x.setMatrixAt(k, t.makeTranslation(0, 0, z[k] ?? -400)); x.count = Math.min(n, z.length); x.frustumCulled = false; return x;
}
