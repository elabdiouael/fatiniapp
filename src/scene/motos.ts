import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { motoNue } from './arrivee';
import type { Modele } from './modeles';

/** Deux motos de plus, dessinées ici pièce par pièce (dessins de la maison, sans marque) : une custom longue et basse, une café racer à rayons. L'avant regarde vers +z. */
type V3 = [number, number, number]; type Pose = (k: string, g: THREE.BufferGeometry, p?: V3, r?: V3) => void;
export type TypeMoto = 'sport' | 'custom' | 'racer';
const Q = Math.PI / 2;
function outils(pose: Pose) {
  const tube = (k: string, pts: V3[], r: number, c = 8) => pose(k, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'centripetal'), pts.length < 3 ? 2 : pts.length * 7, r, c));
  const paire = (k: string, pts: V3[], r: number) => { tube(k, pts, r); tube(k, pts.map(([x, y, z]) => [-x, y, z] as V3), r); };
  /** Une goutte : ellipse plus large et plus haute vers l'avant. */
  const goutte = (k: string, [lx, ly, lz]: V3, p: V3, fuite = 0.4, r: V3 = [0, 0, 0]) => { const g = new THREE.SphereGeometry(1, 36, 22), a = g.attributes.position; for (let i = 0; i < a.count; i++) { const z = a.getZ(i), f = 1 - fuite * (0.5 - z / 2) ** 1.4; a.setXYZ(i, a.getX(i) * lx * f, a.getY(i) * ly * (a.getY(i) < 0 ? 0.6 : 1) * (1 - fuite * 0.55 * (0.5 - z / 2)), z * lz); } g.computeVertexNormals(); pose(k, g, p, r); };
  const axe = (k: string, r: number, l: number, p: V3, n = 32) => pose(k, new THREE.CylinderGeometry(r, r, l, n), p, [0, 0, Q]);
  const roue = (z: number, r: number, w: number, rayons: number, fin: number) => {
    pose('N', new THREE.TorusGeometry(r - w / 2, w / 2, 16, 56), [0, r, z], [0, Q, 0]); for (const s of [-1, 1]) pose('C', new THREE.TorusGeometry(r - w * 0.98, 0.013, 8, 56), [s * w * 0.27, r, z], [0, Q, 0]); axe('C', 0.045, w * 1.5, [0, r, z]); for (const s of [-1, 1]) axe('C', r * 0.44, 0.006, [s * w * 0.62, r, z], 40);
    const h = r - w; for (let i = 0; i < rayons; i++) { const g = new THREE.CylinderGeometry(fin, fin, h, 6); g.translate(0, h / 2, 0); g.rotateZ((i % 2 ? 1 : -1) * 0.09); g.rotateX((i / rayons) * Math.PI * 2); g.translate(0, r, z); pose('C', g); }
  };
  const garde = (z: number, r: number, w: number, de: number, arc: number) => { const g = new THREE.TorusGeometry(r, w, 14, 34, arc); g.rotateZ(de); pose('P', g, [0, 0.33, z], [0, Q, 0]); };
  const phare = (y: number, z: number, r: number) => { const g = new THREE.SphereGeometry(r, 30, 18, 0, Math.PI * 2, 0, Q); g.rotateX(-Q); g.scale(1, 1, 1.15); pose('K', g, [0, y, z]); pose('C', new THREE.TorusGeometry(r * 0.96, r * 0.1, 10, 40), [0, y, z]); pose('F', new THREE.CircleGeometry(r * 0.9, 32), [0, y, z + 0.006]); };
  return { tube, paire, goutte, axe, roue, garde, phare };
}
function custom(pose: Pose) {
  const { tube, paire, goutte, axe, roue, garde, phare } = outils(pose);
  roue(1.02, 0.34, 0.11, 22, 0.0042); roue(-0.72, 0.33, 0.2, 22, 0.0046); garde(-0.72, 0.31, 0.128, -0.3, 2.25); garde(1.02, 0.325, 0.076, 0.85, 1.45);
  paire('C', [[0.105, 0.34, 1.02], [0.105, 0.72, 0.79], [0.1, 1.08, 0.58]], 0.021); paire('C', [[0.105, 0.33, 1.03], [0.105, 0.62, 0.855]], 0.03); phare(0.93, 0.79, 0.105);
  tube('C', [[-0.45, 1.04, 0.26], [-0.36, 1.18, 0.38], [-0.12, 1.12, 0.55], [0.12, 1.12, 0.55], [0.36, 1.18, 0.38], [0.45, 1.04, 0.26]], 0.014); paire('K', [[0.405, 1.11, 0.32], [0.46, 1.02, 0.245]], 0.022); for (const s of [-1, 1]) { tube('C', [[s * 0.35, 1.18, 0.4], [s * 0.38, 1.33, 0.4]], 0.006); goutte('C', [0.062, 0.04, 0.014], [s * 0.4, 1.35, 0.4], 0); }
  goutte('P', [0.165, 0.15, 0.32], [0, 0.88, 0.2], 0.5, [0.16, 0, 0]); goutte('O', [0.022, 0.153, 0.324], [0, 0.881, 0.2], 0.2, [0.16, 0, 0]); axe('O', 0.03, 0.012, [0, 1.03, 0.24]);
  tube('K', [[0, 1.0, 0.56], [0, 0.72, 0], [0, 0.5, -0.34], [0, 0.36, -0.7]], 0.027); paire('K', [[0.07, 0.92, 0.54], [0.13, 0.34, 0.48], [0.14, 0.2, 0.05], [0.12, 0.33, -0.7]], 0.018);
  axe('C', 0.15, 0.27, [0, 0.37, 0.02]); goutte('K', [0.15, 0.15, 0.26], [0, 0.36, -0.06], 0.1); for (const [a, z] of [[0.38, 0.16], [-0.38, -0.02]]) for (let i = 0; i < 9; i++) { const g = new THREE.CylinderGeometry(0.098 - (i > 6 ? 0.012 : 0), 0.098, 0.014, 28); g.translate(0, 0.13 + i * 0.03, 0); pose(i > 6 ? 'C' : i % 2 ? 'C' : 'K', g, [0, 0.4, z], [a, 0, 0]); }
  axe('O', 0.078, 0.06, [0.17, 0.62, 0.07]); axe('C', 0.05, 0.075, [0.17, 0.62, 0.07]); tube('C', [[0.1, 0.62, 0.32], [0.19, 0.46, 0.42], [0.22, 0.29, 0.3], [0.22, 0.25, -0.2], [0.23, 0.3, -1.02]], 0.034, 12); tube('C', [[0.1, 0.64, -0.14], [0.2, 0.5, -0.02], [0.25, 0.37, -0.12], [0.25, 0.35, -0.5], [0.25, 0.4, -1.08]], 0.034, 12);
  goutte('K', [0.17, 0.07, 0.27], [0, 0.72, -0.26], -0.25, [-0.12, 0, 0]); goutte('K', [0.12, 0.05, 0.16], [0, 0.79, -0.56], 0.1, [0.1, 0, 0]); goutte('R', [0.05, 0.03, 0.02], [0, 0.6, -1.1], 0);
}
function racer(pose: Pose) {
  const { tube, paire, goutte, axe, roue, garde, phare } = outils(pose);
  roue(0.74, 0.335, 0.105, 36, 0.0028); roue(-0.7, 0.335, 0.13, 36, 0.0028); garde(0.74, 0.325, 0.066, 1.0, 1.1); garde(-0.7, 0.325, 0.078, 0.35, 1.3);
  paire('C', [[0.095, 0.335, 0.74], [0.095, 1.0, 0.5]], 0.019); paire('K', [[0.095, 0.33, 0.745], [0.095, 0.62, 0.64]], 0.029); phare(0.9, 0.68, 0.1); goutte('P', [0.13, 0.12, 0.1], [0, 1.02, 0.6], 0.2, [-0.5, 0, 0]);
  for (const s of [-1, 1]) { tube('C', [[s * 0.09, 0.95, 0.5], [s * 0.24, 0.94, 0.46], [s * 0.37, 0.91, 0.36]], 0.013); tube('K', [[s * 0.28, 0.935, 0.44], [s * 0.39, 0.905, 0.345]], 0.021); goutte('C', [0.045, 0.045, 0.012], [s * 0.42, 0.95, 0.35], 0); }
  goutte('P', [0.15, 0.145, 0.35], [0, 0.88, 0.17], 0.42, [0.05, 0, 0]); goutte('O', [0.034, 0.148, 0.354], [0, 0.881, 0.17], 0.1, [0.05, 0, 0]); axe('C', 0.034, 0.012, [0, 1.03, 0.26]);
  goutte('K', [0.125, 0.05, 0.27], [0, 0.83, -0.3], -0.1); goutte('P', [0.118, 0.1, 0.16], [0, 0.86, -0.58], -0.35); goutte('O', [0.03, 0.103, 0.162], [0, 0.861, -0.58], -0.2); goutte('R', [0.035, 0.03, 0.02], [0, 0.85, -0.745], 0);
  paire('K', [[0.05, 0.94, 0.47], [0.13, 0.52, 0.38], [0.14, 0.25, 0.2], [0.14, 0.25, -0.22], [0.11, 0.335, -0.7]], 0.017); paire('K', [[0.05, 0.9, 0.44], [0.1, 0.78, -0.05], [0.1, 0.77, -0.6]], 0.016); paire('O', [[0.14, 0.75, -0.46], [0.14, 0.38, -0.66]], 0.024);
  goutte('C', [0.17, 0.15, 0.27], [0, 0.37, 0.02], 0.15); for (let i = 0; i < 9; i++) pose(i % 2 ? 'K' : 'C', new THREE.BoxGeometry(0.3 - (i > 7 ? 0.05 : 0), 0.015, 0.21), [0, 0.47 + i * 0.03, 0.17 + i * 0.006], [0.16, 0, 0]); for (const s of [-1, 1]) axe('O', 0.07, 0.03, [s * 0.165, 0.38, 0.1]);
  paire('C', [[0.08, 0.58, 0.29], [0.1, 0.47, 0.41], [0.15, 0.28, 0.33], [0.19, 0.24, -0.1], [0.2, 0.28, -0.4]], 0.024); paire('C', [[0.2, 0.27, -0.3], [0.205, 0.285, -0.45], [0.21, 0.32, -0.84]], 0.042);
}
const faites = new Map<string, Map<string, THREE.BufferGeometry>>();
function pieces(q: 'custom' | 'racer') {
  let r = faites.get(q); if (r) return r; const l = new Map<string, THREE.BufferGeometry[]>(), m = new THREE.Matrix4(), e = new THREE.Euler(), v = new THREE.Vector3(), un = new THREE.Vector3(1, 1, 1), t = new THREE.Quaternion();
  (q === 'custom' ? custom : racer)((k, g, p = [0, 0, 0], o = [0, 0, 0]) => { g.deleteAttribute('uv'); g.applyMatrix4(m.compose(v.set(...p), t.setFromEuler(e.set(...o)), un)); (l.get(k) ?? l.set(k, []).get(k)!).push(g); });
  r = new Map([...l].map(([k, x]) => [k, mergeGeometries(x)!])); faites.set(q, r); return r;
}
const P = (o: THREE.MeshPhysicalMaterialParameters) => new THREE.MeshPhysicalMaterial(o);
/** Une moto du type voulu. `feu` : la matière du phare, que la scène allume. */
export function moto(q: TypeMoto, m: Modele, feu: THREE.Material): THREE.Object3D {
  if (q === 'sport') return motoNue(m, feu);
  const h: Record<string, THREE.Material> = { P: P(q === 'custom' ? { color: '#10299a', metalness: 0.65, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.7 } : { color: '#efe3c8', metalness: 0.1, roughness: 0.35, clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: 1.2 }), O: P({ color: '#f0b650', metalness: 1, roughness: 0.2, envMapIntensity: 1.4 }), C: P({ color: '#e6e4e0', metalness: 1, roughness: 0.13, envMapIntensity: 1.3 }), K: P({ color: '#0b0c12', metalness: 0.4, roughness: 0.4 }), N: P({ color: '#0a0a0c', metalness: 0, roughness: 0.8 }), F: feu, R: new THREE.MeshBasicMaterial({ color: '#5a0008' }) };
  const g = new THREE.Group(); for (const [k, x] of pieces(q)) { const o = new THREE.Mesh(x, h[k]); o.frustumCulled = false; g.add(o); } return g;
}
