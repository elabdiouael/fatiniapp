import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { MeshoptDecoder as SECOURS } from '../vendor/meshopt_decodeur_js.js';

/** Les objets fabriqués dans Blender (dossier blender/), relus et habillés ici. `image` devient vrai quand le modèle est prêt : une scène peut donc l'attendre comme une texture. */
const choisi: Promise<typeof SECOURS> = MeshoptDecoder.supported ? MeshoptDecoder.ready.then(() => MeshoptDecoder as unknown as typeof SECOURS, () => SECOURS) : Promise.resolve(SECOURS);
const decodeur = { supported: true, ready: Promise.resolve(), decodeGltfBufferAsync: (...a: Parameters<typeof SECOURS.decodeGltfBufferAsync>) => choisi.then((d) => d.decodeGltfBufferAsync(...a)) };
export const lecteur = new GLTFLoader().setMeshoptDecoder(decodeur as unknown as typeof MeshoptDecoder);
/* Les images des modèles passent par une balise image : certaines pages refusent de relire un blob par fetch. */
lecteur.register((l) => { (l as unknown as { textureLoader: THREE.TextureLoader }).textureLoader = new THREE.TextureLoader(); return { name: 'images' }; });
/** Pour les essais sans navigateur, `depot.lit` peut être remplacé. */
export const depot = { lit: (nom: string): Promise<THREE.Object3D> => lecteur.loadAsync(`${import.meta.env.BASE_URL}m/${nom}.glb`).then((g) => g.scene) };
export interface Modele { image: boolean | null; racine: THREE.Object3D }
const cache = new Map<string, Modele>();
export function modele(nom: string): Modele {
  let m = cache.get(nom);
  if (!m) { m = { image: null, racine: new THREE.Group() }; cache.set(nom, m); const x = m; depot.lit(nom).then((r) => { r.updateMatrixWorld(true); x.racine = r; x.image = true; }, (e) => { console.warn('modèle absent', nom, e); x.image = true; }); }
  return m;
}

