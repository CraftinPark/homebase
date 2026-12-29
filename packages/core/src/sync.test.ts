import { describe, expect, it } from 'vitest';
import {
  SHOP, addSteps, addTodos, askSince, buyItem, finishTodo, deleteBook, deleteTodo, emptyData, logWeight, newSync, noteBook, pending, receive, recordsOf, saveBook, saveFood, sent, setLight, upgrade,
  type Change, type Data, type SyncState,
} from './index';

// A server that keeps the latest text of each record, and when it came.
class Server {
  clock = 0;
  records = new Map<string, { text: string | null; at: number }>();
  take(changes: Change[]) { for (const { key, text } of changes) this.records.set(key, { text, at: ++this.clock }); }
  after = (since: number) => [...this.records].filter(([, r]) => r.at > since).map(([key, { text }]) => ({ key, text }));
}
class Device {
  state: SyncState = newSync('me');
  constructor(readonly server: Server, public data: Data = emptyData()) {}
  sync() {
    ({ data: this.data, state: this.state } = receive(this.data, this.state, this.server.after(askSince(this.state)), this.server.clock));
    const changes = pending(this.data, this.state);
    this.server.take(changes);
    this.state = sent(this.state, changes);
    return changes.length;
  }
}
const book = (title: string) => ({ title, author: '', status: 'reading' as const, finished: '', rating: 0 });
const titles = (d: Device) => d.data.books.map(b => b.title).sort();
const same = (a: Device, b: Device) => expect(Object.fromEntries(recordsOf(a.data))).toEqual(Object.fromEntries(recordsOf(b.data)));

