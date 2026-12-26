import { formatTime, fullAt, getUp, levelAt } from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { store, useData } from '../store';
import { useTime } from '../time';

const BLACK_AFTER_MS = 8000; // without a touch or a key

// While the hero sleeps: how full the battery is, and soon a black screen, so that nothing keeps you here.
export function Asleep({ onBlack }: { onBlack: (black: boolean) => void }) {
  const { rest } = useData();
  useTime(); // keeps the numbers up to date
  const [black, setBlack] = useState(false);
  const [touched, setTouched] = useState(0);
  const tell = useRef(onBlack);
  tell.current = onBlack;
  const percent = Math.floor(levelAt(rest, Date.now()) * 100), full = new Date(fullAt(rest));

  useEffect(() => {
    const timer = setTimeout(() => setBlack(true), BLACK_AFTER_MS);
    return () => clearTimeout(timer);
  }, [touched]);
  useEffect(() => {
    function wake() {
      setBlack(false);
      setTouched(n => n + 1);
    }
    // Also when you come back to the app in the morning.
    const onVisible = () => { if (!document.hidden) wake(); };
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
      <div className="sleep-panel">
        <span>{percent < 100
          ? <><b>{percent}%</b> charged, full at {formatTime(full.getHours() * 60 + full.getMinutes())}</>
          : <><b>100%</b> Fully charged!</>}</span>
        <button type="button" onClick={() => store.update(d => getUp(d))}>{percent < 100 ? 'Get up' : 'Good morning!'}</button>
      </div>
      <div className={black ? 'night black' : 'night'} aria-hidden={!black}><p>Good night</p></div>
    </>
  );
}
