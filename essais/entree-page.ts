export * as THREE from 'three'; import { createElement } from 'react'; import { createRoot } from 'react-dom/client'; import { flushSync } from 'react-dom';
import { App } from '../site/src/ui/App'; export { source } from '../site/src/scene/outils'; export { depot, lecteur } from '../site/src/scene/modeles'; export { useZeffa } from '../site/src/magasin'; export { Voile } from '../site/src/ui/voile'; export { Fond } from '../site/src/scene/fond';
export const monte = (el: HTMLElement) => { const r = createRoot(el); flushSync(() => r.render(createElement(App))); return r; };