describe('sync', () => {
  it('brings what each device has to the other, once', () => {
    const server = new Server(), mac = new Device(server, saveBook(emptyData(), book('Dune'))), phone = new Device(server, saveBook(emptyData(), book('Emma')));
    mac.sync(); phone.sync(); mac.sync();
    expect(titles(mac)).toEqual(['Dune', 'Emma']);
    same(mac, phone);
    expect(mac.sync() + phone.sync()).toBe(0);
  });
  it('lets a new device take over what the account has, instead of its own empty settings', () => {
    const server = new Server(), mac = new Device(server, buyItem({ ...emptyData(), unit: 'lb' }, SHOP.find(i => i.id === 'brick')!)), phone = new Device(server);
    mac.sync(); phone.sync(); mac.sync();
    expect(phone.data).toMatchObject({ unit: 'lb', coins: 750, owned: ['wall:brick'], room: { wall: 'brick' } });
    same(mac, phone);
  });
  it('keeps to-dos with their steps, in the order of a pasted list', () => {
    const names = Array.from({ length: 30 }, (_, i) => `to-do ${i}`);
    const server = new Server(), mac = new Device(server, addTodos(emptyData(), names.join('\n'))), phone = new Device(server);
    mac.sync(); phone.sync();
    expect(phone.data.todos.map(t => t.title)).toEqual(names);
    phone.data = finishTodo(addSteps(phone.data, phone.data.todos[0].id, 'a step'), phone.data.todos[1].id, '2026-12-26');
    phone.sync(); mac.sync();
    expect(mac.data.todos[0].steps.map(s => s.title)).toEqual(['a step']);
    expect(mac.data.todos[1].finished).toBe('2026-12-26');
    same(mac, phone);
  });
  it('leaves the lights on every device as they were left on the last one', () => {
    const server = new Server(), mac = new Device(server, setLight(setLight(emptyData(), 'lamp', true), 'ceiling', false)), phone = new Device(server);
    mac.sync(); phone.sync();
    expect(phone.data.lights).toEqual({ ceiling: false, lamp: true });
    phone.data = setLight(phone.data, 'lamp', false);
    phone.sync(); mac.sync();
    expect(mac.data.lights).toEqual({ ceiling: false, lamp: false });
    mac.data = upgrade(JSON.parse(JSON.stringify(mac.data))); // a reload
    expect(mac.sync() + phone.sync()).toBe(0);
    expect(upgrade({ lights: { lamp: 'yes', disco: true } as never }).lights).toEqual({});
  });
  it('deletes on all devices, and does not bring things back', () => {
    const server = new Server(), mac = new Device(server, saveBook(emptyData(), book('Dune'))), phone = new Device(server);
    mac.sync(); phone.sync();
    phone.data = deleteBook(phone.data, phone.data.books[0].id);
    phone.sync(); mac.sync(); phone.sync();
    expect([titles(mac), titles(phone)]).toEqual([[], []]);
  });
  it('keeps changes to different things made offline, and one of two for the same thing', () => {
    const server = new Server(), mac = new Device(server, saveBook(saveBook(emptyData(), book('Dune')), book('Emma'))), phone = new Device(server);
    mac.sync(); phone.sync();
    const [dune, emma] = ['Dune', 'Emma'].map(t => mac.data.books.find(b => b.title === t)!.id);
    mac.data = noteBook(noteBook(mac.data, dune, 'sand'), emma, 'from the mac');
    phone.data = logWeight(noteBook(phone.data, emma, 'from the phone'), '2026-12-25', 70);
    mac.sync(); phone.sync(); mac.sync();
    same(mac, phone);
    expect(mac.data.books.find(b => b.id === dune)!.notes).toBe('sand');
    expect(mac.data.books.find(b => b.id === emma)!.notes).toBe('from the phone');
    expect(mac.data.weights).toHaveLength(1);
  });
  it('leaves alone on the server what this version of the app does not know', () => {
    const server = new Server(), old = new Device(server);
    server.take([{ key: 'room:wall', text: '"marble"' }, { key: 'pet:cat', text: '{}' }, { key: 'dreams:1', text: '{"id":"1"}' }, { key: 'books:x', text: '{broken' }]);
    old.sync(); old.sync();
    expect(old.data.room.wall).toBe('lavender');
    expect(server.records.get('room:wall')!.text).toBe('"marble"');
    expect(server.records.get('dreams:1')!.text).toBe('{"id":"1"}');
  });
  it('gets what an older version of the app left out, once this version runs', () => {
    const server = new Server(), mac = new Device(server, addTodos(emptyData(), 'one\ntwo')), phone = new Device(server);
    mac.sync(); phone.sync();
    // As the older version leaves it: without the to-dos, but with everything on the server marked as seen.
    const known = Object.fromEntries(Object.entries(phone.state.known).filter(([key]) => !key.startsWith('todos:')));
    phone.data = { ...phone.data, todos: [] };
    phone.state = { ...phone.state, known, knows: 'books' };
    phone.sync(); mac.sync();
    expect(phone.data.todos.map(t => t.title)).toEqual(['one', 'two']);
    same(mac, phone);
    expect(askSince(phone.state)).toBe(phone.state.since);
    delete phone.state.knows; // from before this was kept
    phone.data = deleteTodo(phone.data, phone.data.todos[0].id);
    phone.sync(); mac.sync();
    expect(mac.data.todos.map(t => t.title)).toEqual(['two']); // what changed here meanwhile stays
    same(mac, phone);
  });
  it('knows every kind of data', () => {
    const synced = ['books', 'weights', 'goals', 'foods', 'routines', 'earned', 'todos', 'bible', 'prayers', 'weightGoal', 'unit', 'dietTarget', 'coins', 'room', 'owned', 'lights', 'look', 'rest'];
    // A new field in Data? Add it to LISTS or SINGLES in sync.ts, and here.
    expect(Object.keys(emptyData()).sort()).toEqual([...synced].sort());
  });
  it('ends up the same everywhere after any changes in any order', () => {
    let n = 7;
    const random = (below: number) => (n = (n * 48271) % 2147483647) % below;
    for (let round = 0; round < 30; round++) {
      const server = new Server(), devices = [0, 1, 2].map(() => new Device(server));
      for (let i = 0; i < 60; i++) {
        const d = devices[random(3)], { books } = d.data, any = books[random(Math.max(1, books.length))];
        const what = random(7);
        if (what === 0) d.data = saveBook(d.data, book(`b${i}`));
        else if (what === 1 && any) d.data = noteBook(d.data, any.id, `note ${i}`);
        else if (what === 2 && any) d.data = deleteBook(d.data, any.id);
        else if (what === 3) d.data = logWeight(d.data, `2026-01-0${1 + random(9)}`, 60 + random(20));
        else if (what === 4) d.data = saveFood(d.data, { name: `f${i}`, date: '2026-01-01', kcal: i, protein: 0, carbs: 0, fat: 0 } as never);
        else d.sync();
      }
      for (let i = 0; i < 2; i++) devices.forEach(d => d.sync());
      same(devices[0], devices[1]);
      same(devices[1], devices[2]);
      expect(devices.map(d => d.sync())).toEqual([0, 0, 0]);
      expect(devices[0].data.weights.map(w => w.date)).toEqual(devices[0].data.weights.map(w => w.date).sort());
    }
  });
});
