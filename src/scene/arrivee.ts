import * as THREE from 'three';
import { toCreasedNormals } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { ARC, CIEL, enfilade } from './arcade';
import { Tirage } from './image';
import { habits, modele, objet, type Modele } from './modeles';
import { mele, serre, texBruit, versDt } from './outils';

/**
 * Le hero : une voiture noire sur un plateau tournant, au milieu d'une enfilade d'arcs, sur un sol poli.
 * Tout est en volume : la caméra se déplace avec le curseur, puis passe sous le premier arc au défilement. Le sol renvoie la vraie image de la scène.
 */
const doux = (x: number) => { x = serre(x); return x * x * (3 - 2 * x); };
const P = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
const brille = (r: number, v: number, b: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(r, v, b) });

/** Ce que la carrosserie reflète : une longue verrière au-dessus, les piliers éclairés de chaque côté, la lueur du fond. */
export function reflets(r: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), b = (k: number, c: string, x: number, y: number, z: number, l: number, h: number, p: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(40, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 v; void main(){ vec3 c=mix(mix(vec3(.034,.052,.13),vec3(.070,.058,.050),smoothstep(-.75,.05,v.z)),vec3(.006,.011,.040),smoothstep(-.02,.5,v.y)); c=mix(c,vec3(.010,.013,.03),smoothstep(.0,-.12,v.y)); c+=vec3(1.,.5,.2)*pow(max(-v.z,0.),20.)*2.*step(0.,v.y); gl_FragColor=vec4(c,1.); }' })));
  b(1.9, '#fff0d6', 0, 7.2, 0, 1.1, 0.1, 15); b(0.5, '#ffe2b8', 0, 7.3, 0, 2.6, 0.1, 16); b(1.1, '#ffe2b8', -3.6, 6.2, 0, 0.35, 0.1, 13); b(1.1, '#ffe2b8', 3.6, 6.2, 0, 0.35, 0.1, 13);
  for (const z of [9, 4.6, -4.4, -9]) for (const k of [-1, 1]) { b(4.2, '#ffa65a', k * 4.6, 0.7, z, 0.7, 1.5, 0.8); b(1.5, '#f0803a', k * 4.6, 2.3, z, 0.7, 1.7, 0.8); b(0.45, '#c86a3a', k * 4.4, 4, z, 0.6, 1.8, 0.8); }
  b(0.42, '#cfd3de', -14, 4, 5, 0.3, 5, 10); b(0.36, '#cfd3de', 14, 4, -3, 0.3, 5, 10); b(0.5, '#f3e2c4', 0, 2.6, 14, 9, 1.6, 0.2);
  const p = new THREE.PMREMGenerator(r), t = p.fromScene(s, 0, 0.1, 100, { size: 512, position: new THREE.Vector3(0, 0.8, 0) }); p.dispose(); return t.texture;
}

/** Sépare les triangles d'une pièce selon l'avancée de leur centre sur la voiture. */
function coupe(o: THREE.Mesh, x0: number, avant: boolean) {
  const g = (o.geometry as THREE.BufferGeometry).clone(), p = g.attributes.position, ix = g.index!, v = new THREE.Vector3(), l: number[] = [];
  for (let i = 0; i < ix.count; i += 3) { let x = 0; for (let k = 0; k < 3; k++) x += v.fromBufferAttribute(p, ix.getX(i + k)).applyMatrix4(o.matrixWorld).x / 3; if (x > x0 === avant) l.push(ix.getX(i), ix.getX(i + 1), ix.getX(i + 2)); }
  g.setIndex(l); return g;
}

/** Réglages du sol qui ne servent pas partout, à zéro. */
export const solVide = () => ({ uDisc: { value: -9 }, uAuto: { value: 0 }, uFeu: { value: 0 }, uA: { value: 0 }, uCar: { value: 0 }, uOm: { value: Array.from({ length: 10 }, () => new THREE.Vector4(0, 0, 0, -1)) }, uLa: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, 0, 1)) }, uLc: { value: Array.from({ length: 6 }, () => new THREE.Vector3(1, 0.5, 0.2)) }, uRo: { value: Array.from({ length: 6 }, () => new THREE.Vector4(0, 0, -99, 0)) } });
const aire = (o: THREE.Mesh) => { const p = o.geometry.attributes.position, ix = o.geometry.index!, a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3(); let s = 0; for (let i = 0; i < ix.count; i += 3) { a.fromBufferAttribute(p, ix.getX(i)).applyMatrix4(o.matrixWorld); b.fromBufferAttribute(p, ix.getX(i + 1)).applyMatrix4(o.matrixWorld).sub(a); c.fromBufferAttribute(p, ix.getX(i + 2)).applyMatrix4(o.matrixWorld).sub(a); s += b.cross(c).length() / 2; } return s; };

