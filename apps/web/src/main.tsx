import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './App';
import './style.css';
import './pages/books.css';
import './pages/health.css';
import './world/shop.css';
import './phone.css';
import { isApp } from './phone';

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>);

if ('serviceWorker' in navigator) {
  if (import.meta.env.PROD && !isApp) navigator.serviceWorker.register('sw.js').catch(console.warn);
  // While developing, an offline copy would only get in the way.
  else navigator.serviceWorker.getRegistrations().then(all => all.forEach(r => r.unregister()));
}
