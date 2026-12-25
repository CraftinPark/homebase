import type { Book } from './data';

// Pixel art for the library: one letter is one pixel, '.' is transparent.
export interface Art { rows: readonly string[]; colors: Record<string, string> }

const EMBLEMS: string[][] = [
  ['...xxx...', '..xx.....', '.xx......', '.xx......', '.xx......', '.xxx...x.', '..xxxxxx.', '...xxxx..', '.........'],
  ['....x....', '....x....', '...xxx...', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '..xxxxx..', '.xxx.xxx.', '.x.....x.'],
  ['.........', '.xx...xx.', 'xxxx.xxxx', 'xxxxxxxxx', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '...xxx...', '....x....'],
  ['......xxx', '....xxxxx', '...xxx.xx', '..xxx.xxx', '..xx.xxx.', '..x.xxxx.', '...xxxx..', '..x......', '.x.......'],
  ['....x....', '....xx...', '...xxx...', '..xxxxx..', '.xxx.xxx.', '.xx...xx.', '.xx...xx.', '..xx.xx..', '...xxx...'],
  ['.........', '......x..', '.....xxx.', '..x.xxxxx', '.xxxx.xxx', 'xxx.xxxxx', 'xxxxxxxxx', 'xxxxxxxxx', '.........'],
  ['.........', '..xxxxx..', '.x.....x.', 'x..xxx..x', 'x..x.x..x', 'x..xxx..x', '.x.....x.', '..xxxxx..', '.........'],
  ['..xxx....', '.x...x...', '.x...x...', '..xxx....', '...x.....', '...x.....', '...xxx...', '...x.....', '...xxx...'],
];
const COVERS = [
  { base: '#b8483f', dark: '#87302f', light: '#d9695a', ink: '#ffe9c4' },
  { base: '#d79a35', dark: '#a16d1f', light: '#f0bd5c', ink: '#3a2110' },
  { base: '#3f7fb5', dark: '#295a86', light: '#62a4d8', ink: '#f3f8ff' },
  { base: '#5d8f4c', dark: '#406835', light: '#80b46c', ink: '#f8ffe4' },
  { base: '#7f58a8', dark: '#5b3c7e', light: '#a27ccc', ink: '#fdeeff' },
  { base: '#d8cbb0', dark: '#a8987a', light: '#f0e6d0', ink: '#43301f' },
  { base: '#2f7f7b', dark: '#1f5a58', light: '#4fa7a1', ink: '#eafff9' },
  { base: '#3b3f5c', dark: '#272a40', light: '#5a5f85', ink: '#ffdf8a' },
];

// Every book keeps its own look, made from its id. `height` and `width` are of its spine.
export function bookLook({ id }: Book) {
  const n = [...id].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 16777619) >>> 0, 2166136261);
  const colors = COVERS[n % COVERS.length];
  return {
    ...colors,
    emblem: { rows: EMBLEMS[(n >>> 5) % EMBLEMS.length], colors: { x: colors.ink } } as Art,
    bands: (n >>> 9) % 3,
    height: 136 + (n >>> 12) % 5 * 8,
    width: 40 + (n >>> 16) % 3 * 4,
  };
}

export const STAR: Art = {
  rows: ['....x....', '....x....', '...xxx...', 'xxxxxxxxx', '.xxxxxxx.', '..xxxxx..', '..xxxxx..', '.xxx.xxx.', '.x.....x.'],
  colors: { x: 'currentColor' },
};

// Marks a chapter that has notes.
export const NOTE: Art = {
  rows: ['xxxxxx..', 'x....xx.', 'x.xx..xx', 'x......x', 'x.xxxx.x', 'x......x', 'x.xxx..x', 'xxxxxxxx'],
  colors: { x: 'currentColor' },
};

