import { describe, expect, it } from 'vitest';
import { CAT, CAT_ACTIVITIES, COLORS, Pet, WORLD_H, WORLD_W, SPACE, distance, newMind, recallMind, type Around } from './index';
import { FEELING_NAMES } from './room/pets/mind/feelings';
import { NEED_NAMES } from './room/pets/mind/needs';
import { Gaze } from './room/pets/gaze';
import { quirksOf } from './room/pets/mind/quirks';
import { TRAITS, bornWith } from './room/pets/mind/traits';

// The same "random" numbers in every run.
function numbers(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}
const AROUND: Around = {
  hero: { x: 120, y: 125, dir: 'down', moving: false }, sunny: true, dark: 0, music: false, lamp: false, gloomy: 0.2, storm: 0, room: 'a', clock: 0.5,
};

// Lives through some hours of days and nights, music, storms and someone who walks around, and checks it all the time.
function live(seed: number, hours: number) {
  const random = numbers(seed), cat = new Pet(CAT, random), hero = { ...AROUND.hero };
  const did: Record<string, number> = {}, poses = new Set<string>(), at: Record<string, number> = {}, high: number[] = [], quiet = { ms: 0, moves: 0 }, lively = { ms: 0, moves: 0 };
  let last = cat.at, before = '', sameSince = 0, movedAt = 0, moving = false, still = 0, step = 50;
  for (let now = 0; now < hours * 3_600_000; now += step) {
    const hour = now / 3_600_000, dark = hour % 24 > 12 ? 1 : 0;
    hero.moving = false;
    if (random() < step / 600_000) {
      const to = { x: hero.x + random() * 80 - 40, y: hero.y + random() * 80 - 40 };
      if (SPACE.isFree(to, CAT.body)) Object.assign(hero, to, { moving: true });
    }
    cat.update(now, { ...AROUND, hero, dark, sunny: !dark, lamp: dark > 0, music: hour % 5 > 4, storm: hour % 9 > 8.5 ? 1 : 0, clock: hour % 24 / 24 }, false);
    const v = cat.view(now), far = now ? Math.hypot(v.x - last.x, v.y - last.y) : 0;
    if (far > 14 || !(v.x > 5 && v.x < WORLD_W - 5 && v.y > 10 && v.y < WORLD_H) || !SPACE.isFree(cat.at, CAT.body)) {
      expect.fail(`${cat.doing} at ${now}: ${JSON.stringify(v)}, ${far} from the last place`);
    }
    const doing = `${cat.doing} ${v.pose} ${v.x} ${v.y}`;
    if (doing !== before) sameSince = now;
    if (now - sameSince > 5 * 3_600_000) expect.fail(`stuck: ${doing}`);
    const { hunger, thirst } = cat.mind.state.needs;
    if (hunger > 0.999 || thirst > 0.999) expect.fail(`in need at ${now}, ${cat.doing}: ${JSON.stringify(cat.mind.state.needs)}`);
    const moves = v.pose === 'walk' || v.pose === 'jump';
    const spell = cat.mind.read('lively') > 0.5 ? lively : quiet;
    if (moves && !moving) {
      spell.moves++;
      if (v.pose === 'jump' && last.y < 25) high.push((now - movedAt) / 60_000);
    }
    if (!moves && moving) movedAt = now;
    moving = moves;
    before = doing;
    last = v;
    poses.add(v.pose);
    // It can't jump far within a second while it sits or sleeps, so there is no need to look at every frame of that.
    step = moves || v.pose === 'crouch' ? 50 : 1000;
    spell.ms += step;
    if (!moves) still += step;
    did[cat.doing] = (did[cat.doing] ?? 0) + step;
    const place = cat.placeName ?? '';
    at[place] = (at[place] ?? 0) + step;
  }
  return { cat, did, poses, at, high, quiet, lively, still: still / hours / 3_600_000 };
}

