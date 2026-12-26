import type { Rect } from './sprites';

// The daily gift, on the floor until it is opened.
export const GIFT = { x: 80, y: 158, w: 14, h: 13 }; // the middle of its lower edge
const COLORS: Record<string, string> = { o: '#4a2338', r: '#c9942e', R: '#ffd36b', w: '#f0728c', W: '#ff9aac', b: '#d9566f', B: '#b8405c', k: '#2e1524' };
const LID = [
  '...rr....rr...',
  '..rRRr..rRRr..',
  '..rRRRrrRRRr..',
  '...rrRRRRrr...',
  'ooooooRRoooooo',
  'oWWWWWRRWWWWWo',
  'owwwwwRRwwwwwo',
  'oooooorroooooo',
];
const BOX = [
  '.obbbbRRbbbBo.',
  '.obbbbRRbbbBo.',
  '.obbbbRRbbbBo.',
  '.oBBBBrrBBBBo.',
  '.oooooooooooo.',
];

const paint = (rect: Rect, rows: string[], x: number, y: number) => rows.forEach((row, dy) => {
  for (const run of row.matchAll(/([^.])\1*/g)) rect(COLORS[run[1]], x + run.index, y + dy, run[0].length, 1);
});

const HOP_EVERY_MS = 3200, HOP_MS = 260;

// `opened` is for how many milliseconds it has been open, or null.
export function paintGift(rect: Rect, now: number, opened: number | null) {
  const left = GIFT.x - GIFT.w / 2, top = GIFT.y - GIFT.h;
  if (opened !== null) {
    rect(COLORS.k, left + 2, top + LID.length - 1, 10, 1);
    paint(rect, BOX, left, top + LID.length);
    const up = Math.min(1, opened / 220);
    paint(rect, LID, left + Math.round(up * 3), top - Math.round(up * (2 - up) * 9));
    return;
  }
  // Two little hops now and then, so that it gets noticed.
  const t = now % HOP_EVERY_MS, up = t < HOP_MS * 2 ? Math.round(Math.sin((t % HOP_MS) / HOP_MS * Math.PI) * (t < HOP_MS ? 3 : 2)) : 0;
  paint(rect, LID, left, top - up);
  paint(rect, BOX, left, top + LID.length - up);
}
