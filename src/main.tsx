import { createRoot } from 'react-dom/client';
import '@fontsource-variable/bodoni-moda/standard.css';
import '@fontsource-variable/bodoni-moda/standard-italic.css';
import '@fontsource-variable/figtree/wght.css';
import './luxe.css';
import './page.css';
import './entete.css';
import { App } from './ui/App';

createRoot(document.getElementById('racine')!).render(<App />);
