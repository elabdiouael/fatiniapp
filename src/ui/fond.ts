/**
 * Le fond de la page : un zellige gravé dans la nuit, et vivant. Chaque étoile est faite de pièces qui tournent : quand le curseur passe, elles pivotent, s'ouvrent, prennent la feuille d'or,
 * puis se referment derrière lui en changeant de teinte. Plus le geste est vif, plus le sillage est fort. Un clic fait partir une onde qui retourne tout sur son passage.
 * Sans curseur (téléphone), une main invisible se promène, et le doigt prend sa place.
 */
const V = 'attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }', NB = 14;
const F = `precision highp float; uniform vec2 uR; uniform float uY,uD,uH,uT; uniform vec4 uO,uM; uniform vec4 uS[${NB}];
mat2 q(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
float carre(vec2 p,float r){ vec2 a=abs(p); return max(a.x,a.y)-r; }
float fil(float d,float e){ return 1.-smoothstep(0.,e,abs(d)); }
/* force du sillage à un endroit de la page : x = force, y = âge moyen */
vec2 force(vec2 c){ float f=0.,g=0.; for(int i=0;i<${NB};i++){ vec4 s=uS[i]; vec2 d=c-s.xy; float r=95.+s.z*150.; float k=s.w*exp(-dot(d,d)/(r*r)); f+=k; g+=k*s.z; } return vec2(1.-exp(-f*1.5),g/max(f,.001)); }
void main(){ vec2 f=gl_FragCoord.xy/uD; vec2 x=vec2(f.x,uR.y-f.y+uY*.86); float C=uR.x<700.?124.:158.; vec2 o=vec2(uR.x*.5,0.), w=(x-o)/C; float e=1.7/C; float l=0., or=0., cre=0.; vec2 T=vec2(0.);
  for(int i=0;i<2;i++){ vec2 dc=i==0?vec2(0.):vec2(.5); vec2 id=floor(w+dc), g=w+dc-id-.5, c=(id+.5-dc)*C+o; vec2 F0=force(c); float d=length(c-uO.xy)-uO.z; float on=exp(-d*d/9000.)*uO.w; float k=clamp(F0.x+on,0.,1.15); T=max(T,vec2(k,F0.y*step(.02,k)));
    float a=k*1.5708, s=.292*(1.-.10*k); float A=carre(q(a)*g,s), B=carre(q(.785398-a*.5)*g,s), D1=carre(q(.785398+a)*g,.145+.075*k), D2=carre(q(-a*1.5)*g,.145-.03*k), E0=carre(q(a*2.)*g,.055*k);
    float L=max(max(fil(A,e),fil(B,e)),max(fil(D1,e*.85),fil(D2,e*.85))*.8); l=max(l,L*(1.+k*13.)); float et=min(A,B), in1=max(D1,D2); float gr=fract(sin(dot(id+float(i)*7.,vec2(41.3,289.1)))*43758.5);
    or+=smoothstep(e,0.,in1)*k*k*(.75+.45*sin(uT*3.+gr*30.))*.55+smoothstep(e,0.,E0)*k*1.2; cre+=smoothstep(e,-e,et)*k*.30; }
  vec2 v=vec2(f.x,uR.y-f.y)-uM.xy; float d=length(v), r=uR.x<700.?230.:380., lum=exp(-d*d/(r*r));
  float py=clamp((uY+uR.y-f.y)/uH,0.,1.); vec3 c=mix(vec3(.012,.020,.072),vec3(.016,.030,.105),.5+.5*sin(py*11.)); c+=vec3(.020,.040,.150)*exp(-d*d/(r*r*3.4))*.6; c+=vec3(.012,.030,.150)*cre;
  vec3 h=mix(vec3(1.,.74,.38),vec3(1.,.50,.58),smoothstep(.15,.5,T.y)); h=mix(h,vec3(.38,.86,.80),smoothstep(.5,.95,T.y)); vec3 fi=mix(vec3(.93,.70,.36),h,.75*smoothstep(.12,.45,T.y));
  float ph=uR.x<700.?.5:1.; c+=fi*min(l,3.+11.*ph)*(.024+.055*lum)+h*or*(.30+.35*lum)*ph; c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.008; gl_FragColor=vec4(c,1.); }`;