/** L'ombre des creux, calculée dans Blender et rangée dans la couleur des sommets, éteint la lumière ambiante et les reflets sans salir la couleur. */
export function creux<M extends THREE.MeshStandardMaterial>(m: M, force = 1): M {
  m.vertexColors = true; m.customProgramCacheKey = () => `creux${force}`;
  m.onBeforeCompile = (s) => { s.fragmentShader = s.fragmentShader.replace('#include <color_fragment>', '').replace('#include <aomap_fragment>', `#include <aomap_fragment>\n float ao=mix(1.,vColor.r,${force.toFixed(2)}); reflectedLight.indirectDiffuse*=ao; reflectedLight.indirectSpecular*=ao; reflectedLight.directSpecular*=mix(1.,ao,.6);`); };
  return m;
}
const S = (color: string, metalness: number, roughness: number, o: THREE.MeshStandardMaterialParameters = {}) => creux(new THREE.MeshStandardMaterial({ color, metalness, roughness, ...o }));
const vif = (c: string, k: number) => new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), toneMapped: false });
/** Une matière par lettre, la même que dans Blender. */
export function habits(o: Partial<Record<string, THREE.Material>> = {}): Record<string, THREE.Material> {
  return {
    P: S('#060a1a', 0.55, 0.16, { envMapIntensity: 1.5 }), O: S('#f2b650', 1, 0.2, { envMapIntensity: 1.25 }), C: S('#dfe5f2', 1, 0.13), N: S('#0a0c14', 0.4, 0.42), T: S('#0b0b0d', 0, 0.78), S: S('#0a0a0f', 0.1, 0.5), J: S('#090a11', 0, 0.85), B: S('#eef0f7', 0.05, 0.6), K: S('#04050b', 0.5, 0.1, { envMapIntensity: 1.7 }), W: S('#0a1130', 1, 0.05, { envMapIntensity: 1.6 }),
    V: new THREE.MeshStandardMaterial({ color: '#9db4e6', metalness: 0.2, roughness: 0.05, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, envMapIntensity: 1.4 }),
    L: vif('#fff3d8', 1), D: vif('#fff0cf', 1), A: vif('#ff9a2e', 1), R: vif('#ff2438', 1), ...o,
  };
}
/** Nom Blender « noeud.matiere », points retirés par le chargeur : la dernière lettre utile donne la matière. */
export function pieces(m: Modele): { noeud: string; mat: string; geo: THREE.BufferGeometry; monde: THREE.Matrix4 }[] {
  const l: { noeud: string; mat: string; geo: THREE.BufferGeometry; monde: THREE.Matrix4 }[] = [];
  m.racine.traverse((o) => { if (o instanceof THREE.Mesh) { const n = (o.material as THREE.Material).name.replace(/\W?\d{3}$/, ''); l.push({ noeud: (o.name || o.parent?.name || '').replace(/\d{3}$/, '').slice(0, -n.length).replace(/[._]$/, ''), mat: n, geo: o.geometry, monde: o.matrixWorld }); } });
  return l;
}
/** Remonte un objet : un groupe par noeud (corps, bobine…), prêt à bouger autour du point donné. */
export function objet(m: Modele, h: Record<string, THREE.Material>, axes: Record<string, [number, number, number]> = {}) {
  const tout = new THREE.Group(), n: Record<string, THREE.Group> = {};
  for (const p of pieces(m)) {
    let g = n[p.noeud]; const a = axes[p.noeud] ?? [0, 0, 0]; if (!g) { g = n[p.noeud] = new THREE.Group(); g.position.set(...a); tout.add(g); }
    const x = new THREE.Mesh(p.geo, h[p.mat] ?? h.O); x.matrixAutoUpdate = false; x.matrix.makeTranslation(-a[0], -a[1], -a[2]).multiply(p.monde); x.frustumCulled = false; g.add(x);
  }
  return { tout, n };
}
/** Pierres et lampes de couleur des accessoires. */
const gemme = (c: string) => new THREE.MeshStandardMaterial({ color: c, metalness: 0.5, roughness: 0.08, emissive: new THREE.Color(c), emissiveIntensity: 0.4 });
export const gemmes = () => ({ A: gemme('#ff6f91'), T: gemme('#5fe3d0'), M: gemme('#b89cff'), D2: gemme('#5fe3d0'), L2: gemme('#eef2ff') });
export type NoeudMoto = 'corps' | 'guidon' | 'tete' | 'roue';
const AXE_G = new THREE.Vector3(0, 0.95, 0.56), PENTE = new THREE.Vector3(0, 0.88, -0.36).normalize(), COU = new THREE.Vector3(0, 1.52, -0.13), a = new THREE.Matrix4(), b = new THREE.Matrix4(), q = new THREE.Quaternion(), eu = new THREE.Euler();
/** Un peloton de motos : une seule géométrie pour toutes, chacune avec sa place, son guidon et la tête de son pilote. */
export class Peloton {
  groupe = new THREE.Group(); private l: { n: string; m: THREE.InstancedMesh; phare: boolean; monde: THREE.Matrix4 }[] = [];
  constructor(m: Modele, h: Record<string, THREE.Material>, public nb: number, miroir = false) {
    for (const p of pieces(m)) {
      const x = new THREE.InstancedMesh(p.geo, h[p.mat] ?? h.N, nb), phare = 'LD'.includes(p.mat); x.frustumCulled = false; x.instanceMatrix.setUsage(THREE.DynamicDrawUsage); if (phare || p.mat === 'A') for (let i = 0; i < nb; i++) x.setColorAt(i, new THREE.Color(1, 1, 1));
      if (p.mat === 'V') x.renderOrder = 6; this.groupe.add(x); this.l.push({ n: p.noeud, m: x, phare: phare || p.mat === 'A', monde: p.monde });
    }
    if (miroir) this.groupe.scale.y = -1;
  }
  /** base : place de la moto ; braque : angle du guidon ; tx, ty : regard du pilote ; feu : force des phares. */
  met(i: number, base: THREE.Matrix4, braque: number, tx: number, ty: number, feu: number) {
    for (const p of this.l) {
      a.copy(base);
      if (p.n === 'guidon') { a.multiply(b.makeTranslation(AXE_G.x, AXE_G.y, AXE_G.z)).multiply(b.makeRotationFromQuaternion(q.setFromAxisAngle(PENTE, braque))).multiply(b.makeTranslation(-AXE_G.x, -AXE_G.y, -AXE_G.z)); }
      else if (p.n === 'tete') { a.multiply(b.makeTranslation(COU.x, COU.y, COU.z)).multiply(b.makeRotationFromEuler(eu.set(-ty, tx, 0, 'YXZ'))).multiply(b.makeTranslation(-COU.x, -COU.y, -COU.z)); }
      p.m.setMatrixAt(i, a.multiply(p.monde)); if (p.phare) p.m.setColorAt(i, teinte.setRGB(feu, feu, feu));
    }
  }
  envoie(n = this.nb) { for (const p of this.l) { p.m.count = n; p.m.instanceMatrix.needsUpdate = true; if (p.m.instanceColor) p.m.instanceColor.needsUpdate = true; } }
}
const teinte = new THREE.Color();
