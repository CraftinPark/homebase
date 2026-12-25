import { TILE, WORLD_H, WORLD_W, type Thing } from '@homebase/core';
import { currentPage, onPageChange, openPage } from '../navigation';

// Opening a page from an object in the room: the view moves in on the object while the room fades out, and the page
// fades in (in style.css). Going back to the room plays it in reverse.
const IN_MS = 320, OUT_MS = 380;
const ZOOM = 2.2;

let entered: Thing | null = null; // the object through which the open page was opened
let entering = false;
onPageChange(() => {
  if (currentPage() !== 'home' && !entering) entered = null; // opened from the menu instead
  entering = false;
});

const isCalm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// The middle of the object, as a point of the canvas; `edge` is the wall around the room.
function originOf({ col, row, w, h, reach }: Thing, edge: number) {
  const x = (col + w / 2) * TILE + edge, y = (row + h - (h + reach) / 2) * TILE + edge;
  return `${x / (WORLD_W + edge * 2) * 100}% ${y / (WORLD_H + edge * 2) * 100}%`;
}

function zoom(canvas: HTMLElement, thing: Thing, edge: number, from: number, to: number, options: KeyframeAnimationOptions) {
  canvas.style.transformOrigin = originOf(thing, edge);
  return canvas.animate([{ transform: `scale(${from})` }, { transform: `scale(${to})` }], options);
}

// Opens the page of an object. Returns a function that stops it, for when another page is opened meanwhile.
export function enter(thing: Thing, world: HTMLElement, canvas: HTMLElement, edge: number): () => void {
  const page = thing.opens as Parameters<typeof openPage>[0];
  const open = () => {
    entered = thing;
    entering = true;
    openPage(page);
  };
  if (isCalm()) {
    open();
    return () => {};
  }
  const move = zoom(canvas, thing, edge, 1, ZOOM, { duration: IN_MS, easing: 'cubic-bezier(.5, 0, .8, .6)', fill: 'forwards' });
  const fade = world.animate([{ opacity: 1 }, { opacity: 1, offset: 0.3 }, { opacity: 0 }], { duration: IN_MS, fill: 'forwards' });
  move.onfinish = open;
  return () => {
    move.cancel();
    fade.cancel();
  };
}

// Moves back out from the object, if the page before was opened from one.
export function comeBack(canvas: HTMLElement, edge: number) {
  if (entered && !isCalm()) zoom(canvas, entered, edge, ZOOM, 1, { duration: OUT_MS, easing: 'cubic-bezier(.2, .6, .3, 1)' });
}
