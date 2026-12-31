/**
 * Le fond de la page : un zellige gravé au trait d'or dans la nuit. On ne le voit presque pas, jusqu'à ce que la lumière du curseur passe dessus.
 * Sans curseur (téléphone), une lampe se promène seule et vient sous le doigt. Un toucher fait partir une onde.
 */
const V = 'attribute vec2 p; void main(){ gl_Position=vec4(p,0.,1.); }';
const F = `precision highp float; uniform vec2 uR,uM; uniform float uY,uT,uF,uD,uH; uniform vec4 uO;
mat2 q(float a){ float c=cos(a),s=sin(a); return mat2(c,-s,s,c); }
vec3 carre(vec2 p,float r){ vec2 a=abs(p); float d=max(a.x,a.y)-r; vec2 n=a.x>a.y?vec2(sign(p.x),0.):vec2(0.,sign(p.y)); return vec3(d,n); }
void trait(inout float l,inout vec2 n,vec3 c,mat2 m,float e){ float k=1.-smoothstep(.0,e,abs(c.x)); if(k>l){ l=k; n=c.yz*m; } }
void main(){ vec2 f=gl_FragCoord.xy/uD; vec2 x=vec2(f.x,uR.y-f.y); float C=uR.x<700.?124.:168.; vec2 w=(x+vec2(-uR.x*.5,uY*.86))/C;
  float l=0.; vec2 n=vec2(1.,0.); mat2 I=mat2(1.,0.,0.,1.),D=q(.785398); float e=1.35/C;
  for(int i=0;i<2;i++){ vec2 g=i==0?fract(w)-.5:fract(w+.5)-.5; trait(l,n,carre(g,.292),I,e); trait(l,n,carre(D*g,.292),D,e); trait(l,n,carre(D*g,.145),D,e*.8); trait(l,n,carre(g,.145),I,e*.8); }
  vec2 v=(x-uM); float d=length(v), r=uR.x<700.?210.:330., lum=exp(-d*d/(r*r))*uF; vec2 u=v/max(d,1.); float gl=pow(abs(dot(n,u)),2.5);
  float od=length(x-uO.xy)-uO.z; float on=exp(-od*od/2600.)*uO.w;
  float py=clamp((uY+x.y)/uH,0.,1.); vec3 c=mix(vec3(.012,.020,.072),vec3(.016,.030,.105),.5+.5*sin(py*11.)); c+=vec3(.020,.040,.150)*exp(-d*d/(r*r*3.4))*uF*.55;
  vec3 or=mix(vec3(.93,.70,.36),mix(vec3(1.,.52,.58),vec3(.42,.90,.82),step(0.,n.x*u.y-n.y*u.x)),.22*smoothstep(.2,1.,d/r));
  c+=or*l*(.022+lum*(.05+.30*gl)+on*.42); c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.008; gl_FragColor=vec4(c,1.); }`;
export function fond(toile: HTMLCanvasElement) {
  const g = toile.getContext('webgl', { antialias: false, alpha: false, powerPreference: 'low-power' }); if (!g) return () => {};
  const pr = g.createProgram()!; for (const [t, s] of [[g.VERTEX_SHADER, V], [g.FRAGMENT_SHADER, F]] as const) { const x = g.createShader(t)!; g.shaderSource(x, s); g.compileShader(x); if (!g.getShaderParameter(x, g.COMPILE_STATUS)) console.error('fond', g.getShaderInfoLog(x)); g.attachShader(pr, x); } g.linkProgram(pr); g.useProgram(pr);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.bindAttribLocation(pr, 0, 'p'); g.vertexAttribPointer(g.getAttribLocation(pr, 'p'), 2, g.FLOAT, false, 0, 0);
  const u = (n: string) => g.getUniformLocation(pr, n), U = { R: u('uR'), M: u('uM'), Y: u('uY'), F: u('uF'), D: u('uD'), O: u('uO'), H: u('uH') }, d = Math.min(devicePixelRatio || 1, 1.5); let L = 0, H = 0, b = 0, avant = 0, t = 0, mx = innerWidth * 0.5, my = innerHeight * 0.4, cx = mx, cy = my, dernier = -9, onde = 9, ox = 0, oy = 0;
  const taille = () => { L = document.documentElement.clientWidth; H = Math.max(innerHeight, H && L === toile.clientWidth ? H : 0); toile.width = Math.round(L * d); toile.height = Math.round(H * d); toile.style.height = `${H}px`; g.viewport(0, 0, toile.width, toile.height); }, bouge = (e: PointerEvent) => { cx = e.clientX; cy = e.clientY; dernier = t; }, touche = (e: PointerEvent) => { bouge(e); ox = e.clientX; oy = e.clientY; onde = 0; };
  const image = (ms: number) => {
    b = requestAnimationFrame(image); const dt = Math.min(0.05, (ms - avant) / 1000); if (ms - avant < 14) return; avant = ms; if (document.documentElement.hasAttribute('data-pause') || document.hidden) return; const hero = document.getElementById('haut'); if (hero && hero.getBoundingClientRect().bottom > innerHeight) return; // le hero couvre tout
    t += dt; onde += dt; const seul = t - dernier > 5, vx = seul ? L * (0.5 + 0.36 * Math.sin(t * 0.21)) : cx, vy = seul ? H * (0.5 + 0.3 * Math.sin(t * 0.33 + 1)) : cy, k = 1 - Math.exp(-dt * (seul ? 0.8 : 6)); mx += (vx - mx) * k; my += (vy - my) * k;
    g.uniform2f(U.R, L, H); g.uniform2f(U.M, mx, my); g.uniform1f(U.Y, scrollY); g.uniform1f(U.F, 1); g.uniform1f(U.D, d); g.uniform1f(U.H, document.documentElement.scrollHeight); g.uniform4f(U.O, ox, oy, onde * 620, Math.max(0, 1 - onde / 1.6)); g.drawArrays(g.TRIANGLES, 0, 3);
  };
  taille(); addEventListener('resize', taille); addEventListener('pointermove', bouge, { passive: true }); addEventListener('pointerdown', touche, { passive: true }); b = requestAnimationFrame(image);
  return () => { cancelAnimationFrame(b); removeEventListener('resize', taille); removeEventListener('pointermove', bouge); removeEventListener('pointerdown', touche); };
}