describe('cat', () => {
  it('lives for days without leaving the room, getting stuck or starving, calmly, and no two are alike', () => {
    const lives = [11, 22, 33, 44, 55, 66, 77, 202].map(seed => live(seed, 20)); // in the last one it gets to step aside, which is rare
    const seen = new Set(lives.flatMap(l => Object.keys(l.did))), poses = new Set(lives.flatMap(l => [...l.poses]));
    expect([...seen].sort()).toEqual([...CAT_ACTIVITIES, 'aside'].sort());
    expect([...poses].sort()).toEqual(['crouch', 'eat', 'jump', 'loaf', 'sit', 'sleep', 'stretch', 'walk', 'wash', 'watch', 'lick', 'roll', 'scratch', 'knead', 'yawn', 'sprawl', 'bat', 'spin'].sort());
    const middle = (list: number[]) => [...list].sort((a, b) => a - b)[Math.floor(list.length / 2)];
    for (const { cat, still, quiet } of lives) {
      expect(still).toBeGreaterThan(0.985);
      expect(quiet.moves / quiet.ms * 3_600_000).toBeLessThan(3); // an hour, for each of them
      for (const name of [...FEELING_NAMES, ...NEED_NAMES, 'trust', 'myHour'] as const) {
        const value = cat.mind.read(name);
        if (!(value >= 0 && value <= 1)) expect.fail(`${name} is ${value}`);
      }
    }
    // Between long quiet times there are spells in which it is up and about.
    const total = (which: 'quiet' | 'lively', what: 'ms' | 'moves') => lives.reduce((sum, l) => sum + l[which][what], 0);
    const perHour = (which: 'quiet' | 'lively') => total(which, 'moves') / total(which, 'ms') * 3_600_000;
    expect(perHour('quiet')).toBeLessThan(2.5);
    expect(perHour('lively')).toBeGreaterThan(8);
    const part = total('lively', 'ms') / (total('lively', 'ms') + total('quiet', 'ms'));
    expect(part).toBeGreaterThan(0.08);
    expect(part).toBeLessThan(0.3);
    // Once up on the bookcase, it stays for a while.
    expect(middle(lives.flatMap(l => l.high))).toBeGreaterThan(8);
    // How differently two of them spend their time, from 0 to 1.
    const differ = (a: Record<string, number>, b: Record<string, number>) => {
      const all = (o: Record<string, number>) => Object.values(o).reduce((x, y) => x + y, 0);
      return [...new Set([...Object.keys(a), ...Object.keys(b)])].reduce((sum, k) => sum + Math.abs((a[k] ?? 0) / all(a) - (b[k] ?? 0) / all(b)), 0) / 2;
    };
    lives.forEach((a, i) => lives.slice(i + 1).forEach(b => {
      expect(differ(a.did, b.did) + differ(a.at, b.at)).toBeGreaterThan(0.15);
    }));
  }, 90_000);
  it('has quirks of its own, for life', () => {
    const all = (seed: number) => CAT_ACTIVITIES.flatMap(name => quirksOf(seed, `to ${name}`, 1.2));
    expect(all(1)).toEqual(all(1));
    expect(all(1)).not.toEqual(all(2));
    const many = Array.from({ length: 200 }, (_, i) => all(i * 7919).length);
    expect(Math.min(...many)).toBeGreaterThan(2);
    expect(new Set(many).size).toBeGreaterThan(5);
  });
  it('is born with traits that vary, and of which none follows from another', () => {
    const born = Array.from({ length: 400 }, (_, i) => bornWith(numbers(i * 7919 + 1)));
    const mean = (list: number[]) => list.reduce((a, b) => a + b, 0) / list.length;
    for (const a of TRAITS) {
      const x = born.map(t => t[a]), mx = mean(x), sx = Math.sqrt(mean(x.map(v => (v - mx) ** 2)));
      expect(sx).toBeGreaterThan(0.12);
      for (const b of TRAITS) if (a !== b) {
        const y = born.map(t => t[b]), my = mean(y), sy = Math.sqrt(mean(y.map(v => (v - my) ** 2)));
        expect(Math.abs(mean(x.map((v, i) => (v - mx) * (y[i] - my))) / sx / sy)).toBeLessThan(0.3);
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
  it('is found settled where it was after a moment, and never in the middle of something', () => {
    const cat = new Pet(CAT, numbers(4)), later = new Pet(CAT, numbers(9), recallMind(cat.mind.state, numbers(9)));
    cat.putBack({ x: 120, y: 90, place: 'sill' });
    later.putBack(JSON.parse(JSON.stringify(cat.where())));
    expect(later.where()).toEqual({ x: 120, y: 90, place: 'sill' });
    for (const junk of [null, 'x', { x: 'a', y: 3 }, { x: 10, y: 50, place: 'shelf' }, { x: -500, y: 90 }]) later.putBack(junk);
    expect(later.where()).toEqual({ x: 120, y: 90, place: 'sill' });
    for (const minutes of [0, 1, 30, 600]) {
      later.wasAway(minutes, 0);
      later.update(1000, AROUND, false);
      expect(['stay', 'sleep']).toContain(later.doing);
      expect(['sit', 'loaf', 'watch', 'sleep']).toContain(later.view(1000).pose);
    }
  });
  it('looks around a lot, in all directions, and each at its own things', () => {
    const seen = [1, 2, 3, 4, 5, 6].map(seed => {
      const cat = new Pet(CAT, numbers(seed * 7919)), at: Record<string, number> = {}, turns = new Set<number>();
      let looks = 0, last = '', awake = 0;
      for (let now = 0; now < 2 * 3_600_000; now += 200) {
        cat.update(now, AROUND, false);
        const { pose, look } = cat.view(now);
        if (pose !== 'sit' && pose !== 'loaf' && pose !== 'watch') continue;
        awake += 200;
        turns.add(look.turn);
        const { looksAt } = cat.gaze;
        at[looksAt] = (at[looksAt] ?? 0) + 200;
        if (looksAt !== last) looks++;
        last = looksAt;
      }
      expect(looks / (awake / 60_000)).toBeGreaterThan(2);
      expect(looks / (awake / 60_000)).toBeLessThan(15);
      expect(turns.size).toBeGreaterThan(8);
      return Object.entries(at).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name]) => name).join();
    });
    expect(new Set(seen).size).toBeGreaterThan(4);
  });
  it('turns its eyes first and then its head to where something is', () => {
    const from = { x: 100, y: 100, z: 8 };
    const after = (at: { x: number; y: number; z: number }, dir: 'up' | 'down', ms: number) => {
      const gaze = new Gaze(() => 0.5);
      gaze.reset(dir);
      gaze.turnTo({ name: 'it', weight: 1, at, ms: 1e6 }, 0);
      for (let now = 0; now <= ms; now += 16) gaze.update(now, from, dir);
      return gaze.look(ms);
    };
    expect(after({ x: 160, y: 100, z: 8 }, 'down', 100)).toMatchObject({ turn: 0, eyes: 1 });
    expect(after({ x: 160, y: 100, z: 8 }, 'down', 2000)).toMatchObject({ turn: 4, tilt: 0, eyes: 0 });
    expect(after({ x: 40, y: 160, z: 8 }, 'down', 2000)).toMatchObject({ turn: 14, tilt: 0 });
    expect(after({ x: 140, y: 60, z: 90 }, 'up', 2000)).toMatchObject({ turn: 6, tilt: 1 });
    expect(after({ x: 100, y: 112, z: 0 }, 'down', 2000)).toMatchObject({ turn: 0, tilt: -1 });
    expect([6, 10]).toContain(after({ x: 100, y: 20, z: 8 }, 'down', 2000).turn); // no further than its neck lets it
  });
  it('makes room when you walk onto it', () => {
    const cat = new Pet(CAT, numbers(5));
    let now = 0;
    const onFloor = () => !cat.perch && cat.view(now).pose !== 'walk' && cat.view(now).pose !== 'jump';
    do cat.update(now += 16, AROUND, false); while (!onFloor() && now < 3_600_000);
    expect(onFloor()).toBe(true);
    const around = { ...AROUND, hero: { ...AROUND.hero, x: cat.at.x + 2, y: cat.at.y - 1, moving: true } };
    for (const end = now + 1000; now < end; now += 16) cat.update(now, around, false);
    expect(distance(cat.at, around.hero)).toBeGreaterThan(9);
  });
  it('lets you walk close by', () => {
    const cat = new Pet(CAT, numbers(5));
    cat.update(0, AROUND, false);
    const { x, y } = cat.at;
    for (let now = 16; now < 1000; now += 16) cat.update(now, { ...AROUND, hero: { ...AROUND.hero, x: x + 7, y, moving: true } }, false);
    expect(cat.at).toEqual({ x, y });
    expect(cat.mind.read('pestered')).toBe(0);
  });
  it('minds being made to move again and again, keeps away from you, and forgets it', () => {
    const after = (times: number) => {
      let near = 0, trust = 0, annoyed = 0, later = 0;
      for (let seed = 1; seed <= 12; seed++) {
        const cat = new Pet(CAT, numbers(seed * 101)), hero = { ...AROUND.hero, x: 140, y: 115 }, around = { ...AROUND, hero };
        for (let i = 0; i < times; i++) cat.mind.disturb();
        for (let now = 0, step = 100; now < 3_600_000; now += step) {
          cat.update(now, around, false);
          step = ['walk', 'jump'].includes(cat.view(now).pose) ? 100 : 1000;
          if (cat.heroDistance() < 50 && !cat.perch) near += step;
        }
        trust += cat.mind.read('trust');
        annoyed += cat.mind.read('irritation');
        cat.mind.away(60 * 12, 0.5);
        later = Math.max(later, cat.mind.read('pestered'));
      }
      return { near, trust, annoyed, later };
    };
    const calm = after(0), once = after(1), often = after(8);
    expect(often.near).toBeLessThan(calm.near * 0.7);
    expect(often.trust).toBeLessThan(calm.trust * 0.95);
    expect(often.annoyed).toBeGreaterThan(calm.annoyed);
    expect(once.trust).toBeGreaterThan(calm.trust * 0.95);
    expect(often.later).toBeLessThan(0.02);
  }, 30_000);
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
    for (const pose of ['sit', 'wash', 'sleep', 'loaf', 'watch', 'stretch', 'crouch', 'eat', 'walk', 'jump', 'lick', 'roll', 'scratch', 'knead', 'yawn', 'sprawl', 'bat', 'spin'] as const) {
      for (const dir of ['up', 'down', 'left', 'right'] as const) for (let turn = 0; turn < 16; turn++) for (const tilt of [-1, 0, 1] as const) {
        for (let time = 0; time < 27_000; time += 1370) {
          const look = { turn, tilt, eyes: ([-1, 0, 1] as const)[time % 3], lids: ([0, 1, 2] as const)[(time + turn) % 3] };
          CAT.paint({ rect: () => {}, sprite: image => {
            for (const row of image) if (row.length !== 25 || [...row].some(ch => ch !== '.' && !(ch in COLORS))) expect.fail(`${pose} ${dir}: ${row}`);
          } }, { x: 0, y: 0, base: 0, pose, dir, look, time, stride: (time / 800) % 1 });
        }
      }
    }
  });
});
