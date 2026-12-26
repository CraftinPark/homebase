import { flushSync } from 'react-dom';

// What happens on the page when something gets done: a finished note is stamped and flies onto the pile. It only plays
// over the page, which already shows the result, so nothing has to wait for it.
const COLORS = ['#ffd36b', '#ff8f7a', '#7fe0b8', '#8fb4ff', '#fffdf4'];
const STAMP_MS = 320, FLY_MS = 520;

const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const layer = () => document.querySelector<HTMLElement>('.celebration');
const removeAfter = (el: Element, animation: Animation) => { animation.onfinish = animation.oncancel = () => el.remove(); };

// Square bits of paper that fly up and fall down.
function confetti(x: number, y: number, count: number, far: number, delay = 0) {
  for (let i = 0; i < count; i++) {
    const bit = document.createElement('i'), size = Math.random() < 0.5 ? 6 : 8;
    bit.style.cssText = `left:${x}px;top:${y}px;width:${size}px;height:${size}px;background:${COLORS[i % COLORS.length]}`;
    layer()?.append(bit);
    const angle = (i + Math.random()) / count * Math.PI * 2, reach = far * (0.5 + Math.random() * 0.5);
    const dx = Math.cos(angle) * reach, dy = Math.sin(angle) * reach - far * 0.4, turn = Math.random() * 540 - 270;
    removeAfter(bit, bit.animate([
      { transform: 'none', opacity: 1, easing: 'cubic-bezier(.1,.7,.4,1)' },
      { transform: `translate(${dx}px,${dy}px) rotate(${turn / 2}deg)`, opacity: 1, offset: 0.4, easing: 'cubic-bezier(.5,0,.9,.6)' },
      { transform: `translate(${dx * 1.25}px,${dy + far * 1.6}px) rotate(${turn}deg)`, opacity: 0 },
    ], { duration: 800 + Math.random() * 400, delay }));
  }
}

const middleOf = (el: Element) => {
  const { left, top, width, height } = el.getBoundingClientRect();
  return { x: left + width / 2, y: top + height / 2 };
};

// A small one, for a step.
export function celebrateStep(box: HTMLElement) {
  if (isCalm()) return;
  const { x, y } = middleOf(box);
  box.animate([{ scale: 1 }, { scale: 1.5 }, { scale: 0.9 }, { scale: 1 }], { duration: 260 });
  confetti(x, y, 7, 34);
}

// `finish` changes the data. The page shows that at once, and then a copy of the note flies from where it was.
export function celebrateTodo(note: HTMLElement, finish: () => void) {
  if (isCalm()) return finish();
  const from = note.getBoundingClientRect(), copy = note.cloneNode(true) as HTMLElement;
  const others = [...document.querySelectorAll('.board > .notes-board > li')].filter(li => li !== note).map(li => ({ li, before: li.getBoundingClientRect() }));
  flushSync(finish);

  // The other notes slide to their new places.
  for (const { li, before } of others) {
    const now = li.getBoundingClientRect(), dx = before.left - now.left, dy = before.top - now.top;
    if (dx || dy) li.animate([{ transform: `translate(${dx}px,${dy}px)` }, { transform: 'none' }], { duration: 380, delay: STAMP_MS, fill: 'backwards', easing: 'cubic-bezier(.3,1.3,.5,1)' });
  }

  const top = document.querySelector('.pile .pile-note:last-child');
  if (!top || !layer()) return;
  const to = top.getBoundingClientRect(), scale = to.width / from.width;
  copy.classList.add('flying');
  copy.inert = true;
  copy.style.cssText = `left:${from.left}px;top:${from.top}px;width:${from.width}px;height:${from.height}px`;
  copy.querySelector<HTMLInputElement>('header input')!.checked = true;
  const stamp = document.createElement('b');
  stamp.className = 'stamp';
  stamp.textContent = 'DONE!';
  copy.append(stamp);
  layer()!.append(copy);

  stamp.animate([{ scale: 3, opacity: 0 }, { scale: 0.9, opacity: 1, offset: 0.7 }, { scale: 1, opacity: 1 }], { duration: 200, easing: 'ease-in' });
  const dx = to.left - from.left, dy = to.top - from.top, total = STAMP_MS + FLY_MS;
  const at = (ms: number) => ms / total;
  removeAfter(copy, copy.animate([
    { transform: 'none', height: `${from.height}px` },
    { transform: 'none', height: `${from.height}px`, offset: at(140) },
    { transform: 'translateY(4px) rotate(-1.5deg)', height: `${from.height}px`, offset: at(180) },
    { transform: 'none', height: `${from.height}px`, offset: at(STAMP_MS), easing: 'cubic-bezier(.3,0,.6,1)' },
    // Up first, and then down onto the pile.
    { transform: `translate(${dx * 0.45}px,${Math.min(0, dy) * 0.5 - 50}px) rotate(${dx < 0 ? -9 : 9}deg) scale(${(1 + scale) / 2})`, height: `${(from.height + to.height / scale) / 2}px`, offset: at(STAMP_MS + FLY_MS * 0.45), easing: 'cubic-bezier(.5,0,.8,.6)' },
    { transform: `translate(${dx}px,${dy}px) scale(${scale})`, height: `${to.height / scale}px` },
  ], { duration: total, fill: 'forwards' }));
  confetti(from.left + from.width / 2, from.top + Math.min(from.height / 2, 80), 26, 130, 140);

  // It is on the pile only once it lands, which shakes the pile.
  top.animate([{ opacity: 0 }, { opacity: 0 }], { duration: total });
  document.querySelector('.pile')!.animate(
    [{ transform: 'none' }, { transform: 'translateY(6px) scaleY(.92)' }, { transform: 'translateY(-5px) scaleY(1.04)' }, { transform: 'none' }],
    { duration: 300, delay: total, easing: 'ease-out' });
  const { x, y } = middleOf(top);
  confetti(x, y, 10, 60, total);
}
