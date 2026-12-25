import { h } from './dom.js';
import { data } from './store.js';
import { SHELF_BOOKS, paint, paintHero } from './sprites.js';
import { skyAt, makeLighting } from './light.js';

const T = 16, COLS = 16, ROWS = 12, WALL = 3;
const W = COLS * T, H = ROWS * T;
const MIN_VIEW = 160; // a narrow screen shows at least this much, and the view follows the hero
const STEP_MS = 170;
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const KEYS = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

// Furniture on floor tiles. `reach` is how many tiles above its footprint a tap still counts.
const THINGS = [
  { name: 'shelf', col: 1, row: 3, w: 3, h: 1, reach: 2, link: '#/books', label: 'Books' },
  { name: 'desk', col: 8, row: 3, w: 3, h: 1, reach: 1 },
  { name: 'lamp', col: 12, row: 3, w: 1, h: 1, reach: 1 },
  { name: 'bed', col: 13, row: 3, w: 2, h: 3, reach: 0 },
  { name: 'scale', col: 1, row: 8, w: 1, h: 1, reach: 0, link: '#/health', label: 'Health' },
  { name: 'dumbbell', col: 1, row: 9, w: 1, h: 1, reach: 0, link: '#/health', label: 'Health' },
  { name: 'plant', col: 14, row: 10, w: 1, h: 1, reach: 0 },
];

// Kept between visits to the page, so you come back to where you were standing.
const hero = { col: 7, row: 7, dir: 'down' };

const thingAt = (c, r, tap = false) =>
  THINGS.find(o => c >= o.col && c < o.col + o.w && r >= o.row - (tap ? o.reach : 0) && r < o.row + o.h);
const walkable = (c, r) => c >= 0 && c < COLS && r >= WALL && r < ROWS && !thingAt(c, r);

// Shortest list of directions to a tile for which isGoal is true, or null.
function findPath(isGoal) {
  const seen = new Set([hero.col + ',' + hero.row]);
  const queue = [{ c: hero.col, r: hero.row, path: [] }];
  for (const { c, r, path } of queue) {
    if (isGoal(c, r)) return path;
    for (const [dir, [dx, dy]] of Object.entries(DIRS)) {
      const key = (c + dx) + ',' + (r + dy);
      if (seen.has(key) || !walkable(c + dx, r + dy)) continue;
      seen.add(key);
      queue.push({ c: c + dx, r: r + dy, path: [...path, dir] });
    }
  }
  return null;
}

const dirTo = (c, r, thing) =>
  Object.keys(DIRS).find(d => thingAt(c + DIRS[d][0], r + DIRS[d][1]) === thing);

