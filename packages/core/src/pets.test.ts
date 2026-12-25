import { describe, expect, it } from 'vitest';
import { CAT, CAT_BEHAVIORS, COLORS, Pet, WORLD_H, WORLD_W, walkable, type Around } from './index';

// The same "random" numbers in every run.
function numbers(seed: number) {
  return () => {
    seed = (seed * 1103515245 + 12345) % 2147483648;
    return seed / 2147483648;
  };
}
const AROUND: Around = { hero: { col: 7, row: 7, dir: 'down', moving: false }, sunny: true, dark: 0, music: false, lamp: false };

describe('cat', () => {
  it('lives in the room for hours without leaving it, jumping around or getting stuck', () => {
    const seen = new Set<string>(), poses = new Set<string>();
    for (let seed = 1; seed <= 4; seed++) {
      const random = numbers(seed), cat = new Pet(CAT, random);
      const around = { ...AROUND, hero: { ...AROUND.hero }, dark: seed % 2, sunny: seed % 2 === 0, lamp: true };
      let last = { x: 0, y: 0 }, sameFor = 0, before = '';
      for (let now = 0; now < 3_600_000; now += 33) {
        // You walk now and then, also onto the cat.
        if (random() < 0.005) {
          const { hero } = around, col = hero.col + Math.floor(random() * 3) - 1, row = hero.row + Math.floor(random() * 3) - 1;
          if (walkable(col, row)) Object.assign(hero, { col, row });
        }
        cat.update(now, around, false);
        const v = cat.view(now);
        const far = now ? Math.hypot(v.x - last.x, v.y - last.y) : 0;
        if (far > 9 || !(v.x > 5 && v.x < WORLD_W - 5 && v.y > 10 && v.y < WORLD_H) || !walkable(...cat.tile)) {
          expect.fail(`${cat.doing} at ${now}: ${JSON.stringify(v)}, ${far} from the last place`);
        }
        const doing = `${cat.doing} ${v.pose} ${v.x} ${v.y}`;
        sameFor = doing === before ? sameFor + 33 : 0;
        if (sameFor > 70_000) expect.fail(`stuck: ${doing}`);
        before = doing;
        last = v;
        seen.add(cat.doing);
        poses.add(v.pose);
      }
    }
    expect([...seen].sort()).toEqual([...CAT_BEHAVIORS, 'aside'].sort());
    expect([...poses].sort()).toEqual(['crouch', 'jump', 'loaf', 'sit', 'sleep', 'stretch', 'walk', 'wash', 'watch']);
  });
  it('makes room when you walk onto its tile', () => {
    const cat = new Pet(CAT, numbers(5));
    cat.update(0, AROUND, false);
    for (let now = 0; now < 5000 && cat.view(now).pose === 'walk'; now += 16) cat.update(now, AROUND, false);
    const around = { ...AROUND, hero: { ...AROUND.hero, col: cat.tile[0], row: cat.tile[1], moving: true } };
    for (let now = 5000; now < 6000; now += 16) cat.update(now, around, false);
    expect(cat.tile).not.toEqual([around.hero.col, around.hero.row]);
  });
  it('sleeps still on the bed for calm', () => {
    const cat = new Pet(CAT, numbers(1)), pixels: unknown[] = [];
    for (const now of [0, 5000, 60_000]) {
      cat.update(now, AROUND, true);
      expect(cat.view(now).pose).toBe('sleep');
      cat.figure(now, Math.round).paint({ rect: () => {}, sprite: (image, x, y) => pixels.push([image, x, y]) });
    }
    expect(pixels[1]).toEqual(pixels[0]);
    expect(pixels[2]).toEqual(pixels[0]);
  });
  it('has a picture with known colors for every pose', () => {
    for (const pose of ['sit', 'wash', 'sleep', 'loaf', 'watch', 'stretch', 'crouch', 'walk', 'jump'] as const) {
      for (const dir of ['up', 'down', 'left', 'right'] as const) for (const look of ['up', 'down', 'left', 'right'] as const) {
        for (let time = 0; time < 6000; time += 130) {
          CAT.paint({ rect: () => {}, sprite: image => {
            for (const row of image) if (row.length !== 22 || [...row].some(ch => ch !== '.' && !(ch in COLORS))) expect.fail(`${pose} ${dir}: ${row}`);
          } }, { x: 0, y: 0, base: 0, pose, dir, look, time, stride: (time / 800) % 1 });
        }
      }
    }
  });
});
