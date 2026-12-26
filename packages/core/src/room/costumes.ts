import type { Sprite } from './sprites';

export type CostumeId = 'sweater' | 'raincoat' | 'chef' | 'santa' | 'cat' | 'dino' | 'wizard' | 'astronaut' | 'royal' | 'ranger';
export type Side = 'down' | 'up' | 'right'; // the left is the right one mirrored

interface Part { rows: Sprite; x: number; y: number }
type Parts = Partial<Record<Side, Part>>;
// What the hero wears. The clothes keep the letters of the sweater, which are in hero.ts, in other colors: k, K and d for
// the top, p and q for the trousers, w and v for the shoes. The other letters are for the parts of this costume.
export interface Costume {
  colors: Record<string, string>;
  hat?: Parts; // from the top left of the head, which is 12 wide and 10 high
  front?: Parts; // on the chest, which is 6 wide and 4 high, below the arms
  back?: Parts; // a cape, tail or backpack, from the same corner as the chest; behind the hero unless seen from the back
  long?: boolean; // a robe over the legs
  hood?: boolean; // the hat covers all hair but what is around the face
}

const part = (x: number, y: number, ...rows: string[]): Part => ({ rows, x, y });

// A hood around the face, with something on top of it, whose last row is just above the hood.
const hood = (down: string[], up: string[], right: string[]): Parts => ({
  down: part(0, -1 - down.length, ...down, '...kkkkkk...', '.kkKKkkkkkk.', 'kkKkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkd....dkkk', 'kkd......dkk', 'kk........kk', 'kk........kk', 'kk........kk', 'dk........kd', '.dd......dd.'),
  up: part(0, -1 - up.length, ...up, '...kkkkkk...', '.kkKKkkkkkk.', 'kkKkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkkkkkkkk', 'dkkkkkkkkkkd', '.dddddddddd.'),
  right: part(0, -1 - right.length, ...right, '...kkkkkk...', '.kkKKkkkkkk.', 'kkKkkkkkkkkk', 'kkkkkkkkkkkk', 'kkkkkkkkd...', 'kkkkkkkd....', 'kkkkkkd.....', 'kkkkkkd.....', 'kkkkkkd.....', 'dkkkkkd.....', '.dddddd.....'),
});