// The open book of the title, as frames of a turning page.
const BOOK_COLORS = { o: '#1a0f14', r: '#c9473f', R: '#8f2c2f', w: '#fff3d6', W: '#e2cfa6', l: '#b79f78', p: '#fffdf4' };
const OPEN_BOOK = [
  '........................', '........................', '...oooooooo..oooooooo...', '..owwwwwwwwoowwwwwwwwo..',
  '.oowllllllwWWwllllllwoo.', '.rowwwwwwwwWWwwwwwwwwor.', '.rowllllllwWWwllllllwor.', '.rowwwwwwwwWWwwwwwwwwor.',
  '.rowllllllwWWwllllllwor.', '.rowwwwwwwwWWwwwwwwwwor.', '.rowlllwwwwWWwllllwwwor.', '.rowwwwwwwwWWwwwwwwwwor.',
  '.roooooooowWWwoooooooor.', '.rrrrrrrrroWWorrrrrrrrr.', '..RRRRRRRRRooRRRRRRRRR..', '........................',
];
// For each frame, how far the page's outer edge is from the middle, and how high it is lifted.
const TURN: [number, number][] = [[8, 1], [5, 2], [1, 3], [-5, 2], [-8, 1]];
export const TURNING_BOOK: Art[] = [
  { rows: OPEN_BOOK, colors: BOOK_COLORS },
  ...TURN.map(([reach, lift]) => {
    const rows = OPEN_BOOK.map(row => [...row]);
    for (let i = 0; i <= Math.abs(reach); i++) {
      const x = reach > 0 ? 12 + i : 11 - i, up = Math.round(lift * i / Math.abs(reach));
      for (let y = 3 - up; y <= 11 - up; y++) rows[y][x] = y === 3 - up || i === Math.abs(reach) ? 'o' : 'p';
    }
    return { rows: rows.map(row => row.join('')), colors: BOOK_COLORS };
  }),
];

// What stands at the end of each shelf. The frames alternate.
export const SHELF_DECOR: Record<'candle' | 'plant' | 'cat', Art[]> = {
  candle: ['...y...|..yYy..|..yYy..|...Y...', '..y....|..yy...|..yYy..|...Y...'].map(flame => ({
    rows: [...flame.split('|'), '...o...', '..wwW..', '..wwW..', '..wwW..', '..wwW..', '..wwW..', '..wwW..', 'gggggGG', '.gggGG.', '..gGG..', '.gggGG.'],
    colors: { y: '#ff9d3c', Y: '#fff0a8', o: '#3a2418', w: '#f6ead0', W: '#d3c09a', g: '#d9a441', G: '#9a6c22' },
  })),
  plant: ['', '.'].map(shift => ({
    rows: [
      ...['....l....l....', '.l..ll..ll..l.', '.ll..l..l..ll.', '..ll.lLLl.ll..', 'l..lLlLLlLl..l', 'll..lLLLLl..ll'].map(row => (shift ? row.slice(1) + '.' : row)),
      '.lll.LLLL.lll.', '...llLLLLll...', '.....LLLL.....', '..tttttttttt..', '..TttttttttT..', '...tttttttT...', '...TttttttT...', '....tttttT....', '....TTTTTT....',
    ],
    colors: { l: '#7fb069', L: '#4e8a4a', t: '#d07a4e', T: '#97502f' },
  })),
  // A cat that sleeps and breathes.
  cat: [
    [
      '........................', '........................', '...o..o.................', '..oco.oco...oooooo......', '..occoccooooccccccoo....',
      '.occccccccccccCccCcco...', '.ocoococooccccCccCccco..', '.occcccccccccccccccccco.', '.oocmmccccccccccccccoco.', '..oocccoocccccccoooooco.', '...oooooooooooooocccco..', '................ooooo...',
    ],
    [
      '........................', '........................', '...o..o......oooo.......', '..oco.oco..ooccccoo.....', '..occoccoooccccccccoo...',
      '.occccccccccccCccCcco...', '.ocoococooccccCccCccco..', '.occcccccccccccccccccco.', '.oocmmccccccccccccccoco.', '..oocccoocccccccoooooco.', '...oooooooooooooocccco..', '................ooooo...',
    ],
  ].map(rows => ({ rows, colors: { o: '#24161a', c: '#e59a4b', C: '#b96d2c', m: '#f2b6a0' } })),
};
