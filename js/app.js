import { showRoom } from './room.js';
import { showBooks } from './books.js';
import { showHealth } from './health.js';

const pages = { '#/': showRoom, '#/books': showBooks, '#/health': showHealth };
const main = document.getElementById('page');
let leave = null;

function route() {
  const hash = pages[location.hash] ? location.hash : '#/';
  if (leave) leave();
  main.replaceChildren();
  main.scrollTop = 0;
  for (const a of document.querySelectorAll('nav a')) {
    if (a.getAttribute('href') === hash) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  }
  leave = pages[hash](main) || null;
}

window.addEventListener('hashchange', route);
route();

if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(console.warn);
