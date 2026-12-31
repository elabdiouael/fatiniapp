import * as THREE from 'three';

/** Le tirage : la scène est calculée en lumière réelle, puis passe par une optique (halo doux, vignettage, grain) et une courbe de film. */
const V = 'varying vec2 vU; void main(){ vU=uv; gl_Position=vec4(position.xy,0.,1.); }';
const passe = (f: string, u: Record<string, THREE.IUniform>) => new THREE.ShaderMaterial({ uniforms: u, vertexShader: V, fragmentShader: `varying vec2 vU; ${f}`, depthTest: false, depthWrite: false });
const NB = 5;
export class Tirage {
  brut: THREE.WebGLRenderTarget; private etages: THREE.WebGLRenderTarget[] = []; private remonte: THREE.WebGLRenderTarget[] = []; private s = new THREE.Scene(); private cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); private quad: THREE.Mesh;
  private bas = passe('uniform sampler2D uA; uniform vec2 uP; uniform float uK; void main(){ vec3 s=vec3(0.); float t=0.; for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++){ vec3 c=min(texture2D(uA,vU+vec2(i,j)*uP*1.15).rgb,vec3(24.)); float l=max(c.r,max(c.g,c.b)); float w=(2.-abs(float(i)))*(2.-abs(float(j)))/(1.+l*uK); s+=c*w; t+=w; } s/=t; if(uK>0.){ float l=max(s.r,max(s.g,s.b)); s*=smoothstep(.95,3.2,l); } gl_FragColor=vec4(s,1.); }', { uA: { value: null }, uP: { value: new THREE.Vector2() }, uK: { value: 0 } });
  private haut = passe('uniform sampler2D uA,uB; uniform vec2 uP; uniform float uF; void main(){ vec3 s=vec3(0.); for(int i=-1;i<=1;i++) for(int j=-1;j<=1;j++) s+=texture2D(uB,vU+vec2(i,j)*uP).rgb*(2.-abs(float(i)))*(2.-abs(float(j)))/16.; gl_FragColor=vec4(texture2D(uA,vU).rgb+s*uF,1.); }', { uA: { value: null }, uB: { value: null }, uP: { value: new THREE.Vector2() }, uF: { value: 0.85 } });
  fin = passe(/* glsl */ `uniform sampler2D uA,uB; uniform float uT,uV,uE; uniform vec2 uR;
    vec3 film(vec3 x){ x*=uE; mat3 a=mat3(.59719,.07600,.02840,.35458,.90834,.13383,.04823,.01566,.83777), b=mat3(1.60475,-.10208,-.00327,-.53108,1.10813,-.07276,-.07367,-.00605,1.07602); x=a*x; x=(x*(x+.0245786)-.000090537)/(x*(.983729*x+.4329510)+.238081); return clamp(b*x,0.,1.); }
    float bruit(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
    void main(){ vec3 c=texture2D(uA,vU).rgb+texture2D(uB,vU).rgb*.13; vec2 q=(vU-.5)*vec2(min(uR.x/uR.y,1.6),1.); c*=1.-.55*smoothstep(.25,1.05,length(q)); c=film(c)*uV; c=mix(c*12.92,1.055*pow(max(c,vec3(.0001)),vec3(1./2.4))-.055,step(.0031308,c)); c+=(bruit(gl_FragCoord.xy+fract(uT)*61.)-.5)*.018; gl_FragColor=vec4(c,1.); }`, { uA: { value: null }, uB: { value: null }, uT: { value: 0 }, uV: { value: 1 }, uE: { value: 1.25 }, uR: { value: new THREE.Vector2(1, 1) } });
  constructor(private r: THREE.WebGLRenderer, lisse: number) {
    const o = { type: THREE.HalfFloatType, depthBuffer: false, generateMipmaps: false }; this.brut = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: lisse });
    for (let i = 0; i < NB; i++) { this.etages.push(new THREE.WebGLRenderTarget(4, 4, o)); if (i < NB - 1) this.remonte.push(new THREE.WebGLRenderTarget(4, 4, o)); }
    this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.fin); this.quad.frustumCulled = false; this.s.add(this.quad);
  }
  taille(l: number, h: number) { this.brut.setSize(l, h); let a = l, b = h; for (let i = 0; i < NB; i++) { a = Math.max(2, a >> 1); b = Math.max(2, b >> 1); this.etages[i].setSize(a, b); this.remonte[i]?.setSize(a, b); } this.fin.uniforms.uR.value.set(l, h); }
  private va(m: THREE.ShaderMaterial, vers: THREE.WebGLRenderTarget | null) { this.quad.material = m; this.r.setRenderTarget(vers); this.r.render(this.s, this.cam); }
  sort(t: number, v: number) {
    let a = this.brut; const b = this.bas.uniforms, h = this.haut.uniforms;
    for (let i = 0; i < NB; i++) { b.uA.value = a.texture; b.uP.value.set(1 / a.width, 1 / a.height); b.uK.value = i ? 0 : 1; this.va(this.bas, this.etages[i]); a = this.etages[i]; }
    for (let i = NB - 2; i >= 0; i--) { h.uA.value = this.etages[i].texture; h.uB.value = a.texture; h.uP.value.set(1 / a.width, 1 / a.height); this.va(this.haut, this.remonte[i]); a = this.remonte[i]; }
    const f = this.fin.uniforms; f.uA.value = this.brut.texture; f.uB.value = a.texture; f.uT.value = t; f.uV.value = v; this.va(this.fin, null);
  }
  ferme() { for (const x of [this.brut, ...this.etages, ...this.remonte]) x.dispose(); }
}
