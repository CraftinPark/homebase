import { emptyData, upgrade, type Data } from './data';
import { SHOP } from './shop';

// Keeps the data the same on all devices of a person. The data is cut into records, such as one for each book, and each
// device remembers what it last had in common with the server. What differs from that has changed here and is sent; what
// arrives is put in, unless it also changed here. This file knows nothing about the server.

const LISTS = ['books', 'weights', 'goals', 'foods', 'routines', 'todos', 'earned', 'bible', 'prayers'] as const;
const SINGLES = ['weightGoal', 'unit', 'dietTarget', 'coins', 'lights', 'look', 'rest'] as const;
type List = (typeof LISTS)[number];
const isList = (kind: string): kind is List => (LISTS as readonly string[]).includes(kind);
const isSingle = (kind: string): kind is (typeof SINGLES)[number] => (SINGLES as readonly string[]).includes(kind);
const idOf = (item: object) => ('id' in item ? String(item.id) : (item as { date: string }).date); // weights have one for each day

export interface Change { key: string; text: string | null } // the record as JSON, or null when it was deleted
export interface SyncState {
  user: string;
  linked: boolean; // whether everything on the server has arrived once
  since: number; // when the newest change that arrived was made, by the server's clock
  known: Record<string, string>; // a short mark of each record as the server has it
  knows?: string; // what the version of the app knew that got them
}
// An older version leaves out what it doesn't know, such as to-dos from before there were any. When this changes, everything
// is asked for again, or those would stay missing on this device.
const KNOWS = [...LISTS, ...SINGLES, ...Object.keys(emptyData().room), SHOP.length].join();
export const askSince = (state: SyncState) => (state.knows === KNOWS ? state.since : 0);
export const newSync = (user: string): SyncState => ({ user, linked: false, since: 0, known: {} });

export function recordsOf(data: Data): Map<string, string> {
  const records = new Map<string, string>();
  for (const kind of LISTS) for (const item of data[kind]) records.set(`${kind}:${idOf(item)}`, JSON.stringify(item));
  for (const kind of SINGLES) records.set(kind, JSON.stringify(data[kind]));
  for (const [part, id] of Object.entries(data.room)) records.set(`room:${part}`, JSON.stringify(id));
  for (const item of data.owned) records.set(`owned:${item}`, 'true');
  return records;
}

// Leaves out what it doesn't know, such as records from a newer version of the app.
function put(data: Data, changes: readonly Change[]): Data {
  const next = { ...data, room: { ...data.room } } as Data & Record<List, object[]>;
  const lists = new Map<List, Map<string, object>>();
  const owned = new Set(data.owned);
  for (const { key, text } of changes) {
    const at = key.indexOf(':'), kind = at < 0 ? key : key.slice(0, at), id = key.slice(at + 1);
    let value: unknown = null;
    try {
      if (text !== null) value = JSON.parse(text);
    } catch {
      continue;
    }
    if (isList(kind) && at > 0) {
      if (!lists.has(kind)) lists.set(kind, new Map(data[kind].map(item => [idOf(item), item])));
      if (text === null) lists.get(kind)!.delete(id);
      else if (typeof value === 'object' && value && idOf(value) === id) lists.get(kind)!.set(id, value);
    } else if (isSingle(kind)) {
      Object.assign(next, { [kind]: text === null ? emptyData()[kind] : value });
    } else if (kind === 'room' && id in next.room && typeof value === 'string') {
      Object.assign(next.room, { [id]: value });
    } else if (kind === 'owned' && at > 0) {
      if (text === null) owned.delete(id);
      else owned.add(id);
    }
  }
  // An id starts with the time when it was made, so this is the order in which things were added, on any device.
  for (const [kind, items] of lists) next[kind] = [...items].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([, item]) => item) as never;
  next.owned = [...owned];
  return upgrade(next);
}

// Two numbers of 32 bits, so that two texts hardly ever have the same mark.
function mark(text: string): string {
  let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 2654435761);
    b = Math.imul(b ^ c, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (a >>> 0).toString(36) + '.' + (b >>> 0).toString(36);
}
const markOf = (text: string | null | undefined) => (text == null ? undefined : mark(text));

// What changed here and isn't on the server yet.
export function pending(data: Data, { known }: SyncState): Change[] {
  const records = recordsOf(data), changes: Change[] = [];
  for (const [key, text] of records) if (known[key] !== mark(text)) changes.push({ key, text });
  for (const key of Object.keys(known)) if (!records.has(key)) changes.push({ key, text: null });
  return changes;
}

// The server has these now.
export function sent(state: SyncState, changes: readonly Change[]): SyncState {
  const known = { ...state.known };
  for (const { key, text } of changes) {
    if (text === null) delete known[key];
    else known[key] = mark(text);
  }
  return { ...state, known };
}

// These arrived. What also changed here stays as it is here, and will be sent. But the first time, when a device joins, the
// server is right about everything that it has, and the rest of what is here is added to it.
export function receive(data: Data, state: SyncState, changes: readonly Change[], since = state.since): { data: Data; state: SyncState } {
  const here = recordsOf(data), known = { ...state.known };
  const isTaken = ({ key }: Change) => !state.linked || markOf(here.get(key)) === state.known[key];
  const taken = changes.filter(isTaken);
  const differs = taken.some(({ key, text }) => (here.get(key) ?? null) !== text);
  const next = differs ? put(data, taken) : data, now = differs ? recordsOf(next) : here;
  for (const { key, text } of changes) if (!isTaken({ key, text })) {
    if (text === null) delete known[key];
    else known[key] = mark(text);
  }
  // As it is here now, which can differ from what arrived: this version may not know a thing in the room, and must not
  // change it on the server because of that.
  for (const { key } of taken) {
    const text = now.get(key);
    if (text === undefined) delete known[key];
    else known[key] = mark(text);
  }
  return { data: next, state: { ...state, linked: true, since: Math.max(state.since, since), known, knows: KNOWS } };
}
