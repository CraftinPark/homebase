import {
  DIRS, LIGHTS, OUTSIDE, PAGES, THINGS, TILE, WORLD_H, WORLD_W, Walker, isLight, lightingAt, lightsAt, paintTint, paintWorld, playerAt, roomBooks,
  skyAt, stepPlayer, thingAt, topOf,
  type Data, type Dir, type Thing, type Use,
} from '@homebase/core';
import { useLayoutEffect, useRef, useState } from 'react';
import { chosenLights, toggleLight, useLights } from '../lights';
import { isPlaying, musicLevels, toggleMusic, usePlaying } from '../music';
import { store } from '../store';
import { localWeather } from '../weather';
import { canvasLighting, canvasPainter } from './canvas';
import { comeBack, enter } from './doorway';
import { Shop } from './Shop';

const EDGE = 6; // the wall around the room, in art pixels
const VIEW_W = WORLD_W + EDGE * 2, VIEW_H = WORLD_H + EDGE * 2;
const MAX_WIDTH = 760; // of the room on the page, in CSS pixels
const HINT_HEIGHT = 72, SHOP_BAR_HEIGHT = 56; // kept free below the room for the text and the top of the shop
const TINT = 0.22, TINT_IN_MS = 180, TINT_OUT_MS = 300; // how strong a light under the mouse is tinted, and how fast
const HOLD_MS = 220; // a press longer than this steers instead of choosing a spot
const KEYS: Record<string, Dir> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

// The name over an object under the mouse; x and y are in percent of the room.
interface Tip { use: Use; x: number; y: number }
const TIP_STAYS_MS = 300; // time to move the mouse from the record player to its label, which is a button

// Lights and music are used from anywhere, without walking to them.
const isDirect = (use: Use) => use === 'music' || isLight(use);

const isTyping = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest('input, select, textarea') !== null;

function act(use: Use) {
  if (use === 'music') toggleMusic();
  else if (isLight(use)) toggleLight(use);
}

// Kept between visits to the page, so that you come back to where you were standing.
const walker = new Walker();

