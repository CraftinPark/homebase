// Pixel art as text: one letter is one pixel, '.' is transparent.
const COLORS = {
  h: '#4a2f27', s: '#f2c39b', e: '#2b2440', p: '#e89a86',
  t: '#3f9c8f', b: '#3b4a7a', k: '#2b2440',
};

const HAIR = ['.....hhhhhh.....', '....hhhhhhhh....', '...hhhhhhhhhh...', '...hhhhhhhhhh...'];
const BODY = [
  '....tttttttt....', '...tttttttttt...', '...stttttttts...', '...stttttttts...',
  '....bbbbbbbb....', '....bbbbbbbb....',
];
const FRONT = [...HAIR,
  '...hhsssssshh...', '...hssssssssh...', '...hsessssesh...', '...hsessssesh...',
  '....spssssps....', '.....ssssss.....', ...BODY];
const BACK = [...HAIR,
  '...hhhhhhhhhh...', '...hhhhhhhhhh...', '...hhhhhhhhhh...', '...hhhhhhhhhh...',
  '....hhhhhhhh....', '.....ssssss.....', ...BODY];
const SIDE = [...HAIR,
  '...hhhhhsssss...', '...hhhhssssss...', '...hhhhsssess...', '...hhhhsssess...',
  '....hhssssss....', '.....ssssss.....', '.....tttttt.....', '.....tttttt.....',
  '.....ttsstt.....', '.....ttsstt.....', '.....bbbbbb.....', '.....bbbbbb.....'];

const STAND = ['....bbb..bbb....', '....kkk..kkk....'];
const STEP_L = ['....bbb..bbb....', '....kkk.........'];
const STEP_R = ['....bbb..bbb....', '.........kkk....'];
const SIDE_STAND = ['......bbbb......', '......kkkkk.....'];
const SIDE_STEP = ['....bbb..bbb....', '....kkk..kkkk...'];

function sprite(rows, flip = false) {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = rows.length;
  const g = c.getContext('2d');
  rows.forEach((row, y) => [...row].forEach((ch, x) => {
    if (ch === '.') return;
    g.fillStyle = COLORS[ch];
    g.fillRect(flip ? 15 - x : x, y, 1, 1);
  }));
  return c;
}

// Four frames per direction: stand, step, stand, other step.
const frames = (top, a, b, c, flip) => [a, b, a, c].map(legs => sprite([...top, ...legs], flip));

export const HERO = {
  down: frames(FRONT, STAND, STEP_L, STEP_R),
  up: frames(BACK, STAND, STEP_L, STEP_R),
  right: frames(SIDE, SIDE_STAND, SIDE_STEP, SIDE_STEP),
  left: frames(SIDE, SIDE_STAND, SIDE_STEP, SIDE_STEP, true),
};

const BOOK_COLORS = ['#d9694f', '#e8b04a', '#5a9fd4', '#7fb069', '#a77bca', '#e6dcc8'];
export const SHELF_BOOKS = 39;

// Each painter draws at (x, y), the top left pixel of the furniture's floor tiles.
export const paint = {
  shelf(r, x, y, booksRead) {
    r('#5b3622', x, y - 26, 48, 40);
    r('#7a4a2b', x + 1, y - 25, 46, 38);
    for (let row = 0; row < 3; row++) {
      const top = y - 23 + row * 12;
      r('#3a2218', x + 3, top, 42, 10);
      for (let i = 0; i < 13; i++) {
        const n = row * 13 + i;
        if (n >= booksRead) break;
        const height = 7 + (n * 5) % 3;
        r(BOOK_COLORS[(n * 7 + row) % 6], x + 4 + i * 3, top + 10 - height, 2, height);
      }
    }
  },
  window(r, x, y) {
    r('#7a4a2b', x, y, 32, 20);
    r('#8fd0f0', x + 2, y + 2, 28, 16);
    r('#ffffff', x + 5, y + 5, 7, 2);
    r('#ffffff', x + 7, y + 4, 3, 1);
    r('#ffffff', x + 20, y + 8, 6, 2);
    r('#7fb069', x + 2, y + 14, 28, 4);
    r('#7a4a2b', x + 15, y + 2, 2, 16);
  },
  bed(r, x, y) {
    r('#5b3622', x + 1, y - 8, 30, 54);
    r('#7a4a2b', x + 2, y - 7, 28, 8);
    r('#e6dcc8', x + 3, y + 1, 26, 43);
    r('#ffffff', x + 6, y + 3, 20, 9);
    r('#5a6fb5', x + 3, y + 16, 26, 28);
    r('#7387cc', x + 3, y + 16, 26, 4);
  },
  rug(r, x, y) {
    r('#a8503f', x, y, 64, 48);
    r('#e8b04a', x + 3, y + 3, 58, 42);
    r('#c4604c', x + 5, y + 5, 54, 38);
    r('#e8b04a', x + 28, y + 20, 8, 8);
  },
  scale(r, x, y) {
    r('#8d8d99', x + 1, y + 3, 14, 12);
    r('#e4e4ea', x + 1, y + 2, 14, 11);
    r('#2b2440', x + 5, y + 4, 6, 3);
    r('#7fe08a', x + 6, y + 5, 4, 1);
  },
  dumbbell(r, x, y) {
    r('#8d8d99', x + 4, y + 8, 8, 2);
    r('#2b2440', x + 1, y + 5, 4, 8);
    r('#2b2440', x + 11, y + 5, 4, 8);
    r('#55507a', x + 2, y + 5, 1, 8);
    r('#55507a', x + 12, y + 5, 1, 8);
  },
  plant(r, x, y) {
    r('#4e8a4a', x + 2, y - 9, 12, 12);
    r('#7fb069', x + 4, y - 11, 4, 9);
    r('#7fb069', x + 9, y - 6, 4, 6);
    r('#b5623f', x + 4, y + 3, 8, 11);
    r('#d9805a', x + 3, y + 3, 10, 3);
  },
};
