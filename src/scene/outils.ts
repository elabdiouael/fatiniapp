import * as THREE from 'three';

/** Les couleurs du site : l'or et le bleu nuit, puis quatre touches légères, celles des sels qui colorent un vrai feu d'artifice. */
export const C = { nuit: '#040a2b', bleu: '#0b1f6b', roi: '#1c3fb8', or: '#f0c060', orClair: '#ffe6ae', ivoire: '#fff4de', rose: '#ff6f91', turquoise: '#5fe3d0', lilas: '#b89cff', ambre: '#ff9a48' };
export const TOUCHES = [C.or, C.rose, C.turquoise, C.orClair, C.lilas, C.ambre];
export const col = (c: string) => { const x = new THREE.Color().setStyle(c, THREE.LinearSRGBColorSpace); return x; };
export const lin = (c: string) => new THREE.Color(c);

export const serre = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const mele = (a: number, b: number, k: number) => a + (b - a) * k;
export const versDt = (a: number, b: number, vitesse: number, dt: number) => a + (b - a) * (1 - Math.exp(-vitesse * dt));
export const sortie = (x: number) => 1 - (1 - serre(x)) ** 4;
export const depasse = (x: number) => { x = serre(x) - 1; return 1 + 2.4 * x ** 3 + 1.4 * x ** 2; };
export const rebond = (x: number) => { x = serre(x); if (x < 0.36) return 7.6 * x * x; if (x < 0.73) return 7.6 * (x -= 0.545) * x + 0.74; if (x < 0.91) return 7.6 * (x -= 0.82) * x + 0.935; return 7.6 * (x -= 0.955) * x + 0.984; };
export const hasard = (g: number) => () => { g = (g * 1664525 + 1013904223) >>> 0; return g / 4294967296; };

/** Bruit doux en texture : bien moins cher qu'un bruit calculé, surtout sur téléphone. */
let bruitTex: THREE.DataTexture | null = null;
export function texBruit() {
  if (bruitTex) return bruitTex;
  const n = 128, r = hasard(7), d = new Uint8Array(n * n * 4); for (let i = 0; i < d.length; i++) d[i] = r() * 255;
  bruitTex = new THREE.DataTexture(d, n, n, THREE.RGBAFormat); bruitTex.wrapS = bruitTex.wrapT = THREE.RepeatWrapping; bruitTex.magFilter = bruitTex.minFilter = THREE.LinearFilter; bruitTex.needsUpdate = true;
  return bruitTex;
}
export const GLSL = /* glsl */ `
uniform sampler2D uN;
float bruit(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return texture2D(uN,(i+f+.5)/128.).x; }
float fbm(vec2 p){ return bruit(p)*.52+bruit(p*2.03+7.1)*.27+bruit(p*4.1+3.3)*.14+bruit(p*8.2+9.7)*.07; }
mat2 tourne(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float boite(vec2 p,vec2 b,float r){ vec2 q=abs(p)-b+r; return length(max(q,0.))+min(max(q.x,q.y),0.)-r; }
/* arc outrepassé, p centré, b demi-taille */
float arche(vec2 p,vec2 b){ float s=b.y-b.x*1.32; if(p.y<s) return max(abs(p.x)-b.x,-p.y-b.y); vec2 q=vec2(abs(p.x),p.y-s); float R=b.x*1.36; return length(q-vec2(b.x-R,0.)+vec2(0.,0.))-R; }
vec3 rampe(float i,vec3 t){ vec3 c=t*smoothstep(0.,.55,i); c=mix(c,vec3(1.,.86,.52),smoothstep(.45,.85,i)); return mix(c,vec3(1.,.98,.9),smoothstep(.85,1.25,i))*smoothstep(0.,.35,i)*1.15; }
/* un jet de flamme : p en unités de hauteur, base en 0 */
float jet(vec2 p,float h,float t,float s){ if(h<.02) return 0.; float y=p.y/h; if(y<-.05||y>1.4||abs(p.x)>.6) return 0.;
  vec2 q=vec2(p.x*5.+s*9.7,p.y*3.4-t*4.6); float n=fbm(q),m=fbm(q*2.1+n*2.);
  float w=mix(.045,.2,pow(clamp(y,0.,1.),.7))*(.7+.5*h); float x=(p.x+(n-.5)*.26*y)/w;
  float c=1.-x*x; c*=1.-smoothstep(.5,1.25,y+(m-.5)*.9); return clamp(c*(.5+m*1.25),0.,1.4)*smoothstep(-.05,.03,y); }
`;

export const quad = new THREE.PlaneGeometry(2, 2);
export const camPlate = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
type U = Record<string, THREE.IUniform>;
/** Une matière d'image calculée. Toutes partagent temps, taille, entrée, survol et position du curseur. */
export function matiere(frag: string, u: U = {}, o: THREE.ShaderMaterialParameters = {}, vert?: string) {
  return new THREE.ShaderMaterial({
    uniforms: { uN: { value: texBruit() }, uT: { value: 0 }, uR: { value: new THREE.Vector2(1, 1) }, uV: { value: 0 }, uH: { value: 0 }, uS: { value: new THREE.Vector2() }, ...u },
    vertexShader: vert ?? 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }', fragmentShader: `varying vec2 vU; uniform float uT,uV,uH; uniform vec2 uR,uS;\n${GLSL}\n${frag}`,
    transparent: true, depthTest: false, depthWrite: false, ...o,
  });
}
/** Remplit les réglages communs ; uS est en pixels depuis le centre, y vers le haut. */
export const commun = (m: THREE.ShaderMaterial, e: Etat) => { const u = m.uniforms; u.uT.value = e.t; u.uR.value.set(e.l, e.h); u.uV.value = e.vu; u.uH.value = e.hov; u.uS.value.set(e.x * e.l / 2, e.y * e.h / 2); };

