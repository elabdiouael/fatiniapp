export * as THREE from 'three';
export { source, studio, commun, camPlate } from '../site/src/scene/outils';
export { depot, lecteur } from '../site/src/scene/modeles';
export { hero } from '../site/src/scene/hero';
import * as T from 'three'; import { matiere, quad, camPlate as cp } from '../site/src/scene/outils';
export const flamme = () => { const s = new T.Scene(), m = matiere('uniform float uG; void main(){ vec2 p=vec2((vU.x-.5)*.95,vU.y*1.3-.05); float k=jet(p,.92,uT*1.1,uG); gl_FragColor=vec4(rampe(k*1.25,vec3(1.,.42,.1)),1.); }', { uG: { value: 2 } }, { transparent: false }); const x = new T.Mesh(quad, m); x.frustumCulled = false; s.add(x); return { scene: s, cam: cp, maj(e: any) { m.uniforms.uT.value = e.age; } }; };
import { bijou } from '../site/src/scene/autos'; export { plateau } from '../site/src/scene/autos'; export { cortege } from '../site/src/scene/cortege';
export const b_moto = bijou('moto'), b_auto = bijou('auto'), b_flamme = bijou('flamme'), b_poteau = bijou('poteau'), b_camera = bijou('camera');