function runWorld(box: HTMLElement, canvas: HTMLCanvasElement, onWalk: () => void, onNear: (page: Use | null) => void, onTip: (tip: Tip | null) => void) {
  const g = canvas.getContext('2d')!;
  const painter = canvasPainter(g);
  const drawLight = canvasLighting();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointer: { id: number; x: number; y: number; since: number; steering: boolean; direct?: Use } | null = null;
  let mouse: { x: number; y: number } | null = null; // where it hovers over the room
  const tints = new Map<Thing, number>(); // how far each has appeared, from 0 to 1
  let named: Thing | null = null; // the object whose name shows
  let onLabel = false, lastNamed = 0; // whether the mouse is on the label, and when it was last on it or its object
  let lastFrame = 0;
  let player = playerAt(isPlaying());
  let scale = 1; // device pixels per art pixel
  let frameId = 0;
  let stopEntering: (() => void) | null = null; // set while a page opens

  // What the bookshelves show, worked out again only when the data changes.
  let data: Data | null = null, books = roomBooks([]);
  function booksShown() {
    if (data !== store.get()) {
      data = store.get();
      books = roomBooks(data.books);
    }
    return books;
  }

  // Uses the object in front of the hero.
  function open(use: Use) {
    if (stopEntering) return;
    letGo();
    if (isDirect(use)) {
      act(use);
      return;
    }
    const { x, y, dir } = walker.view(performance.now());
    const [dx, dy] = DIRS[dir];
    const thing = thingAt(Math.round(x / TILE) + dx, Math.round(y / TILE) + dy);
    stopEntering = enter(thing?.opens === use ? thing : THINGS.find(t => t.opens === use)!, box, canvas, EDGE);
  }

  // The whole room is always visible, and only the hero moves.
  function fit() {
    const page = box.parentElement!; // it scrolls when the shop doesn't fit
    const dpr = window.devicePixelRatio || 1;
    const width = Math.min(box.clientWidth, MAX_WIDTH) * dpr, height = (page.clientHeight - HINT_HEIGHT - SHOP_BAR_HEIGHT) * dpr;
    // Whole device pixels per art pixel keep the art sharp.
    scale = Math.max(1, Math.floor(Math.min(width / VIEW_W, height / VIEW_H)));
    if (canvas.width !== VIEW_W * scale) {
      canvas.width = VIEW_W * scale;
      canvas.height = VIEW_H * scale;
    }
    const cssWidth = `${canvas.width / dpr}px`;
    if (canvas.style.width !== cssWidth) {
      canvas.style.width = cssWidth;
      box.style.setProperty('--room-width', cssWidth);
    }
  }

  function toWorld(x: number, y: number) {
    const b = canvas.getBoundingClientRect();
    return { x: (x - b.left) / b.width * VIEW_W - EDGE, y: (y - b.top) / b.height * VIEW_H - EDGE };
  }

  function tileUnder(x: number, y: number): [number, number] {
    const p = toWorld(x, y);
    return [Math.floor(p.x / TILE), Math.floor(p.y / TILE)];
  }
  const thingUnder = (x: number, y: number) => thingAt(...tileUnder(x, y), true);
  function directUnder(x: number, y: number) {
    const use = thingUnder(x, y)?.opens;
    return use && isDirect(use) ? use : undefined;
  }

  function loop(now: number) {
    const passed = lastFrame && Math.max(0, now - lastFrame); // the first frame's time can be a little later than the second's
    lastFrame = now;
    fit();
    const before = walker.view(now);
    if (pointer && !pointer.direct && now - pointer.since > HOLD_MS) {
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
    const sky = skyAt(date, localWeather());
    const lights = lightsAt(sky, chosenLights());
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = OUTSIDE;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, EDGE * scale, EDGE * scale);
    g.imageSmoothingEnabled = false;
    player = stepPlayer(player, isPlaying(), musicLevels(), passed, calm);
    const scene = { hero, sky, date, books: booksShown(), room: store.get().room, player, lights, now, calm };
    paintWorld(painter, scene);
    drawLight(g, lightingAt(sky, hero, now, calm, player.power, lights, scene.room.clock));
    const hovered = mouse && !stopEntering && !pointer?.steering && thingUnder(mouse.x, mouse.y);
    const use = hovered ? hovered.opens : undefined;
    // Lights are tinted; everything else says what it is.
    if (hovered && use && isLight(use) && !tints.has(hovered)) tints.set(hovered, 0);
    let toName = hovered && use && !isLight(use) ? hovered : null;
    if (named?.opens === 'music' && (onLabel || toName === named)) lastNamed = now;
    if (!toName && named?.opens === 'music' && now - lastNamed < TIP_STAYS_MS) toName = named;
    if (toName !== named) {
      named = toName;
      if (toName?.opens) {
        const top = topOf(toName, scene);
        onTip({ use: toName.opens, x: (top.x + EDGE) / VIEW_W * 100, y: (top.y + EDGE) / VIEW_H * 100 });
      } else onTip(null);
    }
    for (const [thing, shown] of tints) {
      const next = thing === hovered ? Math.min(1, shown + passed / TINT_IN_MS) : shown - passed / TINT_OUT_MS;
      if (next <= 0) {
        tints.delete(thing);
        continue;
      }
      tints.set(thing, next);
      paintTint(painter, thing, scene, TINT * next * next * (3 - 2 * next)); // starts and ends softly
    }
    frameId = requestAnimationFrame(loop);
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener('pointerdown', e => {
    if (pointer || stopEntering || e.button !== 0) return;
    (document.activeElement as HTMLElement | null)?.blur(); // so that the keys walk again after typing
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, since: performance.now(), steering: false, direct: directUnder(e.clientX, e.clientY) };
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }; // a finger can't hover
  }, { signal });
  canvas.addEventListener('pointerleave', () => { mouse = null; }, { signal });
  box.addEventListener('pointerover', e => { onLabel = (e.target as Element).closest('.thing-name') !== null; }, { signal });
  box.addEventListener('pointerleave', () => { onLabel = false; }, { signal });
  window.addEventListener('pointermove', e => {
    if (pointer?.id !== e.pointerId) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }, { signal });
  window.addEventListener('pointerup', e => {
    if (pointer?.id !== e.pointerId) return;
    if (pointer.direct) {
      if (directUnder(e.clientX, e.clientY) === pointer.direct) act(pointer.direct);
    } else if (pointer.steering) {
      walker.letGo();
    } else {
      walker.tapTile(...tileUnder(e.clientX, e.clientY));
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
    if (stopEntering || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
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

  loop(performance.now()); // at once, so that the page never shows without the room
  comeBack(canvas, EDGE);
  return {
    open,
    stop() {
      stopEntering?.();
      cancelAnimationFrame(frameId);
      listeners.abort();
      walker.stop();
    },
  };
}

export function World() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [walked, setWalked] = useState(false);
  const playing = usePlaying();
  const lights = useLights();
  const [near, setNear] = useState<Use | null>(null);
  const [tip, setTip] = useState<Tip | null>(null);
  const [tipShown, setTipShown] = useState(false);
  const world = useRef<ReturnType<typeof runWorld>>(null);
  useLayoutEffect(() => {
    const running = runWorld(box.current!, canvas.current!, () => setWalked(true), setNear, next => {
      if (next) setTip(next); // the old one stays while it fades
      setTipShown(next !== null);
    });
    world.current = running;
    return running.stop;
  }, []);

  return (
    <div className="world" ref={box}>
      <div className="room">
        <div className="view"><canvas ref={canvas} role="img"
          aria-label="Your room, with a bookshelf and a book table for Books, a fridge for Health, a record player for music, an open book on the desk for Data, and lamps and a switch for the lights. The links above open them too." /></div>
        {tip && (
          <div className={tipShown ? 'thing-name shown' : 'thing-name'} style={{ left: `min(${tip.x}%, 100% - 70px)`, top: `${tip.y}%` }}>
            {tip.use === 'music'
              // It doesn't take the focus, so that Space and the arrow keys keep working in the room.
              ? <button type="button" tabIndex={-1} onPointerDown={e => e.preventDefault()} onMouseDown={e => e.preventDefault()} onClick={toggleMusic}>
                  {playing ? '■ Stop music' : '▶ Play music'}
                </button>
              : <span aria-hidden>{PAGES.find(p => p.id === tip.use)?.label}</span>}
          </div>
        )}
      </div>
      <p>
        {near ? (
          <button type="button" onClick={() => world.current?.open(near)}>
            {near === 'music' ? `Turn the music ${playing ? 'off' : 'on'}`
              : isLight(near) ? `Turn the ${LIGHTS[near]} ${lights[near] > 0 ? 'off' : 'on'}`
              : PAGES.find(p => p.id === near)!.label} <kbd>Space</kbd>
          </button>
        ) : !walked && (
          <span>Walk with the arrow keys, or click or hold where you want to go.<br />Click things to use them, such as the bookshelf, the fridge or a lamp.</span>
        )}
      </p>
      <Shop />
    </div>
  );
}
