import { describe, expect, it } from 'vitest';
import { CAT, CAT_ACTIVITIES, COLORS, Pet, WORLD_H, WORLD_W, newMind, recallMind, walkable, type Around } from './index';
import { FEELING_NAMES } from './room/pets/mind/feelings';
import { NEED_NAMES } from './room/pets/mind/needs';
import { TRAITS, bornWith } from './room/pets/mind/traits';

// The same "random" numbers in every run.
function numbers(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
const AROUND: Around = {
  hero: { col: 7, row: 7, dir: 'down', moving: false }, sunny: true, dark: 0, music: false, lamp: false, gloomy: 0.2, storm: 0, room: 'a',
};

// Lives through some hours of days and nights, music, storms and someone who walks around, and checks every frame.
function live(seed: number, hours: number) {
  const random = numbers(seed), cat = new Pet(CAT, random), hero = { ...AROUND.hero };
  const did: Record<string, number> = {}, poses = new Set<string>(), at: Record<string, number> = {};
  let last = { x: 0, y: 0 }, before = '', sameFor = 0;
  for (let now = 0; now < hours * 3_600_000; now += 50) {
    const hour = now / 3_600_000, dark = hour % 2 > 1 ? 1 : 0;
    hero.moving = false;
    if (random() < 0.005) {
      const col = hero.col + Math.floor(random() * 3) - 1, row = hero.row + Math.floor(random() * 3) - 1;
      if (walkable(col, row)) Object.assign(hero, { col, row, moving: true });
    }
    cat.update(now, { ...AROUND, hero, dark, sunny: !dark, lamp: dark > 0, music: hour % 0.7 > 0.4, storm: hour % 1.9 > 1.7 ? 1 : 0 }, false);
    const v = cat.view(now), far = now ? Math.hypot(v.x - last.x, v.y - last.y) : 0;
    if (far > 14 || !(v.x > 5 && v.x < WORLD_W - 5 && v.y > 10 && v.y < WORLD_H) || !walkable(...cat.tile)) {
      expect.fail(`${cat.doing} at ${now}: ${JSON.stringify(v)}, ${far} from the last place`);
    }
    const doing = `${cat.doing} ${v.pose} ${v.x} ${v.y}`;
    sameFor = doing === before ? sameFor + 50 : 0;
    if (sameFor > 700_000) expect.fail(`stuck: ${doing}`);
    const { hunger, thirst, fatigue } = cat.mind.state.needs;
    if (hunger > 0.995 || thirst > 0.995 || fatigue > 0.995) expect.fail(`in need at ${now}: ${JSON.stringify(cat.mind.state.needs)}`);
    before = doing;
    last = v;
    poses.add(v.pose);
    did[cat.doing] = (did[cat.doing] ?? 0) + 1;
    const place = cat.placeName ?? '';
    at[place] = (at[place] ?? 0) + 1;
  }
  return { cat, did, poses, at };
}

describe('cat', () => {
  it('lives for hours without leaving the room, getting stuck or starving, and no two are alike', () => {
    const lives = [11, 22, 33, 44, 55].map(seed => live(seed, 2.5));
    const seen = new Set(lives.flatMap(l => Object.keys(l.did))), poses = new Set(lives.flatMap(l => [...l.poses]));
    expect([...seen].sort()).toEqual([...CAT_ACTIVITIES, 'aside'].sort());
    expect([...poses].sort()).toEqual(['crouch', 'eat', 'jump', 'loaf', 'sit', 'sleep', 'stretch', 'walk', 'wash', 'watch']);
    for (const { cat } of lives) for (const name of [...FEELING_NAMES, ...NEED_NAMES, 'trust'] as const) {
      const value = cat.mind.read(name);
      if (!(value >= 0 && value <= 1)) expect.fail(`${name} is ${value}`);
    }
    // How differently two of them spend their time, from 0 to 1.
    const differ = (a: Record<string, number>, b: Record<string, number>) => {
      const all = (o: Record<string, number>) => Object.values(o).reduce((x, y) => x + y, 0);
      return [...new Set([...Object.keys(a), ...Object.keys(b)])].reduce((sum, k) => sum + Math.abs((a[k] ?? 0) / all(a) - (b[k] ?? 0) / all(b)), 0) / 2;
    };
    lives.forEach((a, i) => lives.slice(i + 1).forEach(b => {
      expect(differ(a.did, b.did) + differ(a.at, b.at)).toBeGreaterThan(0.15);
    }));
  }, 60_000);
  it('is born with traits that vary, and of which none follows from another', () => {
    const born = Array.from({ length: 400 }, (_, i) => bornWith(numbers(i * 7919 + 1)));
    const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    for (const a of TRAITS) {
      const x = born.map(t => t[a]), mx = mean(x), sx = Math.sqrt(mean(x.map(v => (v - mx) ** 2)));
      expect(sx).toBeGreaterThan(0.12);
      for (const b of TRAITS) if (a !== b) {
        const y = born.map(t => t[b]), my = mean(y), sy = Math.sqrt(mean(y.map(v => (v - my) ** 2)));
        expect(Math.abs(mean(x.map((v, i) => (v - mx) * (y[i] - my))) / sx / sy)).toBeLessThan(0.85);
      }
    }
  });
  it('is the same cat after saving, and lives on while the app is closed', () => {
    const { cat } = live(5, 0.3), saved = JSON.parse(JSON.stringify(cat.mind.state));
    expect(recallMind(saved, numbers(1))).toEqual(saved);
    // Saved by a version that didn't have everything, or not a mind at all.
    delete saved.feelings.wonder;
    saved.needs.hunger = 'x';
    const recalled = recallMind(saved, numbers(1));
    expect(recalled.traits).toEqual(cat.mind.state.traits);
    expect(Number.isFinite(recalled.feelings.wonder) && Number.isFinite(recalled.needs.hunger)).toBe(true);
    for (const junk of [null, 3, 'x', [], { places: 4, habits: { nap: null } }]) {
      expect(Object.keys(recallMind(junk, numbers(2)))).toEqual(Object.keys(newMind(numbers(2))));
    }
    const back = new Pet(CAT, numbers(3), recalled);
    back.mind.away(60 * 24 * 14, 0.5);
    for (const need of NEED_NAMES) expect(back.mind.read(need)).toBeLessThan(0.99);
  });
  it('makes room when you walk onto its tile', () => {
    const cat = new Pet(CAT, numbers(5));
    let now = 0;
    const onFloor = () => !cat.perch && cat.view(now).pose !== 'walk' && cat.view(now).pose !== 'jump';
    do cat.update(now += 16, AROUND, false); while (!onFloor() && now < 3_600_000);
    expect(onFloor()).toBe(true);
    const around = { ...AROUND, hero: { ...AROUND.hero, col: cat.tile[0], row: cat.tile[1], moving: true } };
    for (const end = now + 1000; now < end; now += 16) cat.update(now, around, false);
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
    for (const pose of ['sit', 'wash', 'sleep', 'loaf', 'watch', 'stretch', 'crouch', 'eat', 'walk', 'jump'] as const) {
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
