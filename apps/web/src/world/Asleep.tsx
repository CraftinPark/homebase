import { FULL_CHARGE, formatTime, fullAt, getUp, levelAt } from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { store, useData } from '../store';

const BLACK_AFTER_MS = 20_000; // without a touch or a key; going to bed takes about 7 seconds of it
const RACE_MS = 2200; // how long the number takes to catch up with what was charged while nobody looked

const chargeNow = () => levelAt(store.get().rest, Date.now()) * FULL_CHARGE;
const written = (charge: number) => Math.floor(charge).toLocaleString('en-US');

// Counts up with every frame, without rendering the page again. `looked` changes when someone looks again.
function Charge({ looked }: { looked: number }) {
  const text = useRef<HTMLElement>(null), shown = useRef(store.get().rest.level * FULL_CHARGE);
  useEffect(() => {
    const from = shown.current, start = performance.now(), calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    let frame = 0;
    function count(now: number) {
      const t = calm ? 1 : Math.min(1, Math.max(0, now - start) / RACE_MS);
      shown.current = from + (chargeNow() - from) * (1 - (1 - t) ** 3);
      text.current!.textContent = written(shown.current);
      frame = requestAnimationFrame(count);
    }
    count(start);
    return () => cancelAnimationFrame(frame);
  }, [looked]);
  return <b className="charge" ref={text} />;
}

// While the hero sleeps: the charge going up, and later a black screen, so that nothing keeps you here.
export function Asleep({ onBlack }: { onBlack: (black: boolean) => void }) {
  const { rest } = useData();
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
        <div>
          <Charge looked={looked} />
          <small>{isFull ? 'Fully charged!' : `of ${written(FULL_CHARGE)}, full at ${formatTime(full.getHours() * 60 + full.getMinutes())}`}</small>
        </div>
        <button type="button" onClick={() => store.update(d => getUp(d))}>{isFull ? 'Good morning!' : 'Get up'}</button>
      </div>
      <div className={black ? 'night black' : 'night'} aria-hidden={!black}><p>Good night</p></div>
    </>
  );
}
