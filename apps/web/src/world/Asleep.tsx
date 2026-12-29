import { FULL_CHARGE, formatTime, fullAt, getUp, levelAt } from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { updateAndEarn } from '../rewards';
import { store, useData } from '../store';

const BLACK_AFTER_MS = 20_000; // without a touch or a key; going to bed takes about 7 seconds of it
const RACE_MS = 2200; // how long the number takes to catch up with what was charged while nobody looked

const chargeNow = () => levelAt(store.get().rest, Date.now()) * FULL_CHARGE;
const written = (charge: number) => Math.floor(charge).toLocaleString('en-US');

// The inside of the battery, in art pixels.
const BAR_W = 59, BAR_H = 18;
const colorOf = (level: number) => (level < 1 / 6 ? '#e2574f' : level < 0.5 ? '#ffc94d' : '#6fe08a');

// Fills and counts up with every frame, without rendering the page again. `looked` changes when someone looks again.
function Battery({ looked, note }: { looked: number; note: string }) {
  const box = useRef<HTMLDivElement>(null), text = useRef<HTMLElement>(null), shown = useRef(store.get().rest.level * FULL_CHARGE);
  useEffect(() => {
    const from = shown.current, start = performance.now(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const bar = box.current!.querySelector('.charge-bar')!;
    let frame = 0;
    function count(now: number) {
      const t = calm ? 1 : Math.min(1, Math.max(0, now - start) / RACE_MS);
      shown.current = from + (chargeNow() - from) * (1 - (1 - t) ** 3);
      text.current!.textContent = written(shown.current);
      const level = shown.current / FULL_CHARGE;
      box.current!.style.setProperty('--charge', colorOf(level));
      bar.setAttribute('width', String(level * BAR_W));
      frame = requestAnimationFrame(count);
    }
    count(start);
    return () => cancelAnimationFrame(frame);
  }, [looked]);
  return (
    <div className="battery" ref={box}>
      <svg viewBox={`0 0 ${BAR_W + 14} ${BAR_H + 10}`} shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#0b0a10" d={`M1 0h${BAR_W + 8}v1h1v${BAR_H + 8}h-1v1h-${BAR_W + 8}v-1h-1v-${BAR_H + 8}h1z`} />
        <path fill="#0b0a10" d={`M${BAR_W + 10} 8h3v1h1v${BAR_H - 8}h-1v1h-3z`} />
        <path fill="#8d8a9c" d={`M2 1h${BAR_W + 6}v1h1v${BAR_H + 6}h-1v1h-${BAR_W + 6}v-1h-1v-${BAR_H + 6}h1z`} />
        <path fill="#c3c0d0" d={`M2 1h${BAR_W + 6}v1h-${BAR_W + 6}z`} />
        <path fill="#8d8a9c" d={`M${BAR_W + 10} 9h2v${BAR_H - 8}h-2z`} />
        <path fill="#14121b" d={`M3 3h${BAR_W + 4}v${BAR_H + 4}h-${BAR_W + 4}z`} />
        <rect x="5" y="5" width={BAR_W} height={BAR_H} fill="#26232f" />
        {/* Exactly as long as the charge: with smooth edges, its last pixel brightens until the next one starts. */}
        <rect className="charge-bar" x="5" y="5" height={BAR_H} shapeRendering="geometricPrecision" />
        <path fill="rgba(255,255,255,.28)" d={`M5 6h${BAR_W}v2h-${BAR_W}z`} />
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
        <button type="button" onClick={e => updateAndEarn(d => getUp(d), e.currentTarget)}>{isFull ? 'Good morning!' : 'Get up'}</button>
      </div>
      {/* Appears once the lights are out. */}
      <div className={`battery-place${inBed && rest.asleep ? ' shown' : ''}${wasInBed ? ' soon' : ''}`}>
        <Battery looked={looked} note={isFull ? 'Fully charged!' : `of ${written(FULL_CHARGE)}, full at ${formatTime(full.getHours() * 60 + full.getMinutes())}`} />
      </div>
      <div className={black ? 'night black' : 'night'} aria-hidden={!black}><p>Good night</p></div>
    </>
  );
}
