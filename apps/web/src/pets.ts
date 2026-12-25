import { CAT, Pet, recallMind } from '@homebase/core';

// The pets in the room. Their minds are saved apart from the other data, because they change all the time.
const KEY = 'homebase-pets', SAVE_MS = 15_000;
interface Saved { at: number; cat: unknown; where?: unknown }

function load(): Saved | null {
  try {
    return JSON.parse(localStorage.getItem(KEY) ?? 'null');
  } catch {
    return null; // a new cat then
  }
}

const saved = load();
const cat = new Pet(CAT, Math.random, recallMind(saved?.cat, Math.random));
// Life went on while the app was closed.
if (typeof saved?.at === 'number') {
  cat.putBack(saved.where);
  cat.wasAway(Math.max(0, Date.now() - saved.at) / 60_000, 0.5);
}
export const pets = [cat];

function save() {
  localStorage.setItem(KEY, JSON.stringify({ at: Date.now(), cat: cat.mind.state, where: cat.where() } satisfies Saved));
}

save(); // so that a new cat is the same one from now on
let savedAt = 0;
export function savePets(now: number) {
  if (now - savedAt < SAVE_MS) return;
  savedAt = now;
  save();
}
