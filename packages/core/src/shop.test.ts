import { describe, expect, it } from 'vitest';
import { GIFT_ART, giftOf, isComplete, soldOf, PIECES, SUITES, THEMES, GROUP_ART, SHOP_GROUPS, dressed, itemsOf, paintPiece, COLORS, COSTUMES, DEFAULT_LOOK, HAIR, LOOK_COLORS, setLook, FLOOR_PAINT, KIND_ART, MAT_H, MAT_PAINT, MAT_W, PAINT_POT, SHOP, SHOP_KINDS, TEST_COINS, VIEW_H, VIEW_PAINT, VIEW_W, WALL_PAINT, buyItem, emptyData, heroSprite, inUse, owns, paintOutside, placeItem, skyAt, upgrade } from './index';

const PLAIN = { bed: 'classic', books: 'classic', board: 'classic', desk: 'classic', fridge: 'classic', music: 'classic' } as const;
const brick = SHOP.find(i => i.id === 'brick')!;
const lavender = SHOP.find(i => i.id === 'lavender')!;

it('has whole pictures for every kind', () => {
  for (const { rows, colors } of [...SHOP_KINDS.map(k => KIND_ART[k.kind]), PAINT_POT, GIFT_ART, ...Object.values(GROUP_ART)]) {
    expect(new Set(rows.map(r => r.length)).size, rows.join('\n')).toBe(1);
    for (const letter of rows.join('').replaceAll('.', '')) expect(colors).toHaveProperty(letter);
  }
});

