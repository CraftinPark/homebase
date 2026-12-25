import {
  PAGES, ROOM_H, ROOM_W, TILE, Walker, cameraX, countRead, lightingAt, paintRoom, skyAt, type Dir, type Page,
} from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { openPage } from '../navigation';
import { store } from '../store';
import { canvasLighting, canvasPainter } from './canvas';

const MIN_VIEW = 160; // a narrow window shows at least this much, and the view follows the hero
const KEYS: Record<string, Dir> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

// Kept between visits to the page, so you come back to where you were standing.
const walker = new Walker();

function runRoom(box: HTMLElement, canvas: HTMLCanvasElement, onNear: (page: Page | null) => void) {
  const g = canvas.getContext('2d')!;
  const painter = canvasPainter(g);
  const drawLight = canvasLighting();
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let camera = 0, frameId = 0;

  function resize() {
    // Whole device pixels per art pixel, so that the art stays sharp.
    const dpr = window.devicePixelRatio || 1;
    const fit = Math.min(box.clientWidth / MIN_VIEW, (box.clientHeight - 40) / ROOM_H);
    const scale = Math.max(1, Math.floor(fit * dpr)) / dpr;
    canvas.width = Math.min(ROOM_W, Math.floor(box.clientWidth / scale));
    canvas.height = ROOM_H;
    canvas.style.width = `${canvas.width * scale}px`;
    canvas.style.height = `${canvas.height * scale}px`;
  }

  function loop(now: number) {
    const arrived = walker.update(now);
    if (arrived) openPage(arrived);
    onNear(walker.facing());

    const hero = walker.view(now);
    const date = new Date();
    const sky = skyAt(date);
    camera = cameraX(hero, canvas.width);
    g.setTransform(1, 0, 0, 1, -camera, 0);
    paintRoom(painter, { hero, sky, date, booksRead: countRead(store.get().books), now, calm });
    drawLight(g, lightingAt(sky, hero, now, calm));
    frameId = requestAnimationFrame(loop);
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener('pointerdown', e => {
    const b = canvas.getBoundingClientRect();
    walker.tapTile(
      Math.floor(((e.clientX - b.left) / b.width * canvas.width + camera) / TILE),
      Math.floor((e.clientY - b.top) / b.height * ROOM_H / TILE));
  }, { signal });
  window.addEventListener('keydown', e => {
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    const dir = KEYS[e.key.toLowerCase()];
    if (dir) {
      e.preventDefault();
      walker.press(dir);
    } else if ((e.key === ' ' || e.key === 'Enter') && !(e.target as Element).closest?.('a, button')) {
      const page = walker.facing();
      if (page) {
        e.preventDefault();
        openPage(page);
      }
    }
  }, { signal });
  window.addEventListener('keyup', e => {
    const dir = KEYS[e.key.toLowerCase()];
    if (dir) walker.release(dir);
  }, { signal });
  window.addEventListener('blur', () => walker.stop(), { signal });
  window.addEventListener('resize', resize, { signal });

  resize();
  frameId = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(frameId);
    listeners.abort();
    walker.stop();
  };
}

export function RoomPage() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [near, setNear] = useState<Page | null>(null);
  useEffect(() => runRoom(box.current!, canvas.current!, setNear), []);

  return (
    <div className="room" ref={box}>
      <canvas ref={canvas} role="img"
        aria-label="Your room. The bookshelf opens Books and the scale opens Health." />
      <p>
        {near
          ? `Tap or press Space: ${PAGES.find(p => p.id === near)!.label}`
          : 'Tap the floor to walk, or use the arrow keys'}
      </p>
    </div>
  );
}