export const COSTUMES: Record<CostumeId, Costume> = {
  sweater: { colors: {} }, // in the colors of the look
  raincoat: {
    colors: { k: '#f5c531', K: '#ffe27a', d: '#cf9420', p: '#3f5f96', q: '#2d4673', w: '#e0564a', v: '#ae3a37', x: '#7a5216' },
    hood: true,
    hat: hood([], [], []),
    front: { down: part(0, 0, '..dd..', '..xd..', '..dd..', '..xd..') },
  },
  ranger: {
    colors: { k: '#5f8a45', K: '#86b05c', d: '#3f6334', p: '#7a5638', q: '#5a3e2a', w: '#5a3e2a', v: '#432d1f', x: '#9cc466', y: '#8b6646', z: '#e0ae48', r: '#d2553f' },
    hood: true,
    hat: hood(['........xx..', '.......xxd..'], ['..xx........', '..dxx.......'], ['....xx......', '....dxx.....']),
    front: { down: part(0, 0, '.y..y.', '..yy..', 'yyzzyy', '......'), right: part(0, 2, 'yyyyyy'), up: part(0, 2, 'yyyyyy') },
    back: { up: part(1, 0, 'x.r.', 'yyyy', 'yyyy', 'yyyy'), right: part(-2, 0, 'xr.', 'yyy', 'yyy', 'yyy') }, // a quiver
  },
  chef: {
    colors: { k: '#f4f1ea', K: '#ffffff', d: '#c9c5c4', p: '#5a6480', q: '#434b63', w: '#3a3440', v: '#29242e', x: '#e0564a', y: '#8c8791' },
    hat: {
      down: part(0, -5, '...KKK.KKk..', '.KKkkkKkkkk.', '.Kkkkkkkkkd.', '.kkkdkkdkkd.', '..kkdkkdkd..', '..kkkkkkkd..', '.kkkkkkkkkd.', '.dddddddddd.'),
      up: part(0, -5, '...KKK.KKk..', '.KKkkkKkkkk.', '.Kkkkkkkkkd.', '.kkkdkkdkkd.', '..kkdkkdkd..', '..kkkkkkkd..', '.kkkkkkkkkd.', '.dddddddddd.'),
      right: part(0, -5, '..KKK.KKk...', '.KkkkKkkkk..', '.Kkkkkkkkd..', '.kkdkkdkkd..', '..kdkkdkd...', '..kkkkkkd...', '.kkkkkkkkkd.', '.dddddddddd.'),
    },
    front: { down: part(0, 0, 'xxxxxx', '.yxxy.', '......', '.y..y.'), right: part(0, 0, '.xxxxx'), up: part(0, 0, 'xxxxxx') },
  },
  santa: {
    colors: { k: '#d8433f', K: '#f0695c', d: '#fff6ea', p: '#c13a3a', q: '#942a30', w: '#3a3038', v: '#28202a', x: '#fff6ea', X: '#ddd0cf', y: '#33262c', z: '#ffd05e', r: '#a52f36' },
    hat: {
      down: part(0, -5, '....kkkk....', '...kKkkkkk..', '..kKkkkkrkk.', '..kkkkkkkrkk', '.kkkkkkkkkrk', '.xxxxxxxxxxx', 'xxxxxxxxxxxx', '.XXXXXXXXXXX'),
      up: part(0, -5, '....kkkk....', '..kkkkkkk...', '.kkrkkkkkk..', 'kkrkkkkkkk..', 'krkkkkkkkkk.', 'xxxxxxxxxxx.', 'xxxxxxxxxxxx', 'XXXXXXXXXXX.'),
      right: part(-1, -5, '.....kkkk....', '...kkkKkkk...', '..kkrkkkkkk..', '.kkrkkkkkkk..', 'xxrkkkkkkkkk.', 'xxxxxxxxxxxx.', 'XXxxxxxxxxxxx', '..XXXXXXXXXX.'),
    },
    front: { down: part(0, 0, '..xx..', '..xx..', 'yyzzyy', '......'), right: part(0, 2, 'yyyyyy'), up: part(0, 2, 'yyyyyy') },
  },
  cat: { // like the cat in the room
    colors: { k: '#efe2cc', K: '#fdf7ea', d: '#d2bfa3', p: '#efe2cc', q: '#d2bfa3', w: '#73543f', v: '#4e392f', u: '#73543f', x: '#f0a898', y: '#fdf7ea' },
    hood: true,
    hat: hood(['.uu......uu.', '.uxu....uxu.', '.uxku..ukxu.'], ['.uu......uu.', '.uuu....uuu.', '.uuku..ukuu.'], ['...uu..uu...', '..uuu.uxu...', '..uukkuxku..']),
    front: { down: part(0, 0, '.yyyy.', '.yyyy.', '.yyyy.', '..yy..') },
    back: { down: part(8, 0, '..u', '..u', '.uu', '.u.', 'u..'), up: part(2, 1, '.....u', '.....u', '....uu', 'u...u.', 'uuuu..'), right: part(-4, 0, 'u...', 'u...', 'uu..', '.uu.', '..uu') },
  },
  dino: {
    colors: { k: '#6fbf5f', K: '#9be07f', d: '#46914c', p: '#6fbf5f', q: '#46914c', w: '#58a653', v: '#3a7d45', x: '#ffd05e', X: '#e59a3c', y: '#e4f3b0' },
    hood: true,
    hat: hood(['.....xx.....', '..KK.xX.KK..'], ['.....xx.....', '..kk.xX.kk..'], ['..x...x.....', '.xxX.xxXKK..']),
    front: { down: part(0, 0, '.yyyy.', '.yyyy.', '.yyyy.', '.yyyy.') },
    back: { down: part(7, 3, '...', '.kk', 'kkd'), up: part(1, 0, '.xX.', '.xX.', '.xX.', 'kxXk', 'kxXd', 'kkkd', '.kd.'), right: part(-5, 0, '...xX', '.....', '..xXk', 'xXkkk', 'kkkkk', '.dddd') },
  },
  wizard: {
    colors: { k: '#5a4bb0', K: '#7c6bd6', d: '#43368a', p: '#5a4bb0', q: '#43368a', w: '#8d5a34', v: '#6d4429', x: '#ffd86b', y: '#c9973a' },
    hat: {
      down: part(-1, -6, '........kk....', '......kkkd....', '.....Kkkd.....', '....Kkkkkd....', '....Kkxkkd....', '...Kkxxxkkd...', '...kkkxkkkd...', '..xxxxxxxxxy..', 'KkkkkkkkkkkkkK', '.dddddddddddd.'),
      up: part(-1, -6, '....kk........', '....Kkkk......', '.....Kkkd.....', '....Kkkkkd....', '....Kkkkkd....', '...Kkkkkkkd...', '...kkkkkkkd...', '..xxxxxxxxxy..', 'KkkkkkkkkkkkkK', '.dddddddddddd.'),
      right: part(-1, -6, '..kk..........', '..kkkk........', '....Kkkd......', '....Kkkkd.....', '....Kkxkkd....', '...Kkxxxkkd...', '...kkkxkkkd...', '..xxxxxxxxxy..', 'KkkkkkkkkkkkkK', '.dddddddddddd.'),
    },
    front: { down: part(0, 0, '......', '......', '......', 'xxyxxx'), right: part(0, 3, 'xxxxxx'), up: part(0, 3, 'xxxxxx') },
    long: true,
  },
  astronaut: {
    colors: { k: '#e9edf4', K: '#ffffff', d: '#b3bccd', p: '#e9edf4', q: '#b3bccd', w: '#5f7fc0', v: '#46609a', x: '#ef7d4a', y: '#5fd0c8', z: '#8a95ab', g: '#c9f0ff' },
    hood: true,
    hat: {
      down: part(-1, -3, '....kkkkkk....', '..kKKkkkkkkk..', '.kKkkkkkkkkkd.', '.kkkzzzzzzkkd.', 'kkzz......zzkd', 'kkz........zkd', 'xkz.g......zkx', 'xkz........zkx', 'xkz........zkx', 'kkz........zkd', 'kkz........zkd', '.kkz......zkd.', '..kkzzzzzzkd..'),
      up: part(-1, -3, '....kkkkkk....', '..kKKkkkkkkk..', '.kKkkkkkkkkkd.', '.kkkkkkkkkkkd.', 'kkkkkkkkkkkkkd', 'kkkkkkkkkkkkkd', 'xkkkkkkkkkkkkx', 'xkkkkkkkkkkkkx', 'xkkkkkkkkkkkkx', 'kkkkkkkkkkkkkd', 'kkkkkkkkkkkkkd', '.kkkkkkkkkkkd.', '..ddddddddddd.'),
      right: part(-1, -3, '....kkkkkk....', '..kKKkkkkkkk..', '.kKkkkkkkkkkd.', '.kkkkkkkzzzzk.', 'kkkkkkkz.....z', 'kkkkkkz......z', 'kkkxxkz.....gz', 'kkkxxkz......z', 'kkkxxkz......z', 'kkkkkkz......z', 'kkkkkkz......z', '.kkkkkkz....z.', '..dddddzzzzz..'),
    },
    front: { down: part(0, 0, '......', '.zzzz.', '.zxyz.', '......') },
    back: { up: part(0, 0, 'dzzzzd', 'zkkkkz', 'zkxxkz', 'zkkkkz', 'dzzzzd'), right: part(-3, 0, '.zzz', 'zkkz', 'zkkz', 'zkkz', '.zzz') },
  },
  royal: {
    colors: { k: '#3d5aa8', K: '#5c7ccd', d: '#e0ab3f', p: '#f1e8dc', q: '#cfc2b6', w: '#6b4030', v: '#4e2e25', x: '#ffd05e', X: '#d9953a', r: '#e0485a', y: '#c8374a', Y: '#94263d', W: '#fff6ea', S: '#4a3d48', B: '#62c7ea' },
    hat: {
      down: part(0, -3, '.x...xx...x.', '.xx.xxxx.xx.', '.xxxxxxxxxx.', '.xBxxrrxxBx.', '.XXXXXXXXXX.'),
      up: part(0, -3, '.x...xx...x.', '.xx.xxxx.xx.', '.xxxxxxxxxx.', '.xBxxrrxxBx.', '.XXXXXXXXXX.'),
      right: part(0, -3, '.x...xx...x.', '.xx.xxxx.xx.', '.xxxxxxxxxx.', '.xrxxBBxxrx.', '.XXXXXXXXXX.'),
    },
    front: { down: part(0, 0, 'WSWWSW', '..xx..', '..xx..', '......'), right: part(0, 0, 'WSWWSW') },
    back: {
      down: part(-2, 1, 'y........y', 'y........y', 'yy......yy', 'yy......yy', 'yy......yy', 'WS......SW'),
      up: part(-1, 0, 'WSWWSWWS', 'yyyYyyyy', 'yyyYyyYy', 'yyyYyyYy', 'yyyYyyYy', 'yyyYyyYy', 'WSWWSWWS'),
      right: part(-3, 0, '..WW', '.yyy', '.yyY', 'yyyY', 'yyYy', 'yyYy', 'WSWW'),
    },
  },
};
