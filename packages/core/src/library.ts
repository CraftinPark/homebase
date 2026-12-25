import { shelves } from './books';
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

// The open book of the title.
const BOOK_COLORS = { o: '#1a0f14', r: '#c9473f', R: '#8f2c2f', w: '#fff3d6', W: '#e2cfa6', l: '#b79f78', p: '#fffdf4' };
const OPEN_BOOK_ROWS = [
  '........................', '........................', '...oooooooo..oooooooo...', '..owwwwwwwwoowwwwwwwwo..',
  '.oowllllllwWWwllllllwoo.', '.rowwwwwwwwWWwwwwwwwwor.', '.rowllllllwWWwllllllwor.', '.rowwwwwwwwWWwwwwwwwwor.',
  '.rowllllllwWWwllllllwor.', '.rowwwwwwwwWWwwwwwwwwor.', '.rowlllwwwwWWwllllwwwor.', '.rowwwwwwwwWWwwwwwwwwor.',
  '.roooooooowWWwoooooooor.', '.rrrrrrrrroWWorrrrrrrrr.', '..RRRRRRRRRooRRRRRRRRR..', '........................',
];
export const OPEN_BOOK: Art = { rows: OPEN_BOOK_ROWS, colors: BOOK_COLORS };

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

// A book on the small shelves in the room; x is from the left end of its row.
export interface TinyBook { x: number; w: number; h: number; base: string; dark: string; light: string; ink: string }
export const ROW_BOOKS = 12; // books read in a full row, in the room and on the Books page
export const TINY_ROW = 42; // pixels of space in a row
export const TABLE_ROW = 44; // and on the table

// The books in the room, with the same colors and order as the Books page.
export interface RoomBooks {
  shelf: TinyBook[][]; // the bookcase's three rows, for books read
  table: TinyBook[]; // on the table, a little larger, for books being read
}

// Books to read are not in the room. What doesn't fit is left out, so the books finished longest ago go first.
export function roomBooks(books: Book[]): RoomBooks {
  const room: RoomBooks = { shelf: [[], [], []], table: [] };
  for (const { status, books: shelved } of shelves(books)) {
    if (status === 'want') continue;
    const onTable = status === 'reading';
    const rows = onTable ? [room.table] : room.shelf;
    const space = onTable ? TABLE_ROW : TINY_ROW, larger = onTable ? 1 : 0;
    let row = 0, x = 0, wide = 0;
    for (const book of shelved) {
      const { base, dark, light, ink, width, height } = bookLook(book);
      if (!onTable && rows[row].length === ROW_BOOKS) {
        if (++row === rows.length) break;
        x = wide = 0;
      }
      // Only as many wide books as leave space for a full row.
      const isWide = width > 44 && (onTable || wide < TINY_ROW - ROW_BOOKS * 3);
      const w = (isWide ? 4 : 3) + larger;
      if (x + w > space) break;
      if (isWide) wide++;
      rows[row].push({ x, w, h: 7 + Math.round((height - 136) / 16) + larger * 3, base, dark, light, ink });
      x += w;
    }
  }
  return room;
}

const FERN: Art = {
  rows: ['..l..l.', 'l.lL.lL', 'lL.LlL.', '.lLLL.l', 'l.LlLL.', '..LLL..', '.ttttt.', '.TtttT.', '..ttt..'],
  colors: { l: '#7fb069', L: '#4e8a4a', t: '#d07a4e', T: '#97502f' },
};
const CACTUS: Art = {
  rows: ['..p..', '..g..', 'g.gG.', 'g.gGg', 'gggGg', '..gGG', '..gG.', 'wwwww', '.wWw.'],
  colors: { p: '#ff9ebe', g: '#6fae6a', G: '#3f7d4c', w: '#e9dfca', W: '#bfb294' },
};
const FLOWERS: Art = {
  rows: ['.y..p', 'yoyp.', '.y.gp', '.g.g.', '..gg.', '.bbb.', 'bBbbb', 'bBbbb', '.bbb.'],
  colors: { y: '#ffe08a', o: '#e8903a', p: '#ff9ebe', g: '#6fae6a', b: '#5b8fc4', B: '#a5cdf0' },
};
const GLOBE: Art = {
  rows: ['..bbb..', '.bgbbb.', 'bgggbbs', 'bbggbgs', 'bbgbbgs', '.bbbbs.', '..sss..', '...s...', '.sssss.'],
  colors: { b: '#5aa0d8', g: '#7fb069', s: '#d9a441' },
};
const PHOTO: Art = {
  rows: ['fffffffff', 'fsssssysf', 'fsssmsssf', 'fssmmmssf', 'fgmmmmmgf', 'fgggggggf', 'fffffffff'],
  colors: { f: '#d9a441', s: '#a9d8f0', y: '#fff2b0', m: '#7d7396', g: '#6fae6a' },
};
const CANDLE: Art = {
  rows: ['.y.', '.o.', '.w.', 'wwW', 'wwW', 'wwW', 'ggg'],
  colors: { y: '#fff0a8', o: '#ff9d3c', w: '#f6ead0', W: '#d3c09a', g: '#d9a441' },
};
const SHIP: Art = {
  rows: ['.....m.....', '...wwmw....', '..wwwmww...', '.wwwwmwww..', '.WWWWmWWWW.', '.....m.....', 'hhhhhhhhhhh', '.HHHHHHHHH.', '..HHHHHHH..'],
  colors: { m: '#d9a441', w: '#f6ead0', W: '#d3c09a', h: '#c9694a', H: '#8f4030' },
};

// What stands on each row of the room's bookcase where there are no books. Every thing keeps its place, x from the
// left end of the row, until the books reach it.
export const SHELF_THINGS: { x: number; art: Art }[][] = [
  [{ x: 4, art: CANDLE }, { x: 11, art: PHOTO }, { x: 24, art: CACTUS }, { x: 34, art: FERN }],
  [{ x: 3, art: FERN }, { x: 14, art: FLOWERS }, { x: 27, art: SHIP }],
  [{ x: 3, art: GLOBE }, { x: 14, art: FERN }, { x: 25, art: PHOTO }, { x: 37, art: FLOWERS }],
];

export function shelfThings(row: number, books: TinyBook[]) {
  if (books.length === ROW_BOOKS) return [];
  const last = books[books.length - 1];
  return SHELF_THINGS[row].filter(t => !last || t.x > last.x + last.w);
}
