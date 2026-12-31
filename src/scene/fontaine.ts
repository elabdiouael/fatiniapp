import * as THREE from 'three';
import { col, hasard } from './outils';

/** Fontaine d'étincelles froides : chaque grain retombe selon la pesanteur, sans calcul côté processeur. */
export class Fontaine {
  points: THREE.Points<THREE.BufferGeometry, THREE.ShaderMaterial>; force = 1; vent = 0; ouvert = 0.16;
  constructor(n: number, c: string, taille = 0.012, vie = 1.9) {
    const r = hasard(n), a = new Float32Array(n * 4); for (let i = 0; i < n * 4; i++) a[i] = r();
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3)); g.setAttribute('a', new THREE.BufferAttribute(a, 4));
    this.points = new THREE.Points(g, new THREE.ShaderMaterial({ uniforms: { uT: { value: 0 }, uF: { value: 1 }, uV: { value: 0 }, uO: { value: 0.16 }, uC: { value: col(c) }, uP: { value: 1 }, uS: { value: taille }, uW: { value: vie } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `attribute vec4 a; uniform float uT,uF,uV,uO,uP,uS,uW; varying float vB,vA; void main(){ float t=fract(uT/uW*(.8+.4*a.z)+a.x),s=t*uW; float an=a.y*6.2832,r=uO*sqrt(a.w); vec3 v=vec3(cos(an)*r,1.,sin(an)*r)*(4.2+2.5*a.z)*sqrt(max(uF,0.)); vec3 p=v*s; p.y-=2.7*s*s; p.x+=uV*s*s; if(p.y<0.){ p.y=-p.y*.18*(1.-t); } vB=(1.-t)*smoothstep(0.,.04,t)*step(.03,uF)*(.6+.4*sin(uT*40.+a.x*90.)); vA=t;
        vec4 q=modelViewMatrix*vec4(p,1.); gl_Position=projectionMatrix*q; gl_PointSize=uS*uP*(.7+a.w*.9)/-q.z; }`,
      fragmentShader: 'varying float vB,vA; uniform vec3 uC; void main(){ float d=length(gl_PointCoord*2.-1.); vec3 c=mix(vec3(1.,.9,.62),mix(vec3(1.,.72,.3),uC,.75),smoothstep(.02,.4,vA)); gl_FragColor=vec4(c*vB*pow(max(1.-d,0.),1.3)*1.35,1.); }' }));
    this.points.frustumCulled = false;
  }
  maj(t: number, ratio: number, h: number) { const u = this.points.material.uniforms; u.uT.value = t; u.uF.value = this.force; u.uV.value = this.vent; u.uO.value = this.ouvert; u.uP.value = ratio * h * 1.9; }
}