export function habille(m: Modele, feux: THREE.Material[], teinte = ['#03050d', 0.35] as [string, number]) {
  const V: Record<string, THREE.Material> = {
    z_peinture: P({ color: teinte[0], metalness: teinte[1], roughness: 0.34, clearcoat: 1, clearcoatRoughness: 0.015, envMapIntensity: 1.15 }), z_verre: P({ color: '#05070d', metalness: 0, roughness: 0.02, ior: 1.6, transparent: true, opacity: 0.86, envMapIntensity: 1.1 }),
    z_chrome: P({ color: '#e9e4da', metalness: 1, roughness: 0.09, envMapIntensity: 1.15 }), z_arriere: feux[1], z_lentille: feux[0],
    z_avant: P({ color: '#77716a', metalness: 0.92, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 0.9 }), // dans ce modèle, ce nom est celui du capot : argent satiné z_noir: P({ color: '#07080b', metalness: 0.1, roughness: 0.5 }),
  };
  const tout = new THREE.Group(), corps = new THREE.Group(); corps.rotation.y = -Math.PI / 2; tout.add(corps); const roues: THREE.Group[] = []; let x: Record<string, string> = {};
  m.racine.traverse((o) => { if (o.userData.roues) x = o.userData as Record<string, string>; });
  const jante = P({ color: '#cfc8bb', metalness: 1, roughness: 0.4, envMapIntensity: 1 }), lisses = new Map<THREE.BufferGeometry, THREE.BufferGeometry>(), lisse = (g: THREE.BufferGeometry) => { let x = lisses.get(g); if (!x) { x = toCreasedNormals(g, 1.2); lisses.set(g, x); } return x; }; // les roues du modèle sont taillées à facettes
  let capot = false; m.racine.traverse((o) => { if (o instanceof THREE.Mesh && (o.material as THREE.Material).name === 'z_avant') capot = aire(o) > 0.5; }); if (!capot) { V.z_avant = feux[0]; V.z_lentille = V.z_verre; } // selon le modèle, z_avant est le capot ou les phares
  const pose = (src: THREE.Object3D, dans: THREE.Object3D, roue = false) => src.traverse((o) => { if (o instanceof THREE.Mesh) { const nom = (o.material as THREE.Material).name, optique = capot && nom === 'z_lentille', y = new THREE.Mesh(optique ? coupe(o, 2.62, true) : roue ? lisse(o.geometry) : o.geometry, roue && nom === 'z_chrome' ? jante : V[nom] ?? o.material); if (optique) { const c = new THREE.Mesh(coupe(o, 2.62, false), V.z_verre); c.matrixAutoUpdate = false; c.matrix.copy(o.matrixWorld); dans.add(c); } y.matrixAutoUpdate = false; y.matrix.copy(o.matrixWorld); y.frustumCulled = false; if ((y.material as THREE.Material).transparent) y.renderOrder = 5; dans.add(y); } });
  for (const n of m.racine.children) if (n.name.startsWith('roue')) for (const [a, b, c, k] of JSON.parse(x.roues ?? '[]') as number[][]) { const t = new THREE.Group(), r = new THREE.Group(); t.position.set(a, b, c); t.rotation.y = k < 0 ? Math.PI : 0; t.add(r); r.userData.k = k; pose(n, r, true); corps.add(t); roues.push(r); } else pose(n, corps);
  return { tout, roule: (a: number) => { for (const r of roues) r.rotation.z = -a * r.userData.k; } };
}