/** Ce que chaque scène reçoit à chaque image. x et y vont de -1 à 1, y vers le haut ; vu et hov de 0 à 1. */
export interface Etat { t: number; dt: number; age: number; vu: number; hov: number; x: number; y: number; vx: number; vy: number; l: number; h: number; ratio: number }
/** `attend` : les images sans lesquelles la scène ne commence pas son entrée. */
export interface Vue { scene: THREE.Scene; cam: THREE.Camera; attend?: { image: unknown }[]; monte?(): void; maj(e: Etat): void; clic?(e: Etat): void; regle?(o: Record<string, unknown>): void }

const chargeur = new THREE.TextureLoader(), cache = new Map<string, THREE.Texture>();
/** Pour les essais sans navigateur, `source.lit` peut être remplacé. */
export const source = { lit: (nom: string): THREE.Texture => chargeur.load(`${import.meta.env.BASE_URL}i/${nom}.webp`) };
export function image(nom: string, mip = false) {
  let t = cache.get(nom);
  if (!t) { t = source.lit(nom); t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = mip; t.minFilter = mip ? THREE.LinearMipmapLinearFilter : THREE.LinearFilter; t.anisotropy = 4; cache.set(nom, t); }
  return t;
}

/** Le studio qui se reflète dans l'or : un plafond chaud, des bandes de lumière, un sol bleu nuit. */
let env: THREE.Texture | null = null;
export function studio(r: THREE.WebGLRenderer) {
  if (env) return env;
  const s = new THREE.Scene(), b = (c: string, k: number, x: number, y: number, z: number, l: number, h: number, p: number) => { const m = new THREE.Mesh(new THREE.BoxGeometry(l, h, p), new THREE.MeshBasicMaterial({ color: lin(c).multiplyScalar(k) })); m.position.set(x, y, z); s.add(m); };
  s.add(new THREE.Mesh(new THREE.SphereGeometry(20, 24, 16), new THREE.ShaderMaterial({ side: THREE.BackSide, vertexShader: 'varying vec3 v; void main(){ v=normalize(position); gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }', fragmentShader: 'varying vec3 v; void main(){ vec3 c=mix(vec3(.004,.012,.07),vec3(.05,.09,.32),smoothstep(-.6,.5,v.y)); c+=vec3(.9,.55,.22)*pow(max(v.y,0.),3.)*.7; gl_FragColor=vec4(c,1.); }' })));
  b('#fff0d2', 14, -7, 5, 3, 0.7, 9, 3); b('#ffd9a0', 9, 7, 3, 5, 0.6, 7, 2.4); b('#ffffff', 10, 0, 9, -2, 9, 0.4, 2.5); b('#7fa0ff', 5, 5, -2, -8, 5, 3, 0.4); b('#ff8fa6', 3, -8, -3, -4, 0.4, 3, 3); b('#d8923c', 0.5, 0, 2, 11, 15, 6, 0.4); b('#ffd894', 5, -3, 4, 10, 1, 6, 0.4);
  const p = new THREE.PMREMGenerator(r); env = p.fromScene(s, 0.02).texture; p.dispose(); return env;
}
export const or3 = (o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: '#f1bb58', metalness: 1, roughness: 0.2, ...o });
export const laque = (c = '#060913', o: THREE.MeshStandardMaterialParameters = {}) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.4, roughness: 0.22, ...o });

/** Halo rond, additif. */
export function halo(c: string, taille: number, force = 1) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({ uniforms: { uC: { value: col(c) }, uF: { value: force } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, vertexShader: 'varying vec2 v; void main(){ v=uv*2.-1.; vec4 p=modelViewMatrix*vec4(0.,0.,0.,1.); p.xy+=position.xy*vec2(length(modelMatrix[0].xyz),length(modelMatrix[1].xyz)); gl_Position=projectionMatrix*p; }', fragmentShader: 'varying vec2 v; uniform vec3 uC; uniform float uF; void main(){ float d=length(v); float a=pow(max(1.-d,0.),2.6)+.5*pow(max(1.-d*3.2,0.),2.); gl_FragColor=vec4(uC*a*uF,1.); }' }));
  m.scale.setScalar(taille); return m as THREE.Mesh<THREE.PlaneGeometry, THREE.ShaderMaterial>;
}
/** Forme d'une porte à arc brisé, base au sol, centrée en x. */
export function formeArche(l: number, h: number, cote: -1 | 0 | 1 = 0) {
  const s = new THREE.Shape(), a = l / 2, n = h - a * 1.32;
  if (cote === 0) { s.moveTo(-a, 0); s.lineTo(-a, n); s.bezierCurveTo(-a * 1.03, n + a * 0.62, -a * 0.5, h - a * 0.2, 0, h); s.bezierCurveTo(a * 0.5, h - a * 0.2, a * 1.03, n + a * 0.62, a, n); s.lineTo(a, 0); s.closePath(); }
  else { const c = cote; s.moveTo(0, 0); s.lineTo(c * a, 0); s.lineTo(c * a, n); s.bezierCurveTo(c * a * 1.03, n + a * 0.62, c * a * 0.5, h - a * 0.2, 0, h); s.closePath(); }
  return s;
}
