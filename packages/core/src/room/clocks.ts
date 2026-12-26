import type { Rect } from './sprites';

// 3x5 digits, row by row.
const DIGITS = [
  '111101101101111', '010110010010111', '111001111100111', '111001111001111', '101101111001001',
  '111100111001111', '111100111101111', '111001010010010', '111101111101111', '111101111001111',
];

export function clockTime(date: Date) {
  const hour = date.getHours();
  return {
    hour: String(hour % 12 || 12).padStart(2, ' '),
    minute: String(date.getMinutes()).padStart(2, '0'),
    half: hour < 12 ? 'AM' as const : 'PM' as const,
  };
}

function glyph(r: Rect, color: string, bits: string, x: number, y: number, w = 3) {
  [...bits].forEach((bit, i) => { if (bit === '1') r(color, x + i % w, y + Math.floor(i / w), 1, 1); });
}

function twoDigits(r: Rect, color: string, text: string, x: number, y: number) {
  [...text].forEach((d, i) => { if (d !== ' ') glyph(r, color, DIGITS[Number(d)], x + i * 4, y); });
}

// 12:45 and, as on many digital clocks, a dot that is lit in the afternoon. 21 pixels wide.
function digits(r: Rect, date: Date, color: string, unlit: string, x: number, y: number) {
  const { hour, minute, half } = clockTime(date);
  twoDigits(r, color, hour, x, y);
  twoDigits(r, color, minute, x + 12, y);
  if (date.getSeconds() % 2 === 0) {
    r(color, x + 9, y + 1, 1, 1);
    r(color, x + 9, y + 3, 1, 1);
  }
  r(half === 'PM' ? color : unlit, x + 20, y, 1, 1);
}

function disc(r: Rect, color: string, cx: number, cy: number, radius: number) {
  for (let y = -radius; y <= radius; y++) {
    const half = Math.floor(Math.sqrt((radius + 0.4) ** 2 - y * y));
    r(color, cx - half, cy + y, half * 2 + 1, 1);
  }
}

// `turn` is the part of a full turn from the top.
function hand(r: Rect, color: string, cx: number, cy: number, turn: number, length: number) {
  const angle = turn * Math.PI * 2;
  for (let i = 0; i <= length; i++) r(color, cx + Math.round(Math.sin(angle) * i), cy - Math.round(Math.cos(angle) * i), 1, 1);
}

function hands(r: Rect, date: Date, color: string, cx: number, cy: number, short: number, long: number) {
  const minutes = date.getMinutes();
  hand(r, color, cx, cy, (date.getHours() % 12 + minutes / 60) / 12, short);
  hand(r, color, cx, cy, minutes / 60, long);
}

const swing = (now: number, reach: number) => Math.round(Math.sin(now / 1000 * Math.PI) * reach); // once in two seconds

// Paints itself from (0, 0). `glow` is the color of its light, as 'r,g,b'.
interface Clock { w: number; h: number; glow?: string; paint: (r: Rect, date: Date, now: number) => void }

