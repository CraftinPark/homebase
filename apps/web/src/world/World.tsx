import {
  OUTSIDE, PAGES, TILE, WORLD_H, WORLD_W, Walker, lightingAt, paintMarkers, paintWorld, roomShelves, skyAt, thingAt, usableThings,
  weeklyAverages, type Data, type Dir, type Use,
} from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { isPlaying, prepareMusic, toggleMusic, usePlaying } from '../music';
import { openPage } from '../navigation';
import { store } from '../store';
import { canvasLighting, canvasPainter } from './canvas';

const EDGE = 6; // the wall around the room, in art pixels
const MIN_VIEW = 170; // a narrow window shows at least this much of the room's width, and follows the hero
const HOLD_MS = 220; // a press longer than this steers instead of choosing a spot
const KEYS: Record<string, Dir> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

const isTyping = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest('input, select, textarea') !== null;

const act = (use: Use) => (use === 'music' ? toggleMusic() : openPage(use));

// Kept between visits to the page, so that you come back to where you were standing.
const walker = new Walker();

function runWorld(box: HTMLElement, canvas: HTMLCanvasElement, onWalk: () => void, onNear: (page: Use | null) => void) {
  const g = canvas.getContext('2d')!;
  const painter = canvasPainter(g);
  const drawLight = canvasLighting();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointer: { id: number; x: number; y: number; since: number; steering: boolean } | null = null;
  let scale = 1, left = 0, top = 0; // device pixels per art pixel, and the world position of the canvas's corner
  let frameId = 0;

  // What the shelves and the wall chart show, worked out again only when the data changes.
  let data: Data | null = null, shown = { bookcases: roomShelves([]), weeks: [] as number[] };
  function fromData() {
    if (data !== store.get()) {
      data = store.get();
      shown = { bookcases: roomShelves(data.books), weeks: weeklyAverages(data.weights).map(w => w.kg) };
    }
    return shown;
  }

  function open(use: Use) {
    letGo();
    act(use);
  }

  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const width = Math.round(box.clientWidth * dpr), height = Math.round(box.clientHeight * dpr);
    if (canvas.width !== width) canvas.width = width;
    if (canvas.height !== height) canvas.height = height;
    // Whole device pixels per art pixel keep the art sharp.
    scale = Math.max(1, Math.floor(Math.min(width / MIN_VIEW, height / (WORLD_H + EDGE * 2))));
  }

  // Where the canvas starts in one direction: the room is centered if it fits, and otherwise follows the hero.
  function corner(hero: number, room: number, size: number) {
    const start = -EDGE * scale, end = (room + EDGE) * scale - size;
    return Math.round(end <= start ? (start + end) / 2 : Math.min(end, Math.max(start, hero * scale - size / 2)));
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
    if (arrived) open(arrived);
    onNear(walker.facing());

    const hero = walker.view(now);
    if (hero.moving) onWalk();
    // On whole device pixels, so that the hero moves smoothly.
    hero.x = Math.round(hero.x * scale) / scale;
    hero.y = Math.round(hero.y * scale) / scale;
    left = corner(hero.x + TILE / 2, WORLD_W, canvas.width);
    top = corner(hero.y, WORLD_H, canvas.height);

    const date = new Date();
    const sky = skyAt(date);
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = OUTSIDE;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, -left, -top);
    g.imageSmoothingEnabled = false;
    paintWorld(painter, { hero, sky, date, ...fromData(), music: isPlaying(), now, calm });
    drawLight(g, lightingAt(sky, hero, now, calm, isPlaying()));
    paintMarkers(painter, usableThings(walker.col, walker.row), now, calm);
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
      const c = Math.floor(p.x / TILE), r = Math.floor(p.y / TILE);
      if (thingAt(c, r, true)?.opens === 'music') prepareMusic();
      walker.tapTile(c, r);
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
    if (isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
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

  frameId = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frameId);
    listeners.abort();
    walker.stop();
  };
}

export function World() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [walked, setWalked] = useState(false);
  const playing = usePlaying();
  const [near, setNear] = useState<Use | null>(null);
  useEffect(() => runWorld(box.current!, canvas.current!, () => setWalked(true), setNear), []);

  return (
    <div className="world" ref={box}>
      <canvas ref={canvas} role="img"
        aria-label="Your room, with a bookshelf for Books, a wall chart for Health, a record player for music and a computer for Data. The links above open them too." />
      {near && <p><button type="button" onClick={() => act(near)}>{near === 'music' ? `Turn the music ${playing ? 'off' : 'on'}` : PAGES.find(p => p.id === near)!.label} <kbd>Space</kbd></button></p>}
      {!walked && !near && <p>Walk with the arrow keys, or click or hold where you want to go.<br />Arrows float over the things you can use.</p>}
    </div>
  );
}
