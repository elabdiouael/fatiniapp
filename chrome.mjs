// Ouvre la page dans le vrai Chrome de la machine GitHub et garde des images. Pilotage direct (CDP), sans dépendance.
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { extname, join } from 'node:path';
const part = +(process.env.PART ?? 0), plan = JSON.parse(await readFile('plan.json', 'utf8')).filter((s, i) => (s.part ?? i) === part), T = { '.html': 'text/html', '.js': 'text/javascript', '.webp': 'image/webp', '.glb': 'model/gltf-binary', '.jpg': 'image/jpeg', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
createServer(async (q, r) => { const p = decodeURIComponent(q.url.split('?')[0]); try { const d = await readFile(join('dist', p === '/' ? 'index.html' : p)); r.writeHead(200, { 'content-type': T[extname(p)] ?? (p === '/' ? 'text/html' : 'application/octet-stream') }); r.end(d); } catch { r.writeHead(404); r.end(); } }).listen(8123);
await mkdir('captures', { recursive: true });
const ch = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--remote-debugging-port=9333', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--hide-scrollbars', '--mute-audio', '--blink-settings=primaryHoverType=2,availableHoverTypes=2,primaryPointerType=4,availablePointerTypes=4', '--user-data-dir=/tmp/profil', 'about:blank'], { stdio: 'ignore' });
const dort = (ms) => new Promise((r) => setTimeout(r, ms));
let v; for (let i = 0; i < 60 && !v; i++) { await dort(500); v = await fetch('http://127.0.0.1:9333/json/version').then((r) => r.json(), () => null); }
const journal = [`Chrome ${v?.Browser}`]; const log = (...a) => { const l = a.join(' '); journal.push(l); console.log(l); };
async function onglet() {
  const c = await fetch('http://127.0.0.1:9333/json/new?about:blank', { method: 'PUT' }).then((r) => r.json()), ws = new WebSocket(c.webSocketDebuggerUrl); await new Promise((r) => { ws.onopen = r; });
  let n = 0; const att = new Map(); const dit = (m, p = {}) => new Promise((ok, ko) => { const id = ++n; att.set(id, [ok, ko]); ws.send(JSON.stringify({ id, method: m, params: p })); });
  ws.onmessage = (e) => { const d = JSON.parse(e.data); if (d.id) { const [ok, ko] = att.get(d.id); att.delete(d.id); d.error ? ko(new Error(d.error.message)) : ok(d.result); return; }
    if (d.method === 'Runtime.exceptionThrown') log('ERREUR', d.params.exceptionDetails.exception?.description ?? d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(d.params.type)) log(d.params.type.toUpperCase(), d.params.args.map((a) => a.value ?? a.description).join(' ').slice(0, 700));
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error') log('JOURNAL', d.params.entry.text, d.params.entry.url ?? ''); };
  for (const x of ['Page', 'Runtime', 'Log']) await dit(`${x}.enable`); return { dit, ferme: () => ws.close() };
}
for (const s of plan) {
  const { dit, ferme } = await onglet(), js = (e) => dit('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }).then((r) => r.exceptionDetails ? `!! ${r.exceptionDetails.exception?.description}` : r.result.value);
  log(`== ${s.nom} ${s.l}x${s.h}`);
  await dit('Emulation.setDeviceMetricsOverride', { width: s.l, height: s.h, deviceScaleFactor: s.dpr ?? 1, mobile: !!s.mobile }); if (s.mobile) await dit('Emulation.setTouchEmulationEnabled', { enabled: true });
  if (s.avant) await dit('Page.addScriptToEvaluateOnNewDocument', { source: s.avant });
  await dit('Page.navigate', { url: `http://127.0.0.1:8123/${s.url ?? ''}` });
  for (const g of s.gestes) {
    try {
      if (g.attend) await dort(g.attend);
      if (g.jusqua) { const t0 = Date.now(); while ((await js(g.jusqua)) !== true && Date.now() - t0 < (g.max ?? 60000)) await dort(400); log(`prêt en ${Date.now() - t0} ms : ${g.jusqua}`); }
      if (g.souris) await dit('Input.dispatchMouseEvent', { type: 'mouseMoved', x: g.souris[0], y: g.souris[1] });
      if (g.survole) { const p = await js(`(()=>{const e=document.querySelectorAll(${JSON.stringify(g.survole)})[${g.i ?? 0}];if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); if (p) await dit('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p[0], y: p[1] }); else log('absent', g.survole); }
      if (g.clique) { const p = await js(`(()=>{const e=document.querySelectorAll(${JSON.stringify(g.clique)})[${g.i ?? 0}];if(!e)return null;const r=e.getBoundingClientRect();return [r.left+r.width/2,r.top+r.height/2]})()`); if (!p) log('absent', g.clique); else for (const type of ['mouseMoved', 'mousePressed', 'mouseReleased']) await dit('Input.dispatchMouseEvent', { type, x: p[0], y: p[1], button: type === 'mouseMoved' ? 'none' : 'left', clickCount: type === 'mouseMoved' ? 0 : 1 }); }
      if (g.touche) for (const type of ['keyDown', 'keyUp']) await dit('Input.dispatchKeyEvent', { type, key: g.touche, code: g.touche, windowsVirtualKeyCode: { Escape: 27, Tab: 9, Enter: 13 }[g.touche] });
      if (g.js) log('js', JSON.stringify(await js(g.js)));
      if (g.image) { const c = g.zone ? { x: g.zone[0], y: g.zone[1] + (await js('scrollY')), width: g.zone[2], height: g.zone[3], scale: g.zone[4] ?? 1 } : undefined; const r = await dit('Page.captureScreenshot', { format: 'jpeg', quality: g.q ?? 88, ...(c ? { clip: c } : {}) }); await writeFile(`captures/${s.nom}-${g.image}.jpg`, Buffer.from(r.data, 'base64')); log('image', `${s.nom}-${g.image}`); }
    } catch (e) { log('ECHEC', JSON.stringify(g).slice(0, 120), e.message); }
  }
  ferme();
}
await writeFile(`captures/journal-${part}.txt`, journal.join('\n')); ch.kill(); process.exit(0);
