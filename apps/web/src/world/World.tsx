import {
  OUTSIDE, TILE, VIEWS, Walker, countRead, lightingAt, paintMarkers, paintWorld, skyAt, usableThings, weeklyAverages,
  type Data, type Dir, type View,
} from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { currentPage, currentView, onPageChange, openView, replacePage } from '../navigation';
import { store } from '../store';
import { canvasLighting, canvasPainter } from './canvas';

const VIEW = 180; // about how many art pixels fit across the smaller side of the window
const HOLD_MS = 220; // a press longer than this steers instead of choosing a spot
const KEYS: Record<string, Dir> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

const isTyping = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest('input, select, textarea') !== null;

function runWorld(box: HTMLElement, canvas: HTMLCanvasElement, onWalk: () => void, onNear: (view: View | null) => void) {
  const g = canvas.getContext('2d')!;
  const painter = canvasPainter(g);
  const drawLight = canvasLighting();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const walker = new Walker(currentPage());
  let shown = walker.page;
  let pointer: { id: number; x: number; y: number; since: number; steering: boolean } | null = null;
  let scale = 1, left = 0, top = 0; // device pixels per art pixel, and the world position of the canvas's corner
  let frameId = 0;

  // Averages for the wall chart, worked out again only when the data changes.
  let data: Data | null = null, weeks: number[] = [];
  function currentWeeks() {
    if (data !== store.get()) {
      data = store.get();
      weeks = weeklyAverages(data.weights).map(w => w.kg);
    }
    return weeks;
  }

  function open(view: View) {
    letGo();
    openView(view);
  }

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const width = Math.round(box.clientWidth * dpr), height = Math.round(box.clientHeight * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    // Whole device pixels per art pixel keep the art sharp.
    scale = Math.max(1, Math.floor(Math.min(window.innerWidth, window.innerHeight) / VIEW * dpr));
  }

  function toWorld(x: number, y: number) {
    const b = canvas.getBoundingClientRect();
    return {
      x: ((x - b.left) / b.width * canvas.width + left) / scale,
      y: ((y - b.top) / b.height * canvas.height + top) / scale,
    };
  }

  function loop(now: number) {
    fit();
    const before = walker.view(now);
    if (pointer && now - pointer.since > HOLD_MS) {
      pointer.steering = true;
      const p = toWorld(pointer.x, pointer.y);
      walker.steer(p.x - before.x - TILE / 2, p.y - before.y - TILE / 2);
    }
    const arrived = walker.update(now);
    // Only when the hero changes rooms: after a click on a link, the address is ahead of the hero for a moment.
    if (walker.page !== shown) {
      shown = walker.page;
      if (shown !== currentPage()) replacePage(shown);
    }
    if (arrived) open(arrived);
    onNear(walker.facing());

    const hero = walker.view(now);
    if (hero.moving) onWalk();
    // The hero stays in the middle, on whole device pixels, and the world moves around them.
    hero.x = Math.round(hero.x * scale) / scale;
    hero.y = Math.round(hero.y * scale) / scale;
    left = Math.round((hero.x + TILE / 2) * scale) - Math.floor(canvas.width / 2);
    top = Math.round(hero.y * scale) - Math.floor(canvas.height / 2);

    const date = new Date();
    const sky = skyAt(date);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = OUTSIDE;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, -left, -top);
    g.imageSmoothingEnabled = false;
    paintWorld(painter, { hero, sky, date, booksRead: countRead(store.get().books), weeks: currentWeeks(), now, calm });
    drawLight(g, lightingAt(sky, hero, now, calm));
    paintMarkers(painter, usableThings(walker.page, walker.col, walker.row), now, calm);
    frameId = requestAnimationFrame(loop);
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener('pointerdown', e => {
    if (pointer || e.button !== 0) return;
    (document.activeElement as HTMLElement | null)?.blur(); // so that the keys walk again after typing
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, since: performance.now(), steering: false };
  }, { signal });
  window.addEventListener('pointermove', e => {
    if (pointer?.id !== e.pointerId) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }, { signal });
  window.addEventListener('pointerup', e => {
    if (pointer?.id !== e.pointerId) return;
    if (pointer.steering) {
      walker.letGo();
    } else {
      const p = toWorld(e.clientX, e.clientY);
      walker.tapTile(Math.floor(p.x / TILE), Math.floor(p.y / TILE));
    }
    pointer = null;
  }, { signal });
  function letGo() {
    pointer = null;
    walker.letGo();
  }
  window.addEventListener('pointercancel', letGo, { signal });
  window.addEventListener('blur', letGo, { signal });

  window.addEventListener('keydown', e => {
    if (currentView() || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const near = walker.facing();
    if (near && !e.repeat && (e.key === ' ' || e.key === 'Enter') && !(e.target as Element).closest?.('a, button')) {
      e.preventDefault();
      open(near);
    }
    const dir = KEYS[e.key.toLowerCase()];
    if (!dir) return;
    e.preventDefault();
    if (!e.repeat) walker.press(dir);
  }, { signal });
  window.addEventListener('keyup', e => {
    const dir = KEYS[e.key.toLowerCase()];
    if (dir) walker.release(dir);
  }, { signal });

  // A link or the Back button: walk to that room.
  const stopListening = onPageChange(() => {
    const page = currentPage();
    if (page === walker.page) return;
    if (calm) walker.place(page);
    else walker.goTo(page);
  });

  frameId = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frameId);
    listeners.abort();
    stopListening();
  };
}

export function World() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [walked, setWalked] = useState(false);
  const [near, setNear] = useState<View | null>(null);
  useEffect(() => runWorld(box.current!, canvas.current!, () => setWalked(true), setNear), []);

  return (
    <div className="world" ref={box}>
      <canvas ref={canvas} role="img"
        aria-label="Your home. The library with your books is on the left, and the gym with your weight and goals is on the right." />
      {near && <p><button type="button" onClick={() => openView(near)}>{VIEWS[near].label} <kbd>Space</kbd></button></p>}
      {!walked && !near && <p>← Library · Gym →<br />Walk with the arrow keys, or click or hold where you want to go.<br />Arrows float over things you can use.</p>}
    </div>
  );
}