/** Une moto de la maison, sans pilote : elle attend son cortège. */
export function motoNue(m: Modele, feu: THREE.Material) {
  const h = habits({ L: feu, D: feu, A: new THREE.MeshBasicMaterial({ color: '#7a3a08' }), R: new THREE.MeshBasicMaterial({ color: '#200004' }) }), { tout, n } = objet(m, h), t = n.tete;
  if (t) tout.remove(t); tout.traverse((o) => { if (o instanceof THREE.Mesh && [h.J, h.B, h.S].includes(o.material)) o.visible = false; }); return tout;
}
function escorte(m: Modele, feu: THREE.Material) {
  const g = new THREE.Group(), tout = motoNue(m, feu);
  for (const [x, z, a] of [[-1.62, -6.3, 0.1], [1.62, -6.3, -0.1], [-1.62, -10.9, 0.08], [1.62, -10.9, -0.08], [-1.62, -15.5, 0.05], [1.62, -15.5, -0.05]]) { const c = tout.clone(); c.position.set(x, 0, z); c.rotation.y = a; g.add(c); } return g;
}

export const SOL_V = 'varying vec3 vP; varying vec4 vQ; uniform mat4 uM; void main(){ vP=(modelMatrix*vec4(position,1.)).xyz; vQ=uM*vec4(vP,1.); gl_Position=projectionMatrix*viewMatrix*vec4(vP,1.); }';
export const SOL_F = /* glsl */ `varying vec3 vP; varying vec4 vQ; uniform sampler2D uG,uN; uniform float uLit[${ARC.n}],uZ[${ARC.n}],uA,uFeu,uJour,uT,uMip,uCar,uDisc,uAuto; uniform vec3 uC,uCl; uniform vec4 uOm[10],uLa[6],uRo[6]; uniform vec3 uLc[6];
${CIEL}
float br(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture2D(uN,(i+f+.5)/128.).x; }
float fb(vec2 p){ return br(p)*.5+br(p*2.03+7.1)*.27+br(p*4.1+3.3)*.15+br(p*8.3+9.7)*.08; }
float trait(float x,float l,float a){ return 1.-smoothstep(l,l+a,abs(x)); }
void main(){ vec2 p=vP.xz; vec3 v=normalize(vP-cameraPosition); float d=length(vP-cameraPosition),R=length(p),fw=max(fwidth(p.x),fwidth(p.y));
  float disque=smoothstep(uDisc+.01,uDisc-.01,R); float ca=cos(uA),sa=sin(uA); vec2 q=mat2(ca,sa,-sa,ca)*(p-vec2(0.,0.)); /* repère du plateau */
  vec2 g=vec2(p.x+.6,p.y+.15)/1.2, gi=floor(g), gf=abs(fract(g)-.5); float joint=max(trait(.5-gf.x,.0022,fw*.9+.001),trait(.5-gf.y,.0022,fw*.9+.001))*(1.-disque)*smoothstep(30.,8.,d);
  float veine=fb(p*1.1+fb(p*.7)*3.); float ton=mix(.75,1.2,br(gi*7.3+.5))*(1.-disque)+disque*.9;
  float mouille=smoothstep(.34,.62,fb(p*.42+4.)); float rug=mix(.52,.10,mouille); rug=mix(rug,.13,disque);
  /* laiton : deux filets et des graduations qui tournent avec la voiture */
  float an=atan(q.y,q.x); float lt=max(trait(R-uDisc,.011,fw),trait(R-uDisc+.21,.005,fw)); float gr=abs(fract(an*72./6.2831853)-.5)/72.*6.2831853*R; float maj=step(.5,trait(fract(an*12./6.2831853+.5)-.5,.05,.001)); lt=max(lt,trait(.5/72.*6.2831853*R-gr,.004+maj*.004,fw)*step(uDisc-mix(.105,.18,maj),R)*step(R,uDisc-.035)); lt*=smoothstep(36.,14.,d);
  /* reflet : la vraie image de la scène, étirée par le poli */
  vec2 u=vQ.xy/vQ.w; vec2 w=vec2(br(p*5.+vec2(0.,uT*.0))-.5,br(p*5.+31.)-.5)*(.006+.012*rug)*(1.-disque*.75)*(1.-.4*mouille); vec2 on=vec2(0.); float cr=0.; for(int i=0;i<6;i++){ vec2 f=p-uRo[i].xy; float r=length(f),a=uT-uRo[i].z; if(a<0.||a>3.) continue; float x=r-a*1.9; float o=sin(x*10.)*exp(-x*x*5.-a*1.35)*uRo[i].w; on+=f/max(r,.05)*o; cr+=max(o,0.); } u+=w+on*vec2(.030,.055); float et=rug*.075; vec3 s=vec3(0.); float k=0.;
  for(int i=0;i<9;i++){ float f=float(i)/8.; float o=(f*f-.12)*et; float m=uMip*rug*(1.4+3.*f); float z=1.2-f; s+=min(textureLod(uG,u-vec2((br(p*23.+float(i)*3.7)-.5)*et*.10,o),m).rgb,vec3(9.))*z; k+=z; } s/=k;
  float co=max(-v.y,0.),fr=.045+.955*pow(1.-co,5.); fr=mix(fr,fr*.72,rug); fr=min(fr*1.15,.92);
  /* lumière directe */
  vec3 e=vec3(0.); for(int i=0;i<${ARC.n};i++){ float zz=uZ[i]; vec2 a=vec2(abs(p.x)-${(ARC.demi + ARC.large / 2).toFixed(2)},abs(p.y-zz)-1.05); float r2=dot(a,a); vec2 b=vec2(abs(p.x)-${(ARC.demi - 0.42).toFixed(2)},p.y-zz); e+=vec3(1.,.56,.24)*uLit[i]*(.55/(1.+r2*5.)+.35/(1.+dot(b,b)*7.)+.05/(1.+r2*.25)); }
  float av=q.y-2.75; for(float k2=-1.;k2<2.;k2+=2.){ float x=q.x-k2*.72; float l=max(av,0.); float c=exp(-pow(x/(.18+l*.20),2.))*smoothstep(.0,.9,l)*(1./(.7+l*l*.055)); e+=vec3(1.,.90,.74)*c*uFeu*.5; }
  vec3 cu=vP-uC; e+=uCl*.8/(1.+dot(cu,cu)*.5);
  vec2 bo=abs(q-vec2(0.,uCar))-vec2(.72,2.45); float som=length(max(bo,0.)); float ombre=mix(.08,1.,smoothstep(.0,.95,som)); ombre=mix(1.,ombre,uAuto);
  for(int i=0;i<10;i++){ vec4 o=uOm[i]; if(o.w<-.5) continue; float c2=cos(o.z),s2=sin(o.z); vec2 f=p-o.xy; f=mat2(c2,s2,-s2,c2)*f; vec2 b2=abs(f)-vec2(.16,.95); ombre*=mix(.16,1.,smoothstep(.0,.42,length(max(b2,0.)))); float l2=max(f.y-1.05,0.); e+=vec3(1.,.90,.74)*exp(-pow(f.x/(.14+l2*.22),2.))*smoothstep(.0,.7,l2)*o.w*.42/(.6+l2*l2*.09); }
  for(int i=0;i<6;i++){ vec2 f=p-uLa[i].xy; e+=uLc[i]*uLa[i].z/(1.+dot(f,f)*uLa[i].w); } e*=ombre;
  e+=vec3(1.,.74,.42)*cr*.5; vec3 base=mix(vec3(.030,.036,.062),vec3(.062,.066,.092),veine)*ton; vec3 c=base*(e*1.25+vec3(.05,.10,.30)*ombre*.55); c=mix(c,vec3(.55,.33,.13)*(e*.8+.10)+vec3(.02,.012,.004),lt*.85); c*=1.-joint*.75;
  c+=s*mix(vec3(1.),vec3(1.,.72,.40),lt)*mix(fr,.8,lt*.8)*(1.-joint*.65); gl_FragColor=vec4(brume(c,v,d),1.); }`;

