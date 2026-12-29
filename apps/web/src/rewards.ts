import { coinsOf, levelOf, rewarded, xpOf, type Data } from '@homebase/core';
import { useSyncExternalStore } from 'react';
import { playCoin, playLevelUp, playXp } from './sounds';
import { store } from './store';

// Shows what was just earned: it flies from where it was earned into the counters at the top, which go up as it lands. The
// data has it at once, so nothing is lost when the app is closed on the way.
interface Way { coins: number; xp: number; levelUp: number | null } // what is still on its way, and the level just reached
let way: Way = { coins: 0, xp: 0, levelUp: null };
const listeners = new Set<() => void>();
function set(change: Partial<Way>) {
  way = { ...way, ...change };
  listeners.forEach(listener => listener());
}
export const useOnTheWay = () => useSyncExternalStore(listener => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}, () => way);

// Over an open dialog too, which is over everything else but what is opened after it.
function bringToTop(what: string) {
  const el = document.querySelector<HTMLElement>(what)!;
  if (!el.showPopover) return;
  if (el.matches(':popover-open')) el.hidePopover();
  el.showPopover();
}

const LEVEL_UP_MS = 4500;
let levelUpTimer = 0;
function showLevel(level: number) {
  set({ levelUp: level });
  bringToTop('.level-up');
  playLevelUp();
  clearTimeout(levelUpTimer);
  levelUpTimer = window.setTimeout(() => set({ levelUp: null }), LEVEL_UP_MS);
}

// `total` in `count` whole parts.
const parts = (total: number, count: number) => Array.from({ length: count }, (_, i) => Math.floor(total * (i + 1) / count) - Math.floor(total * i / count));

function fly(kind: 'coins' | 'xp', amount: number, count: number, from: { x: number; y: number }, delay: number, onLast: () => void) {
  const layer = document.querySelector('.flights')!, target = document.querySelector(`[data-counter=${kind}]`)!;
  const to = target.getBoundingClientRect(), x = to.left + to.width / 2, y = to.top + to.height / 2;
  parts(amount, count).forEach((part, i) => {
    const bit = document.createElement('i');
    bit.className = kind;
    bit.style.cssText = `left:${from.x}px;top:${from.y}px`;
    layer.append(bit);
    // First they burst out of it, and then they go up one after the other.
    const angle = Math.PI * (1.1 + 0.8 * (i + 0.5) / count), far = 34 + Math.random() * 26;
    const dx = Math.cos(angle) * far, dy = Math.sin(angle) * far;
    const animation = bit.animate([
      { transform: 'translate(-50%,-50%) scale(.4)', opacity: 1, easing: 'cubic-bezier(.1,.8,.4,1)' },
      { transform: `translate(-50%,-50%) translate(${dx}px,${dy}px)`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.6,0,.8,.5)' },
      { transform: `translate(-50%,-50%) translate(${x - from.x}px,${y - from.y}px) scale(.8)`, opacity: 1 },
    ], { duration: 900, delay: delay + i * 60, fill: 'backwards' });
    animation.onfinish = animation.oncancel = () => {
      bit.remove();
      (kind === 'coins' ? playCoin : playXp)(i);
      set({ [kind]: way[kind] - part });
      target.animate([{ scale: 1 }, { scale: 1.18 }, { scale: 1 }], { duration: 140 });
      if (i === count - 1) onLast();
    };
  });
}

function say(text: string, className: string, x: number, y: number, delay: number) {
  const words = document.createElement('b');
  words.className = className;
  words.textContent = text;
  words.style.cssText = `left:${x}px;top:${y}px`;
  document.querySelector('.flights')!.append(words);
  words.animate([{ transform: 'translate(-50%,0)', opacity: 0 }, { transform: 'translate(-50%,-14px)', opacity: 1, offset: 0.2 }, { transform: 'translate(-50%,-22px)', opacity: 1, offset: 0.75 }, { transform: 'translate(-50%,-30px)', opacity: 0 }],
    { duration: 1500, delay, fill: 'both' }).onfinish = () => words.remove();
}

// `change` puts something into the data that was earned at this point of the screen.
export function reward(change: (data: Data) => Data, from: { x: number; y: number }) {
  store.refresh();
  const before = store.get(), after = change(before);
  const coins = coinsOf(after) - coinsOf(before), xp = xpOf(after) - xpOf(before);
  const level = levelOf(xpOf(after)).level, isUp = level > levelOf(xpOf(before)).level;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) {
    store.update(change);
    for (let i = 0; i < Math.min(coins, 4); i++) playCoin(i, 0.2 + i * 0.07);
    if (isUp) showLevel(level);
    return;
  }
  if (coins > 0 || xp > 0) bringToTop('.flights');
  set({ coins: way.coins + coins, xp: way.xp + xp }); // first, so that the counters don't jump
  store.update(change);
  if (coins > 0) {
    say(`+${coins}`, 'coins', from.x - (xp > 0 ? 24 : 0), from.y - 30, 100);
    fly('coins', coins, Math.min(coins, 10), from, 0, () => {});
  }
  if (xp > 0) {
    say(`+${xp} XP`, 'xp', from.x + (coins > 0 ? 28 : 0), from.y - 30, 250);
    fly('xp', xp, Math.min(xp, 5), from, 450, () => { if (isUp) showLevel(level); });
  }
}

// Changes the data, and gives what this earns (earning.ts), if anything. It flies from the middle of `from`.
export function updateAndEarn(change: (data: Data) => Data, from: Element) {
  const { left, top, width, height } = from.getBoundingClientRect();
  reward(data => rewarded(data, change(data)), { x: left + width / 2, y: top + height / 2 });
}