export function showRoom(main) {
  const canvas = h('canvas', { width: W, height: H, role: 'img',
    'aria-label': 'Your room. The bookshelf opens Books and the scale opens Health.' });
  const hint = h('p');
  const box = h('div', { class: 'room' }, canvas, hint);
  main.append(box);

  const g = canvas.getContext('2d');
  const lighting = makeLighting(W, H);
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rect = (color, x, y, w, ht) => { g.fillStyle = color; g.fillRect(x, y, w, ht); };
  const booksRead = Math.min(SHELF_BOOKS, data.books.filter(b => b.status === 'read').length);

  let path = [], target = null, stepStart = null, stepCount = 0, frameId = 0, camera = 0;
  const held = [];

  function resize() {
    // Whole device pixels per art pixel, so that the art stays sharp.
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.min(box.clientWidth / MIN_VIEW, (box.clientHeight - 40) / H);
    const scale = Math.max(1, Math.floor(fit * dpr)) / dpr;
    canvas.width = Math.min(W, Math.floor(box.clientWidth / scale));
    canvas.style.width = canvas.width * scale + 'px';
    canvas.style.height = canvas.height * scale + 'px';
  }

  function facing() {
    const [dx, dy] = DIRS[hero.dir];
    const thing = thingAt(hero.col + dx, hero.row + dy);
    return thing && thing.link ? thing : null;
  }

  function startStep(dir, now) {
    hero.dir = dir;
    const [dx, dy] = DIRS[dir];
    if (!walkable(hero.col + dx, hero.row + dy)) return;
    hero.col += dx;
    hero.row += dy;
    stepStart = now;
    stepCount++;
  }

  function update(now) {
    if (stepStart !== null) {
      if (now - stepStart < STEP_MS) return;
      // Carry the leftover time into the next step, so that walking is smooth.
      const next = Math.max(stepStart + STEP_MS, now - 34);
      stepStart = null;
      now = next;
    }
    if (held.length) startStep(held[held.length - 1], now);
    else if (path.length) startStep(path.shift(), now);
    else if (target) {
      const t = target;
      target = null;
      hero.dir = dirTo(hero.col, hero.row, t);
      if (t.link) location.hash = t.link;
    }
  }

  function draw(now) {
    const date = new Date();
    const sky = skyAt(date);
    const t = stepStart === null ? 1 : Math.min(1, Math.max(0, (now - stepStart) / STEP_MS));
    const [dx, dy] = DIRS[hero.dir];
    const x = Math.round((hero.col - dx * (1 - t)) * T);
    const y = Math.round((hero.row - dy * (1 - t)) * T);
    camera = Math.round(Math.min(W - canvas.width, Math.max(0, x + 8 - canvas.width / 2)));
    g.setTransform(1, 0, 0, 1, -camera, 0);

    rect('#8f7fb0', 0, 0, W, WALL * T);
    for (let sx = 4; sx < W; sx += 16) rect('#9a8bbb', sx, 0, 8, WALL * T);
    rect('#5b3622', 0, WALL * T - 3, W, 3);
    for (let r = WALL; r < ROWS; r++) {
      rect('#c08a5a', 0, r * T, W, T);
      rect('#a87446', 0, r * T + 7, W, 1);
      rect('#a87446', 0, r * T + 15, W, 1);
      for (let c = 0; c < COLS; c += 2) {
        rect('#a87446', (c + r % 2) * T + 3, r * T, 1, 7);
        rect('#a87446', (c + r % 2) * T + 13, r * T + 8, 1, 7);
      }
    }
    paint.window(rect, 74, 8, sky);
    paint.clock(rect, 140, 8, date);
    paint.rug(rect, 5 * T, 6 * T);

    const frame = t < 0.6 ? 1 + 2 * (stepCount % 2) : 0;

    // Farther things first, so that nearer ones cover them.
    const items = THINGS.map(o => ({
      base: (o.row + o.h) * T, draw: () => paint[o.name](rect, o.col * T, o.row * T, booksRead),
    }));
    items.push({ base: y + T, draw: () => {
      rect('rgba(43,36,64,.3)', x + 3, y + 13, 10, 3);
      paintHero(g, rect, { dir: hero.dir, x, y: y - 9, frame, moving: stepStart !== null, now, calm });
    } });
    items.sort((a, b) => a.base - b.base).forEach(i => i.draw());
    lighting(g, sky, calm ? 0 : now, { x: x + 8, y: y + 4 });

    const near = stepStart === null && facing();
    const text = near ? `Tap or press Space: ${near.label}` : 'Tap the floor to walk, or use the arrow keys';
    if (hint.textContent !== text) hint.textContent = text;
  }

  function loop(now) {
    update(now);
    draw(now);
    frameId = requestAnimationFrame(loop);
  }

  function onKeyDown(e) {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = KEYS[e.key.toLowerCase()];
    if (dir) {
      e.preventDefault();
      path = [];
      target = null;
      if (!held.includes(dir)) held.push(dir);
    } else if ((e.key === ' ' || e.key === 'Enter') && !e.target.closest('a, button')) {
      const thing = facing();
      if (thing) { e.preventDefault(); location.hash = thing.link; }
    }
  }
  function onKeyUp(e) {
    const i = held.indexOf(KEYS[e.key.toLowerCase()]);
    if (i >= 0) held.splice(i, 1);
  }
  const letGo = () => { held.length = 0; };

  canvas.addEventListener('pointerdown', e => {
    const b = canvas.getBoundingClientRect();
    const c = Math.floor(((e.clientX - b.left) / b.width * canvas.width + camera) / T);
    const r = Math.floor((e.clientY - b.top) / b.height * ROWS);
    const thing = thingAt(c, r, true);
    const found = findPath(thing ? (pc, pr) => dirTo(pc, pr, thing) : (pc, pr) => pc === c && pr === r);
    if (!found) return;
    path = found;
    target = thing || null;
  });

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  window.addEventListener('blur', letGo);
  window.addEventListener('resize', resize);
  resize();
  frameId = requestAnimationFrame(loop);

  return () => {
    cancelAnimationFrame(frameId);
    window.removeEventListener('keydown', onKeyDown);
    window.removeEventListener('keyup', onKeyUp);
    window.removeEventListener('blur', letGo);
    window.removeEventListener('resize', resize);
  };
}
