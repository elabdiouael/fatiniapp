import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';
import { viteSingleFile } from 'vite-plugin-singlefile';

/** Met le script à la fin de la page, pour que l'écran d'attente s'affiche avant lui. */
const scriptEnBas = (): Plugin => ({
  name: 'script-en-bas', enforce: 'post',
  generateBundle(_, bundle) {
    const page = Object.values(bundle).find((f) => f.fileName === 'index.html'); if (page?.type !== 'asset') return;
    const html = String(page.source), a = html.indexOf('<script type="module"'), b = html.indexOf('</script>', a) + 9; if (a < 0 || html.indexOf('<body') < a) return;
    const sans = html.slice(0, a) + html.slice(b), fin = sans.lastIndexOf('</body>'); page.source = sans.slice(0, fin) + html.slice(a, b) + sans.slice(fin);
  },
});
/** `npm run build` donne une page index.html autonome et le dossier i/ des images. */
export default defineConfig({ base: './', plugins: [react(), viteSingleFile(), scriptEnBas()], build: { chunkSizeWarningLimit: 2000 } });