export function fond(toile: HTMLCanvasElement) {
  const g = toile.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!g) return () => {};
  const pr = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, F]] as const) { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.error('fond', g.getShaderInfoLog(x)); g.attachShader(pr, x); } g.bindAttribLocation(pr, 0, 'p'); g.linkProgram(pr); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
  const u = (n: string) => g.getUniformLocation(pr, n), U = { R: u('uR'), M: u('uM'), Y: u('uY'), D: u('uD'), O: u('uO'), H: u('uH'), T: u('uT'), S: u('uS') }, dMax = Math.min(devicePixelRatio || 1, 1.25), S = new Float32Array(NB * 4), age = new Float32Array(NB).fill(9), force = new Float32Array(NB); let d = dMax, lent = 0.016, L = 0, H = 0, b = 0, avant = 0, t = 0, mx = innerWidth * 0.5, my = innerHeight * 0.4, cx = mx, cy = my, px = mx, py = my, dernier = -9, onde = 9, ox = 0, oy = 0, n = 0;
  const taille = () => { L = document.documentElement.clientWidth; H = Math.max(innerHeight, H && L === toile.clientWidth ? H : 0); toile.width = Math.round(L * d); toile.height = Math.round(H * d); toile.style.height = `${H}px`; g.viewport(0, 0, toile.width, toile.height); }, bouge = (e: PointerEvent) => { cx = e.clientX; cy = e.clientY; dernier = t; }, touche = (e: PointerEvent) => { bouge(e); ox = e.clientX; oy = e.clientY + scrollY * 0.86; onde = 0; };
  const image = (ms: number) => {
    b = requestAnimationFrame(image); const dt = Math.min(0.05, (ms - avant) / 1000); if (ms - avant < 14) return; avant = ms; if (document.documentElement.hasAttribute('data-pause') || document.hidden) return; const hero = document.getElementById('haut'); if (hero && hero.getBoundingClientRect().bottom > innerHeight) return; // le hero couvre tout
    lent += (dt - lent) * 0.04; if (lent > 0.027 && t > 2 && d > 0.5) { d *= 0.8; lent = 0.016; taille(); } t += dt; onde += dt; const seul = t - dernier > 4, vx = seul ? L * (0.5 + 0.4 * Math.sin(t * 0.37)) : cx, vy = seul ? H * (0.5 + 0.34 * Math.sin(t * 0.53 + 1)) : cy, k = 1 - Math.exp(-dt * (seul ? 0.9 : 11)); mx += (vx - mx) * k; my += (vy - my) * k;
    // le sillage : un point tous les 46 pixels parcourus, d'autant plus fort que le geste est vif ; le premier reste sous la main
    const Y = scrollY * 0.86, vit = Math.hypot(mx - px, my + Y - py); if (vit > 46) { n = (n + 1) % NB; if (!n) n = 1; S[n * 4] = px; S[n * 4 + 1] = py; age[n] = 0; force[n] = Math.min(1.3, 0.55 + vit / 160); px = mx; py = my + Y; }
    S[0] = mx; S[1] = my + Y; S[2] = 0; S[3] = 0.8; for (let i = 1; i < NB; i++) { age[i] += dt; S[i * 4 + 2] = Math.min(1, age[i] / 1.7); S[i * 4 + 3] = force[i] * Math.max(0, 1 - age[i] / 1.7) ** 1.3 * Math.min(1, age[i] * 14); }
    g.uniform2f(U.R, L, H); g.uniform4f(U.M, mx, my, 0, 0); g.uniform1f(U.Y, scrollY); g.uniform1f(U.D, d); g.uniform1f(U.T, t); g.uniform1f(U.H, document.documentElement.scrollHeight); g.uniform4fv(U.S, S); g.uniform4f(U.O, ox, oy, onde * 640, 1.1 * Math.max(0, 1 - onde / 2)); g.drawArrays(g.TRIANGLES, 0, 3);
  };
  taille(); addEventListener('resize', taille); addEventListener('pointermove', bouge, { passive: true }); addEventListener('pointerdown', touche, { passive: true }); b = requestAnimationFrame(image);
  return () => { cancelAnimationFrame(b); removeEventListener('resize', taille); removeEventListener('pointermove', bouge); removeEventListener('pointerdown', touche); };
}