describe('shop', () => {
  it('has every kind in one tab', () => {
    expect(SHOP_GROUPS.flatMap(g => g.parts).sort()).toEqual(['look', ...SHOP_KINDS.map(k => k.kind)].sort());
  });
  it('takes the price once and puts the item in the room', () => {
    const d = buyItem(emptyData(), brick);
    expect(d.coins).toBe(TEST_COINS - brick.price);
    expect(owns(d, brick) && inUse(d, brick)).toBe(true);
    expect(buyItem(d, brick)).toBe(d);
  });
  it('sells nothing you cannot pay, and places nothing you do not own', () => {
    const poor = { ...emptyData(), coins: brick.price - 1 };
    expect(buyItem(poor, brick)).toBe(poor);
    expect(placeItem(poor, brick)).toBe(poor);
    expect(buyItem({ ...poor, coins: brick.price }, brick).coins).toBe(0);
  });
  it('switches between owned items for free', () => {
    const bought = buyItem(emptyData(), brick);
    const d = placeItem(bought, lavender);
    expect(d.room).toEqual({ wall: 'lavender', floor: 'oak', outside: 'rural', clock: 'digital', mat: 'classic', ...PLAIN, costume: 'sweater' });
    expect(placeItem(d, brick)).toEqual(bought);
  });
  it('gives data from before the shop its coins, and replaces unknown decorations', () => {
    expect(upgrade({ books: [] })).toMatchObject({ coins: TEST_COINS, owned: [], room: { wall: 'lavender', floor: 'oak', outside: 'rural', clock: 'digital', mat: 'classic', ...PLAIN, costume: 'sweater' } });
    expect(upgrade({ coins: 0 }).coins).toBe(0);
    expect(upgrade({ room: { wall: 'gone', floor: 'tiles' } as never }).room).toEqual({ wall: 'lavender', floor: 'tiles', outside: 'rural', clock: 'digital', mat: 'classic', ...PLAIN, costume: 'sweater' });
  });
  it('fills exactly the area of each wall and floor', () => {
    for (const [paint, h] of [...Object.values(WALL_PAINT).map(p => [p, 48] as const), ...Object.values(FLOOR_PAINT).map(p => [p, 128] as const)]) {
      const seen = new Set<number>();
      paint((_, x, y, w, height) => {
        expect(x >= 0 && y >= 0 && x + w <= 240 && y + height <= h && w > 0 && height > 0).toBe(true);
        for (let py = y; py < y + height; py++) for (let px = x; px < x + w; px++) seen.add(py * 240 + px);
      }, 240, h);
      expect(seen.size).toBe(240 * h);
    }
  });
  it('keeps every view inside the window, by day and at night', () => {
    for (const id of Object.keys(VIEW_PAINT) as (keyof typeof VIEW_PAINT)[]) for (const hour of [12, 18, 23]) {
      const date = new Date(2026, 11, 25, hour);
      for (let now = 0; now < 60_000; now += 1700) paintOutside((color, x, y, w, h) => {
        if (!/^(#[0-9a-f]{6}|rgba\([\d,.]+\))$/.test(color)
          || ![x, y, w, h].every(Number.isInteger) || x < 0 || y < 0 || w < 1 || h < 1 || x + w > VIEW_W || y + h > VIEW_H) {
          throw new Error(`${id} ${hour}:00, ${now}: ${color} ${x},${y} ${w}x${h}`);
        }
      }, id, skyAt(date), now);
    }
  });
  it('has every costume whole, from all sides and in every step, and none of it cut off', () => {
    for (const id of Object.keys(COSTUMES) as (keyof typeof COSTUMES)[]) {
      expect(SHOP.some(i => i.kind === 'costume' && i.id === id)).toBe(true);
      for (const { rows } of [COSTUMES[id].hat, COSTUMES[id].front, COSTUMES[id].back].flatMap(parts => Object.values(parts ?? {}))) {
        expect(new Set(rows.map(r => r.length)).size, `${id}\n${rows.join('\n')}`).toBe(1);
      }
      for (const dir of ['up', 'down', 'left', 'right'] as const) for (let frame = 0; frame <= 8; frame++) {
        const rows = heroSprite(emptyData().look, id, dir, frame, 0, false), edge = [rows[0], ...rows.map(r => r[0] + r[r.length - 1])].join('');
        for (const row of rows) expect(row.length === 20 && [...row].every(ch => ch === '.' || ch in COLORS), `${id} ${dir} ${frame}`).toBe(true);
        expect(edge, `${id} ${dir} ${frame}`).toMatch(/^[.o]*$/);
      }
    }
  });
  it('has one thing of every kind in each theme, each theme dearer than the one before', () => {
    const totals = THEMES.map(({ id }) => {
      for (const { kind } of SHOP_KINDS) expect(SHOP.filter(i => i.theme === id && i.kind === kind)).toHaveLength(1);
      const bought = soldOf(id).reduce(buyItem, { ...emptyData(), coins: 99_999 }), all = placeItem(bought, giftOf(id));
      expect(all.room).toEqual(dressed(emptyData().room, itemsOf(id)));
      expect(upgrade(all)).toEqual(all);
      return 99_999 - all.coins;
    });
    expect(totals).toEqual([...totals].sort((a, b) => a - b));
    for (const { kind } of SHOP_KINDS) {
      const prices = THEMES.map(t => SHOP.find(i => i.theme === t.id && i.kind === kind)!.price);
      expect(prices, kind).toEqual([...prices].sort((a, b) => a - b));
    }
    expect(upgrade({ room: { ...emptyData().room, bed: 'lava' } as never }).room.bed).toBe('classic');
  });
  it('gives the costume of a theme for all the rest of it, and never sells it', () => {
    for (const { id } of THEMES) {
      const gift = giftOf(id), sold = soldOf(id), rich = { ...emptyData(), coins: 99_999 };
      expect(gift.kind).toBe('costume');
      expect(sold).toHaveLength(SHOP_KINDS.length - 1);
      expect(buyItem(rich, gift)).toBe(rich);
      const almost = sold.slice(1).reduce(buyItem, rich);
      expect(owns(almost, gift)).toBe(false);
      expect(placeItem(almost, gift)).toBe(almost);
      const whole = buyItem(almost, sold[0]);
      expect(owns(whole, gift) && isComplete(whole, id)).toBe(true);
      expect(whole.owned.filter(o => o === `costume:${gift.id}`)).toHaveLength(1);
      expect(whole.room.costume).toBe('sweater'); // it is put on only when asked
      // Bought when it was for sale, or the last two things on two devices.
      expect(owns({ ...rich, owned: [`costume:${gift.id}`] }, gift)).toBe(true);
      expect(owns({ ...rich, owned: sold.map(i => `${i.kind}:${i.id}`) }, gift)).toBe(true);
    }
  });
  it('draws all furniture in whole pixels', () => {
    for (const id of Object.keys(SUITES) as (keyof typeof SUITES)[]) for (const kind of Object.keys(PIECES) as (keyof typeof PIECES)[]) {
      const { w, h } = PIECES[kind];
      paintPiece((color, x, y, pw, ph) => {
        if (!/^(#[0-9a-f]{6}|rgba\([\d,.]+\))$/.test(color) || ![x, y, pw, ph].every(Number.isInteger) || pw < 1 || ph < 1 || x < 0 || y < 0 || x + pw > w || y + ph > h) {
          throw new Error(`${id} ${kind}: ${color} ${x},${y} ${pw}x${ph}`);
        }
      }, kind, { ...emptyData().room, [kind]: id });
    }
  });
  it('has every hair whole, with every costume, and none of it cut off', () => {
    for (const hair of Object.keys(HAIR) as (keyof typeof HAIR)[]) {
      for (const { over, behind } of [HAIR[hair].down, HAIR[hair].up, HAIR[hair].right]) for (const lock of [over, behind]) {
        expect(new Set(lock?.rows.map(r => r.length)).size, `${hair}\n${lock?.rows.join('\n')}`).toBeLessThan(2);
      }
      for (const id of Object.keys(COSTUMES) as (keyof typeof COSTUMES)[]) for (const dir of ['up', 'down', 'left', 'right'] as const) for (const frame of [0, 1, 3, 6]) {
        const rows = heroSprite({ ...DEFAULT_LOOK, hair }, id, dir, frame, 0, false), edge = [rows[0], ...rows.map(r => r[0] + r[r.length - 1])].join('');
        if (!/^[.o]*$/.test(edge) || rows.some(row => row.length !== 20 || [...row].some(ch => ch !== '.' && !(ch in COLORS)))) throw new Error(`${hair} ${id} ${dir} ${frame}`);
      }
    }
  });
  it('changes the look for free, and takes off only what hides it', () => {
    const dino = { ...emptyData(), room: { ...emptyData().room, costume: 'dino' as const } };
    expect(setLook(dino, 'skin', 'tan')).toMatchObject({ coins: TEST_COINS, look: { ...DEFAULT_LOOK, skin: 'tan' }, room: { costume: 'dino' } });
    expect(setLook(dino, 'hair', 'long').room.costume).toBe('sweater');
    expect(setLook(dino, 'top', 'red').room.costume).toBe('sweater');
    expect(setLook({ ...dino, room: { ...dino.room, costume: 'chef' } }, 'hair', 'long').room.costume).toBe('chef');
    expect(upgrade({ look: { hair: 'toString', skin: 'plaid', pants: 'denim' } as never }).look).toEqual({ ...DEFAULT_LOOK, pants: 'denim' });
    for (const colors of Object.values(LOOK_COLORS)) for (const c of colors) for (const color of Object.values(c.colors)) expect(color).toMatch(/^#[0-9a-f]{6}$/);
  });
  it('keeps every mat inside its area', () => {
    for (const paint of Object.values(MAT_PAINT)) paint((color, x, y, w, h) => {
      expect(color).toMatch(/^#[0-9a-f]{6}$/);
      expect([x, y, w, h].every(Number.isInteger) && x >= 0 && y >= 0 && w > 0 && h > 0 && x + w <= MAT_W && y + h <= MAT_H).toBe(true);
    });
  });
});
