import {
  LIGHTS, OUTSIDE, PAGES, TILE, WORLD_H, WORLD_W, Walker, fridgeLight, isLight, lightingAt, lightsAt, paintMarkers, paintWorld, roomBooks, skyAt, thingAt, today, usableThings,
  type Data, type Dir, type FridgeLight, type RoomBooks, type Use,
} from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { chosenLights, toggleLight, useLights } from '../lights';
import { isPlaying, musicLevels, prepareMusic, toggleMusic, usePlaying } from '../music';
import { openPage } from '../navigation';
import { store } from '../store';
import { canvasLighting, canvasPainter } from './canvas';

const EDGE = 6; // the wall around the room, in art pixels
const VIEW_W = WORLD_W + EDGE * 2, VIEW_H = WORLD_H + EDGE * 2;
const MAX_WIDTH = 760; // of the room on the page, in CSS pixels
const HINT_HEIGHT = 72; // kept free for the text below the room
const HOLD_MS = 220; // a press longer than this steers instead of choosing a spot
const KEYS: Record<string, Dir> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

const isTyping = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest('input, select, textarea') !== null;

function act(use: Use) {
  if (use === 'music') toggleMusic();
  else if (isLight(use)) toggleLight(use);
  else openPage(use);
}

// Kept between visits to the page, so that you come back to where you were standing.
const walker = new Walker();

function runWorld(box: HTMLElement, canvas: HTMLCanvasElement, onWalk: () => void, onNear: (page: Use | null) => void) {
  const g = canvas.getContext('2d')!;
  const painter = canvasPainter(g);
  const drawLight = canvasLighting();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointer: { id: number; x: number; y: number; since: number; steering: boolean } | null = null;
  let scale = 1; // device pixels per art pixel
  let frameId = 0;

  // What the bookshelves and the fridge's light show, worked out again only when the data or the day changes.
  let data: Data | null = null, day = '', shown: { books: RoomBooks; fridge: FridgeLight };
  function fromData(date: Date) {
    if (data !== store.get() || day !== today(date)) {
      data = store.get();
      day = today(date);
      shown = { books: roomBooks(data.books), fridge: fridgeLight(data, day) };
    }
    return shown;
  }

  function open(use: Use) {
    letGo();
    act(use);
  }

  // The whole room is always visible, and only the hero moves.
  function fit() {
    const dpr = window.devicePixelRatio || 1;
    const width = Math.min(box.clientWidth, MAX_WIDTH) * dpr, height = (box.clientHeight - HINT_HEIGHT) * dpr;
    // Whole device pixels per art pixel keep the art sharp.
    scale = Math.max(1, Math.floor(Math.min(width / VIEW_W, height / VIEW_H)));
    if (canvas.width !== VIEW_W * scale) {
      canvas.width = VIEW_W * scale;
      canvas.height = VIEW_H * scale;
    }
    const cssWidth = `${canvas.width / dpr}px`;
    if (canvas.style.width !== cssWidth) canvas.style.width = cssWidth;
  }

  function toWorld(x: number, y: number) {
    const b = canvas.getBoundingClientRect();
    return { x: (x - b.left) / b.width * VIEW_W - EDGE, y: (y - b.top) / b.height * VIEW_H - EDGE };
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

    const date = new Date();
    const sky = skyAt(date);
    const lights = lightsAt(sky, chosenLights());
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = OUTSIDE;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, EDGE * scale, EDGE * scale);
    g.imageSmoothingEnabled = false;
    const { books, fridge } = fromData(date);
    paintWorld(painter, { hero, sky, date, books, music: musicLevels(), lights, now, calm });
    drawLight(g, lightingAt(sky, hero, now, calm, isPlaying(), lights, fridge));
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
  const lights = useLights();
  const [near, setNear] = useState<Use | null>(null);
  useEffect(() => runWorld(box.current!, canvas.current!, () => setWalked(true), setNear), []);

  return (
    <div className="world" ref={box}>
      <canvas ref={canvas} role="img"
        aria-label="Your room, with a bookshelf and a book table for Books, a fridge for Health, a record player for music, a computer for Data, and lamps and switches for the lights. The links above open them too." />
      <p>
        {near ? (
          <button type="button" onClick={() => act(near)}>
            {near === 'music' ? `Turn the music ${playing ? 'off' : 'on'}`
              : isLight(near) ? `Turn the ${LIGHTS[near]} ${lights[near] > 0 ? 'off' : 'on'}`
              : PAGES.find(p => p.id === near)!.label} <kbd>Space</kbd>
          </button>
        ) : !walked && (
          <span>Walk with the arrow keys, or click or hold where you want to go.<br />Arrows float over the things you can use.</span>
        )}
      </p>
    </div>
  );
}
