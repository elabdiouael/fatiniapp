// Rend une scène du site sans navigateur : node gl.mjs scene largeur hauteur sortie.png '[{"age":6,"x":0,"y":0,"hov":0}]' [clé=valeur réglages json]
import { complete } from './shim.mjs'; import { rolldown } from 'rolldown'; import createGL from 'gl'; import sharp from 'sharp'; import fs from 'node:fs'; import path from 'node:path';
const [,, nom, L, H, sortie, vues = '[{"age":7}]', regle = '{}', tact = ''] = process.argv; const l = +L, h = +H;
globalThis.self = globalThis; const b = await rolldown({ input: '/root/lab/t/entree.ts', platform: 'node', transform: { define: { 'import.meta.env.BASE_URL': '"/"' } }, resolve: { modules: ['/root/lab/site/node_modules'] }, logLevel: 'silent' }); const f = `/tmp/ent-${process.pid}.mjs`; await b.write({ file: f, format: 'esm', codeSplitting: false }); const S = await import(f); const { THREE } = S;
const gl = createGL(l, h, { preserveDrawingBuffer: true, antialias: false, createWebGL2Context: true }); const toile = { width: l, height: h, style: {}, addEventListener() {}, removeEventListener() {}, getContext: () => gl };
complete(gl); const r = new THREE.WebGLRenderer({ canvas: toile, context: gl, antialias: false }); r.setSize(l, h, false); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.1; r.autoClear = false; r.setClearColor('#040a2b');
r.debug.onShaderError = (g, p, v, fr) => { const q = g.getShaderInfoLog(fr) || g.getShaderInfoLog(v); console.log('SHADER', q, (g.getShaderSource(g.getShaderInfoLog(fr) ? fr : v) || '').split('\n').slice(0, 0).join('\n')); const src = g.getShaderSource(g.getShaderInfoLog(fr) ? fr : v).split('\n'); const n = +(/0:(\d+)/.exec(q)?.[1] ?? 1); console.log(src.slice(Math.max(0, n - 2), n + 1).join('\n').slice(0, 1500)); };
const pub = '/root/lab/site/public', attente = [];
S.source.lit = (n) => { const t = new THREE.DataTexture(null, 1, 1); t.image = null; t.magFilter = THREE.LinearFilter; t.flipY = true; attente.push(sharp(`${pub}/i/${n}.webp`).ensureAlpha().raw().toBuffer({ resolveWithObject: true }).then(({ data, info }) => { t.image = { data: new Uint8Array(data), width: info.width, height: info.height }; t.needsUpdate = true; })); return t; };
S.lecteur.register(() => ({ name: 'vide', loadTexture: () => { const t = new THREE.DataTexture(new Uint8Array([40, 40, 48, 255]), 1, 1); t.needsUpdate = true; return Promise.resolve(t); } }));
S.depot.lit = (n) => { const p = new Promise((ok, non) => { const x = fs.readFileSync(`${pub}/m/${n}.glb`); S.lecteur.parse(x.buffer.slice(x.byteOffset, x.byteOffset + x.length), '', (g) => ok(g.scene), non); }); attente.push(p); return p; };
const vue = S[nom]({ r, tactile: !!tact, gerbe() {} }); vue.regle?.(JSON.parse(regle)); await Promise.all(attente); await new Promise((o) => setTimeout(o, 30)); vue.monte?.();
const V = JSON.parse(vues), px = new Uint8Array(l * h * 4); let k = 0;
for (const c of V) {
  const e = { t: 20, dt: 1 / 30, age: 0, vu: 0, hov: 0, x: 0, y: 0, vx: 0, vy: 0, l, h, ratio: 1 }, n = Math.round((c.age ?? 7) * 30); globalThis.scrollY = 0; if (c.clic) vue.clic?.({ ...e, ...c });
  for (let i = 0; i < n; i++) { e.age += e.dt; e.t += e.dt; e.vu = Math.min(1, e.age / 1.7); const p = Math.min(1, i / (n * 0.7)); e.hov = (c.hov ?? 0) * p; e.x = (c.x ?? 0) * p; e.y = (c.y ?? 0) * p; vue.maj(e); }
  if (vue.cam.isPerspectiveCamera && Math.abs(vue.cam.aspect - l / h) > 0.001) { vue.cam.aspect = l / h; vue.cam.updateProjectionMatrix(); }
  r.setViewport(0, 0, l, h); r.clear(); const t0 = performance.now(); r.render(vue.scene, vue.cam); gl.readPixels(0, 0, l, h, gl.RGBA, gl.UNSIGNED_BYTE, px); const er = gl.getError(); if (er) console.log('GL', er);
  const o = Buffer.alloc(l * h * 3); for (let y = 0; y < h; y++) for (let x = 0; x < l; x++) for (let q = 0; q < 3; q++) o[(y * l + x) * 3 + q] = px[((h - 1 - y) * l + x) * 4 + q];
  await sharp(o, { raw: { width: l, height: h, channels: 3 } }).png().toFile(sortie.replace('.png', V.length > 1 ? `-${k++}.png` : '.png')); console.log('rendu', nom, 'tri', r.info.render.triangles, 'appels', r.info.render.calls, ((performance.now() - t0) | 0) + 'ms');
}
fs.unlinkSync(f); process.exit(0);
