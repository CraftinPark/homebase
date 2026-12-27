import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';
import './pages/books.css';
import './pages/faith.css';
import './pages/health.css';
import './pages/routines.css';
import './pages/todos.css';
import './world/customize.css';
import './world/sides.css';
import './world/asleep.css';
import './nowPlaying.css';
import './status.css';
import './phone.css';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD) navigator.serviceWorker.register('sw.js').catch(console.warn);
  // While developing, an offline copy would only get in the way.
  else navigator.serviceWorker.getRegistrations().then(all => all.forEach(r => r.unregister()));
}
