import { FULL_CHARGE, formatTime, fullAt, getUp, levelAt } from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { store, useData } from '../store';

const BLACK_AFTER_MS = 20_000; // without a touch or a key; going to bed takes about 7 seconds of it
const RACE_MS = 2200; // how long the number takes to catch up with what was charged while nobody looked

const chargeNow = () => levelAt(store.get().rest, Date.now()) * FULL_CHARGE;
const written = (charge: number) => Math.floor(charge).toLocaleString('en-US');

// The battery in art pixels, with a cell for each hour of sleep.
const CELLS = 6, CELL_W = 9, CELL_H = 18, STEP = CELL_W + 1;
const colorOf = (level: number) => (level < 1 / 6 ? '#e2574f' : level < 0.5 ? '#ffc94d' : '#6fe08a');

// Fills and counts up with every frame, without rendering the page again. `looked` changes when someone looks again.
function Battery({ looked, note }: { looked: number; note: string }) {
  const box = useRef<HTMLDivElement>(null), text = useRef<HTMLElement>(null), shown = useRef(store.get().rest.level * FULL_CHARGE);
  useEffect(() => {
    const from = shown.current, start = performance.now(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const cells = [...box.current!.querySelectorAll('.cell')], filling = box.current!.querySelector('.filling')!;
    let frame = 0;
    function count(now: number) {
      const t = calm ? 1 : Math.min(1, Math.max(0, now - start) / RACE_MS);
      shown.current = from + (chargeNow() - from) * (1 - (1 - t) ** 3);
      text.current!.textContent = written(shown.current);
      const level = shown.current / FULL_CHARGE, filled = level * CELLS, current = Math.floor(filled);
      box.current!.style.setProperty('--charge', colorOf(level));
      cells.forEach((cell, i) => cell.setAttribute('width', String(Math.round(Math.min(1, Math.max(0, filled - i)) * CELL_W))));
      // The cell of this hour glimmers until it is full.
      filling.setAttribute('x', String(5 + current * STEP));
      filling.setAttribute('width', String(current < CELLS ? CELL_W : 0));
      frame = requestAnimationFrame(count);
    }
    count(start);
    return () => cancelAnimationFrame(frame);
  }, [looked]);
  const inside = CELLS * STEP - 1, cells = Array.from({ length: CELLS }, (_, i) => 5 + i * STEP);
  return (
    <div className="battery" ref={box}>
      <svg viewBox={`0 0 ${inside + 14} ${CELL_H + 10}`} shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#0b0a10" d={`M1 0h${inside + 8}v1h1v${CELL_H + 8}h-1v1h-${inside + 8}v-1h-1v-${CELL_H + 8}h1z`} />
        <path fill="#0b0a10" d={`M${inside + 10} 8h3v1h1v${CELL_H - 8}h-1v1h-3z`} />
        <path fill="#8d8a9c" d={`M2 1h${inside + 6}v1h1v${CELL_H + 6}h-1v1h-${inside + 6}v-1h-1v-${CELL_H + 6}h1z`} />
        <path fill="#c3c0d0" d={`M2 1h${inside + 6}v1h-${inside + 6}z`} />
        <path fill="#8d8a9c" d={`M${inside + 10} 9h2v${CELL_H - 8}h-2z`} />
        <path fill="#14121b" d={`M3 3h${inside + 4}v${CELL_H + 4}h-${inside + 4}z`} />
        {cells.map(x => <rect key={x} x={x} y="5" width={CELL_W} height={CELL_H} fill="#26232f" />)}
        <rect className="filling" y="5" height={CELL_H} />
        {cells.map(x => <rect key={x} className="cell" x={x} y="5" height={CELL_H} />)}
        <path fill="rgba(255,255,255,.28)" d={`M5 6h${inside}v2h-${inside}z`} />
      </svg>
      <b className="charge" ref={text} />
      <small>{note}</small>
    </div>
  );
}

// While the hero sleeps: the charge going up, and later a black screen, so that nothing keeps you here.
export function Asleep({ inBed, onBlack }: { inBed: boolean; onBlack: (black: boolean) => void }) {
  const { rest } = useData();
  const [wasInBed] = useState(inBed); // the page opened while the hero was asleep
  const [black, setBlack] = useState(false);
  const [touched, setTouched] = useState(0);
  const [looked, setLooked] = useState(0);
  const [isFull, setFull] = useState(() => chargeNow() >= FULL_CHARGE);
  const tell = useRef(onBlack);
  tell.current = onBlack;
  const full = new Date(fullAt(rest));

  useEffect(() => {
    if (!rest.asleep) return;
    const timer = setTimeout(() => setBlack(true), BLACK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [touched, rest.asleep]);
  useEffect(() => {
    const timer = setInterval(() => setFull(chargeNow() >= FULL_CHARGE), 1000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    function wake() {
      setBlack(false);
      setTouched(n => n + 1);
    }
    // Also when you come back to the app in the morning.
    function onVisible() {
      if (document.hidden) return;
      wake();
      setLooked(n => n + 1);
    }
    window.addEventListener('pointerdown', wake);
    window.addEventListener('keydown', wake);
    document.addEventListener('visibilitychange', onVisible);
    return () => {
      window.removeEventListener('pointerdown', wake);
      window.removeEventListener('keydown', wake);
      document.removeEventListener('visibilitychange', onVisible);
    };
  }, []);
  // The room stops moving once the screen is black.
  useEffect(() => {
    if (!black) return tell.current(false);
    const timer = setTimeout(() => tell.current(true), 3000);
    return () => clearTimeout(timer);
  }, [black]);
  useEffect(() => () => tell.current(false), []);

  return (
    <>
      <div className={rest.asleep ? 'sleep-panel' : 'sleep-panel leaving'} inert={!rest.asleep}>
        <button type="button" onClick={() => store.update(d => getUp(d))}>{isFull ? 'Good morning!' : 'Get up'}</button>
      </div>
      {/* Appears once the lights are out. */}
      <div className={`battery-place${inBed && rest.asleep ? ' shown' : ''}${wasInBed ? ' soon' : ''}`}>
        <Battery looked={looked} note={isFull ? 'Fully charged!' : `of ${written(FULL_CHARGE)}, full at ${formatTime(full.getHours() * 60 + full.getMinutes())}`} />
      </div>
      <div className={black ? 'night black' : 'night'} aria-hidden={!black}><p>Good night</p></div>
    </>
  );
}