export class Arrivee {
  private r: THREE.WebGLRenderer; private s = new THREE.Scene(); private cam = new THREE.PerspectiveCamera(28, 1.6, 0.1, 120); private mir = new THREE.PerspectiveCamera(); private t2: THREE.WebGLRenderTarget; private tir: Tirage;
  private lit = new Float32Array(ARC.n); private feu = Object.assign(brille(1, 1, 1), { transparent: true, opacity: 0.62 }); private rouge = brille(1, 0.03, 0.02); private feuM = brille(1, 1, 1); private sol: THREE.Mesh; private solU: Record<string, THREE.IUniform>; private jour = { value: 0 }; private curs = { value: new THREE.Vector3(0, 1, 5) }; private cursL = { value: new THREE.Vector3() };
  private auto: ReturnType<typeof habille> | null = null; private plateau = new THREE.Group(); private boucle = 0; private avant = 0; private t = 0; private allume = -1; private L = 0; private H = 0; private ratio: number; private lent = 0; private pair = 0;
  private x = 0; private y = 0; private cx = 0; private cy = 0; private pres = 0; private vu = 0; private p = 0; private visible = true; private voit: IntersectionObserver; private tactile = matchMedia('(hover: none)').matches; private faible: boolean; private essai = location.search.includes('essai');
  constructor(private toile: HTMLCanvasElement, private cadre: HTMLElement) {
    this.r = new THREE.WebGLRenderer({ canvas: toile, antialias: false, alpha: false, powerPreference: 'high-performance' }); this.r.toneMapping = THREE.NoToneMapping; this.r.setClearColor('#02040f'); this.r.info.autoReset = false;
    this.faible = this.tactile || innerWidth < 760; this.ratio = Math.min(devicePixelRatio || 1, this.faible ? 1.6 : 2, Math.sqrt((this.faible ? 1.3e6 : 3e6) / (innerWidth * innerHeight)));
    this.t2 = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter }); this.tir = new Tirage(this.r, this.faible ? 2 : 4);
    const c = { uJour: this.jour, uLit: { value: this.lit }, uC: this.curs, uCl: this.cursL };
    this.s.environment = reflets(this.r); this.s.add(this.plateau, enfilade(c));
    this.s.add(new THREE.Mesh(new THREE.SphereGeometry(80, 32, 20), new THREE.ShaderMaterial({ uniforms: c, side: THREE.BackSide, depthWrite: false, vertexShader: 'varying vec3 v; void main(){ v=position; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: `varying vec3 v; uniform float uJour; ${CIEL} void main(){ gl_FragColor=vec4(nuit(normalize(v)),1.); }` })));
    this.solU = { ...solVide(), uDisc: { value: 3.51 }, uAuto: { value: 1 }, ...c, uG: { value: this.t2.texture }, uN: { value: texBruit() }, uZ: { value: new Float32Array(ARC.z) }, uT: { value: 0 }, uMip: { value: 1 }, uM: { value: new THREE.Matrix4() } };
    this.sol = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), new THREE.ShaderMaterial({ uniforms: this.solU, vertexShader: SOL_V, fragmentShader: SOL_F })); this.sol.rotation.x = -Math.PI / 2; this.sol.position.z = -12; this.s.add(this.sol);
    const m = modele(this.faible ? 'auto-phantom' : 'phantom'), mo = modele('moto-l'), attend = () => { if (!m.image || !mo.image) { this.boucle = requestAnimationFrame(attend); return; } this.auto = habille(m, [this.feu, this.rouge]); this.plateau.add(this.auto.tout); this.s.add(escorte(mo, this.feuM)); this.taille(); const va = () => { this.allume = this.t; this.cadre.dataset.pret = '1'; }; this.r.compileAsync(this.s, this.cam).then(va, va); this.boucle = requestAnimationFrame(this.image); }; attend();
    addEventListener('resize', this.taille); addEventListener('pointermove', this.bouge, { passive: true }); document.addEventListener('pointerleave', this.sortie);
    this.voit = new IntersectionObserver((l) => { this.visible = l[0].isIntersecting; if (this.visible && this.auto) { cancelAnimationFrame(this.boucle); this.avant = performance.now(); this.boucle = requestAnimationFrame(this.image); } }, { rootMargin: '10%' }); this.voit.observe(toile);
    if (this.essai) (window as unknown as { arrivee: Arrivee }).arrivee = this;
  }
  private bouge = (e: PointerEvent) => { this.cx = (e.clientX / innerWidth) * 2 - 1; this.cy = 1 - (e.clientY / innerHeight) * 2; this.pres = e.pointerType === 'mouse' ? 1 : 0.8; };
  private sortie = () => { this.pres = 0; };
  private taille = () => {
    const b = this.toile.parentElement!.getBoundingClientRect(), l = Math.round(b.width), h = Math.round(b.height); if (l < 2 || (this.tactile && l === this.L && Math.abs(h - this.H) < 140 && this.H)) return;
    this.L = l; this.H = h; this.r.setPixelRatio(this.ratio); this.r.setSize(l, h, false); const w = Math.round(l * this.ratio), k = Math.round(h * this.ratio); this.tir.taille(w, k); const q = this.faible ? 0.5 : 0.6; this.t2.setSize(Math.round(w * q), Math.round(k * q)); this.solU.uMip.value = Math.max(0.6, Math.log2(k * q / 260)); this.cam.aspect = l / h;
  };
  /** Place la caméra. p : avancée du défilement ; x, y : curseur adouci. */
  private cadreCam() {
    const a = this.cam.aspect, haut = serre((1.15 - a) / 0.6), p = this.p, e1 = doux(p / 0.72), e2 = doux((p - 0.55) / 0.45), souffle = Math.sin(this.t * 0.23) * 0.16, x = this.x + souffle, y = this.y + Math.sin(this.t * 0.17 + 1) * 0.1;
    const z = mele(mele(12.4, 16.6, haut), mele(6.1, 9.2, haut), e1) + e2 * 0.5, px = mele(1.15 * x + 0.35, 0.7 * x + mele(1.75, 0.9, haut), e1), h = mele(mele(1.28, 1.6, haut) + y * 0.42, 0.78 + y * 0.2, e1);
    this.cam.fov = mele(mele(28, 41, haut), mele(33, 43, haut), e1); this.cam.position.set(px * (1 - e2 * 0.75), Math.max(0.32, h - e2 * 0.12), z); this.cam.lookAt(mele(0.12 * x, 0.1, e1), mele(1.18, 0.82, e1), mele(-1, 1.6, e1)); this.cam.updateProjectionMatrix();
    const g = this.cam.projectionMatrix.elements, dx = mele(mele(0, 0, haut), mele(-0.46, 0, haut), e1) * (1 - e2), dy = mele(mele(-0.27, -0.2, haut), mele(-0.08, -0.16, haut), e1); g[8] += dx; g[9] += dy; this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert(); this.cam.updateMatrixWorld(); // décentrement d'objectif, comme une chambre photo
  }
  private miroir() {
    const c = this.cam, m = this.mir, d = new THREE.Vector3(0, 0, -1).applyQuaternion(c.quaternion), v = c.position.clone().add(d); m.position.set(c.position.x, -c.position.y, c.position.z); m.up.set(0, -1, 0); m.lookAt(v.x, -v.y, v.z); m.near = c.near; m.far = c.far; m.projectionMatrix.copy(c.projectionMatrix); m.projectionMatrix.elements[8] *= -1; m.projectionMatrixInverse.copy(m.projectionMatrix).invert(); m.updateMatrixWorld();
    const u = this.solU.uM.value as THREE.Matrix4; u.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1).multiply(m.projectionMatrix).multiply(m.matrixWorldInverse);
  }
  private image = (ms: number) => {
    if (this.visible) this.boucle = requestAnimationFrame(this.image); const brut = Math.max(0.001, (ms - this.avant) / 1000); this.avant = ms; if (!this.visible || document.documentElement.hasAttribute('data-pause') && this.vu > 0.99) return;
    this.avance(Math.min(0.05, brut)); if (!this.essai && brut < 0.4) { this.lent = versDt(this.lent, brut, 1.2, Math.min(brut, 0.1)); if (this.t > 3 && this.lent > 0.025 && this.ratio > 0.62) { this.ratio = Math.max(0.62, this.ratio * 0.82); this.lent = 0.016; this.L = 0; this.taille(); } }
    if (!this.essai) this.tire();
  };
  /** Fait passer le temps sans dessiner ; sert aussi aux essais. */
  avance(dt: number) {
    this.t += dt; const b = this.cadre.getBoundingClientRect(), course = Math.max(1, b.height - this.H), but = serre(-b.top / course); this.p = versDt(this.p, but, 7, dt);
    const st = this.cadre.style, s1 = doux((this.p - 0.06) / 0.22), s2 = doux((this.p - 0.36) / 0.14) * (1 - doux((this.p - 0.78) / 0.14)); st.setProperty('--s1', s1.toFixed(3)); st.setProperty('--s2', s2.toFixed(3)); this.cadre.toggleAttribute('data-parti', s1 > 0.6);
    const tx = this.pres ? this.cx * this.pres : 0, ty = this.pres ? this.cy * this.pres : 0; this.x = versDt(this.x, tx, 2.6, dt); this.y = versDt(this.y, ty, 2.6, dt); this.vu = versDt(this.vu, this.allume < 0 ? 0 : 1, 2.2, dt);
    const a = this.allume < 0 ? 0 : this.t - this.allume; for (let i = 0; i < ARC.n; i++) this.lit[i] = (i ? 1 : 0.55) * doux((a - 0.15 - (ARC.n - 1 - i) * 0.17) / 0.9) * (0.96 + 0.04 * Math.sin(this.t * 0.9 + i * 1.7)); this.jour.value = doux(a / 1.4);
    const f0 = a < 1.5 ? 0 : a < 1.62 ? 0.7 : a < 1.76 ? 0.05 : doux((a - 1.76) / 0.6), e1 = doux(this.p / 0.72), e2 = doux((this.p - 0.6) / 0.4), f = f0 * (1 + 0.2 * e1 + 0.45 * e2); this.feu.color.setRGB(0.10 + 2.5 * f, 0.11 + 2.2 * f, 0.14 + 1.75 * f); this.solU.uFeu.value = f; { const g = doux((a - 1.1) / 0.5) * 5; this.feuM.color.setRGB(0.1 + g, 0.1 + g * 0.88, 0.1 + g * 0.66); } this.rouge.color.setRGB(0.12 + 1.6 * f0, 0.01, 0.01);
    const repos = 0.62 * Math.cos(this.t * 0.13) - this.x * 0.32, ang = mele(mele(repos, -0.42 - this.x * 0.12, e1), -0.02, e2); this.plateau.rotation.y = ang; this.solU.uA.value = ang; this.solU.uT.value = this.t; if (this.auto) { const z = e2 * 0.9; this.auto.tout.position.z = z; this.auto.roule(z / 0.395); this.solU.uCar.value = z; }
    this.s.environmentRotation.y = this.x * 0.22; this.s.environmentIntensity = 0.12 + 0.88 * doux((a - 0.3) / 1.6);
    this.curs.value.set(this.x * 3.6, 1.5 + this.y * 1.3, 4.2); const k = this.vu * (this.pres ? 0.55 : 0.12); this.cursL.value.set(versDt(this.cursL.value.x, k, 3, dt), versDt(this.cursL.value.y, k * 0.8, 3, dt), versDt(this.cursL.value.z, k * 0.52, 3, dt));
  }
  tire() {
    if (!this.L) this.taille(); this.cadreCam(); const r = this.r; r.info.reset();
    if (!this.faible || (this.pair ^= 1) || this.essai) { this.miroir(); this.sol.visible = false; r.setRenderTarget(this.t2); r.clear(); r.render(this.s, this.mir); this.sol.visible = true; }
    r.setRenderTarget(this.tir.brut); r.clear(); r.render(this.s, this.cam); this.tir.sort(this.t, this.allume < 0 ? 0 : 1);
  }
  /** Essais : quelle matière se trouve à ce point de l'image. */
  sonde(x: number, y: number) { const r = new THREE.Raycaster(); r.setFromCamera(new THREE.Vector2(x, y), this.cam); const h = r.intersectObject(this.plateau, true)[0]; if (!h) return null; const m = (h.object as THREE.Mesh).material as THREE.MeshPhysicalMaterial; return [m.name, m.type, m.color?.getHexString(), m.roughness, m.metalness, h.normal?.toArray().map((q) => +q.toFixed(2))]; }
  saute(s: number) { for (let i = 0; i < s * 25; i++) this.avance(0.04); this.tire(); return [this.r.info.render.calls, this.r.info.render.triangles, +this.p.toFixed(2)]; }
  ferme() { cancelAnimationFrame(this.boucle); this.voit.disconnect(); removeEventListener('resize', this.taille); removeEventListener('pointermove', this.bouge); document.removeEventListener('pointerleave', this.sortie); this.tir.ferme(); this.t2.dispose(); this.r.dispose(); }
}