export const CLOCKS = {
  digital: {
    w: 27, h: 11, glow: '111,242,208',
    paint(r, date) {
      r('#1d1830', 0, 0, 27, 11);
      r('#0c0a16', 1, 1, 25, 9);
      digits(r, date, '#6ff2d0', '#1f3b3f', 3, 3);
    },
  },
  round: {
    w: 19, h: 19,
    paint(r, date) {
      disc(r, '#5b3622', 9, 9, 9);
      disc(r, '#a56c42', 9, 9, 8);
      disc(r, '#f7efdc', 9, 9, 7);
      for (const [x, y] of [[9, 3], [15, 9], [9, 15], [3, 9]]) r('#a08d78', x, y, 1, 1);
      hands(r, date, '#2b2440', 9, 9, 3, 5);
      hand(r, '#e2574f', 9, 9, date.getSeconds() / 60, 5);
      r('#2b2440', 9, 9, 1, 1);
    },
  },
  flip: {
    w: 30, h: 13,
    paint(r, date) {
      const { hour, minute, half } = clockTime(date);
      r('#b9a98f', 0, 0, 30, 13);
      r('#efe6d2', 0, 0, 30, 12);
      for (const [x, text] of [[2, hour], [15, minute]] as const) {
        r('#2a2733', x, 2, 11, 9);
        twoDigits(r, '#ffffff', text, x + 2, 4);
        r('rgba(20,16,30,.45)', x, 6, 11, 1); // where the cards fold
      }
      r(half === 'PM' ? '#c4604c' : '#d3c7ae', 27, 3, 1, 1);
    },
  },
  cuckoo: {
    w: 19, h: 23,
    paint(r, date, now) {
      const x = 9 + swing(now, 3);
      r('#e8b04a', Math.round((9 + x) / 2), 18, 1, 2);
      r('#e8b04a', x - 1, 20, 3, 3);
      r('#7a4a2b', 2, 6, 15, 12);
      r('#94603a', 3, 7, 13, 10);
      for (let y = 0; y < 7; y++) {
        const half = Math.min(9, 1 + Math.ceil(y * 1.4));
        r('#94603a', 9 - half, y, half * 2 + 1, 1);
        r('#4e8a4a', 9 - half, y, 2, 1);
        r('#4e8a4a', 8 + half, y, 2, 1);
      }
      // The bird looks out in the first minute of every hour.
      r('#2e1a12', 7, 3, 5, 4);
      if (date.getMinutes() === 0) {
        const out = Math.floor(now / 500) % 2;
        r('#6fb0d4', 8, 4, 3, 3);
        r('#1d1830', 8, 4, 1, 1);
        r('#f2c14e', 7 - out, 5, 1 + out, 1);
      }
      disc(r, '#f7efdc', 9, 12, 4);
      hands(r, date, '#2b2440', 9, 12, 2, 4);
    },
  },
  cat: {
    w: 15, h: 23,
    paint(r, date, now) {
      const fur = '#2a2733', light = '#4a4558';
      const tail = swing(now, 4);
      for (let i = 0; i < 5; i++) r(fur, 7 + Math.round(tail * i / 4), 18 + i, 2, 1);
      r(fur, 2, 0, 2, 3);
      r(fur, 11, 0, 2, 3);
      r('#e89aa8', 3, 1, 1, 1);
      r('#e89aa8', 11, 1, 1, 1);
      r(fur, 2, 2, 11, 6);
      r(light, 4, 2, 7, 1);
      // Its eyes follow the tail.
      const look = Math.sign(tail);
      for (const x of [3, 9]) {
        r('#f4f1d0', x, 4, 3, 2);
        r('#1d1830', x + 1 + look, 4, 1, 2);
      }
      r('#e89aa8', 7, 6, 1, 1);
      r('#e2574f', 4, 8, 7, 1); // collar
      disc(r, fur, 7, 13, 5);
      disc(r, '#f7efdc', 7, 13, 4);
      hands(r, date, '#2b2440', 7, 13, 2, 4);
    },
  },
  neon: {
    w: 29, h: 13, glow: '255,110,200',
    paint(r, date) {
      r('#1b1230', 1, 1, 27, 11);
      r('#5ee6ff', 2, 0, 25, 1);
      r('#5ee6ff', 2, 12, 25, 1);
      r('#5ee6ff', 0, 2, 1, 9);
      r('#5ee6ff', 28, 2, 1, 9);
      for (const [x, y] of [[1, 1], [27, 1], [1, 11], [27, 11]]) r('#5ee6ff', x, y, 1, 1);
      digits(r, date, '#ff7ad0', '#4a2550', 4, 4);
    },
  },
  // A slice of a trunk, with its rings.
  forest: {
    w: 21, h: 21,
    paint(r, date) {
      disc(r, '#46301f', 10, 11, 9);
      disc(r, '#d0a56e', 10, 11, 8);
      disc(r, '#b98d58', 10, 11, 6);
      disc(r, '#dcb47e', 10, 11, 5);
      disc(r, '#c59a64', 10, 11, 2);
      for (const [x, y] of [[10, 4], [17, 11], [10, 18], [3, 11]]) r('#5a3d28', x, y, 1, 1);
      hands(r, date, '#3b2618', 10, 11, 3, 5);
      r('#6f9a4a', 3, 1, 5, 3); // leaves
      r('#9cc466', 4, 1, 3, 1);
      r('#6f9a4a', 1, 3, 3, 3);
      r('#d2553f', 6, 4, 2, 2);
    },
  },
  // A shield.
  medieval: {
    w: 19, h: 23,
    paint(r, date) {
      for (let y = 0; y < 23; y++) {
        const half = y < 13 ? 9 : Math.round(9 * Math.sqrt(1 - ((y - 12) / 11) ** 2));
        r('#e0ae48', 9 - half, y, half * 2 + 1, 1);
        if (y > 0 && half > 1) {
          r('#a8343a', 10 - half, y, half - 1, 1);
          r('#2f3f6b', 9, y, half, 1);
        }
      }
      disc(r, '#4b4d5a', 9, 10, 7);
      disc(r, '#f0e2c4', 9, 10, 6);
      for (const [x, y] of [[9, 5], [14, 10], [9, 15], [4, 10]]) r('#8a6a2c', x, y, 1, 1);
      hands(r, date, '#2b2c36', 9, 10, 3, 5);
      r('#e0ae48', 9, 10, 1, 1);
    },
  },
  // A hologram, with a moon that goes around it once in a minute.
  space: {
    w: 33, h: 17, glow: '110,215,255',
    paint(r, date) {
      r('#dde4f1', 4, 1, 25, 15);
      r('#dde4f1', 2, 3, 29, 11);
      r('#aab5cc', 4, 15, 25, 1);
      r('#141833', 4, 3, 25, 11);
      r('#141833', 3, 4, 27, 9);
      r('#2b3568', 5, 12, 23, 1);
      digits(r, date, '#8ff0ff', '#2b4a6c', 6, 5);
      const turn = date.getSeconds() / 60 * Math.PI * 2;
      r('#ff9a56', Math.round(15.5 + Math.sin(turn) * 15), Math.round(7.5 - Math.cos(turn) * 7), 2, 2);
    },
  },
} satisfies Record<string, Clock>;

export type ClockId = keyof typeof CLOCKS;
const clockOf = (id: ClockId): Clock => CLOCKS[id];
export const clockGlow = (id: ClockId) => clockOf(id).glow;

// Hangs the clock with its middle at (x, y).
export function paintClock(r: Rect, id: ClockId, x: number, y: number, date: Date, now: number) {
  const { w, h, paint } = clockOf(id);
  const left = x - Math.floor(w / 2), top = y - Math.floor(h / 2);
  paint((color, px, py, pw, ph) => r(color, left + px, top + py, pw, ph), date, now);
}
