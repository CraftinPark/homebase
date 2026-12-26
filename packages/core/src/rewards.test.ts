import { describe, expect, it } from 'vitest';
import { SHOP, TITLES, buyItem, coinsOf, earn, emptyData, hasGift, levelOf, newSync, openGift, pending, receive, sent, titleAt, upgrade, xpOf } from './index';

describe('rewards', () => {
  it('gives one gift each day', () => {
    let data = emptyData();
    const before = coinsOf(data);
    data = openGift(openGift(data, '2026-12-26'), '2026-12-26');
    expect([coinsOf(data) - before, xpOf(data)]).toEqual([25, 10]);
    expect(hasGift(data, '2026-12-26')).toBe(false);
    expect(hasGift(data, '2026-12-25')).toBe(false);
    expect(hasGift(data, '2026-12-27')).toBe(true);
    expect(coinsOf(openGift(data, '2027-01-01')) - before).toBe(50);
  });
  it('spends earned coins, and never XP', () => {
    const brick = SHOP.find(i => i.kind === 'wall' && i.id === 'brick')!;
    const poor = { ...emptyData(), coins: 0 };
    expect(buyItem(poor, brick)).toBe(poor);
    const rich = buyItem(earn(poor, { id: 'a', coins: 260, xp: 5 }), brick);
    expect([coinsOf(rich), xpOf(rich), rich.room.wall]).toEqual([10, 5, 'brick']);
  });
  it('counts a gift once when two devices open it before they sync, and keeps what was spent', () => {
    const brick = SHOP.find(i => i.kind === 'wall' && i.id === 'brick')!;
    const server = new Map<string, string | null>();
    const sync = (d: { data: ReturnType<typeof emptyData>; state: ReturnType<typeof newSync> }) => {
      const got = receive(d.data, d.state, [...server].map(([key, text]) => ({ key, text })));
      const changes = pending(got.data, got.state);
      for (const c of changes) server.set(c.key, c.text);
      return { data: got.data, state: sent(got.state, changes) };
    };
    let mac = sync({ data: emptyData(), state: newSync('me') }), phone = sync({ data: emptyData(), state: newSync('me') });
    mac = sync({ ...mac, data: buyItem(openGift(mac.data, '2026-12-26'), brick) });
    phone = sync({ ...phone, data: openGift(phone.data, '2026-12-26') });
    mac = sync(mac);
    expect([coinsOf(mac.data), coinsOf(phone.data)]).toEqual([775, 775]);
  });
  it('takes a little more XP for each level, and gives titles', () => {
    expect(levelOf(0)).toEqual({ level: 1, into: 0, needed: 50 });
    expect(levelOf(49).level).toBe(1);
    expect(levelOf(50)).toEqual({ level: 2, into: 0, needed: 75 });
    expect(levelOf(130)).toEqual({ level: 3, into: 5, needed: 100 });
    expect(titleAt(1)).toBe('Newcomer');
    expect(titleAt(3)).toBe('Houseguest');
    expect(titleAt(99)).toBe(TITLES[TITLES.length - 1].title);
  });
  it('leaves out broken entries', () => {
    expect(upgrade({ earned: [{ id: 'a', coins: 1, xp: 2 }, { id: 'b' }, null] as never }).earned).toHaveLength(1);
    expect(upgrade({ earned: 'x' as never }).earned).toEqual([]);
  });
});
