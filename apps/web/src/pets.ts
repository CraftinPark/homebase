import { CAT, Pet, recallMind } from '@homebase/core';

// The pets in the room. Their minds are saved apart from the other data, because they change all the time.
export const PETS_KEY = 'homebase-pets';
const SAVE_MS = 15_000, JUST_OPENED_MS = 60_000;
interface Saved { at: number; cat: unknown; where?: unknown }

function load(): Saved | null {
  try {
    return JSON.parse(localStorage.getItem(PETS_KEY) ?? 'null');
  } catch {
    return null; // a new cat then
  }
}

function wake(saved: Saved | null) {
  const cat = new Pet(CAT, Math.random, recallMind(saved?.cat, Math.random));
  // Life went on while the app was closed.
  if (typeof saved?.at === 'number') {
    cat.putBack(saved.where);
    cat.wasAway(Math.max(0, Date.now() - saved.at) / 60_000, 0.5);
  }
  return cat;
}

if (sessionStorage.getItem('homebase-new-cat')) { // after signing out
  sessionStorage.removeItem('homebase-new-cat');
  localStorage.removeItem(PETS_KEY);
}
const saved = load();
export const pets = [wake(saved)];
let lastHere = saved?.at ?? 0; // when someone last watched them on this device, before now
let openedAt = Date.now();

export function savePetsNow() {
  const [cat] = pets;
  localStorage.setItem(PETS_KEY, JSON.stringify({ at: Date.now(), cat: cat.mind.state, where: cat.where() } satisfies Saved));
}

savePetsNow(); // so that a new cat is the same one from now on
let savedAt = 0;
export function savePets(now: number) {
  if (now - savedAt < SAVE_MS) return;
  savedAt = now;
  savePetsNow();
}

// How they are on another device of the same account, or in another tab. They go on from there, but not under your eyes: only when you have
// just come back here, or when it is another cat altogether.
export function meetPets(text: string | null) {
  let there: Saved & { cat: { seed?: number } };
  try {
    there = JSON.parse(text ?? 'null');
    if (typeof there.at !== 'number' || typeof there.cat?.seed !== 'number') return;
  } catch {
    return;
  }
  const other = there.cat.seed !== pets[0].mind.state.seed;
  if (!other && (there.at <= lastHere || Date.now() - openedAt > JUST_OPENED_MS)) return;
  pets[0] = wake(there);
  lastHere = there.at;
}

document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    savePetsNow();
    lastHere = Date.now();
  } else {
    openedAt = Date.now();
    meetPets(localStorage.getItem(PETS_KEY));
  }
});
// Another tab got another cat, such as by signing in. Nothing is saved here, or two tabs would answer each other forever.
window.addEventListener('storage', e => {
  if (e.key !== PETS_KEY) return;
  const text = localStorage.getItem(PETS_KEY); // the latest, which can be newer than in the event
  if (text && !text.includes(`"seed":${pets[0].mind.state.seed},`)) meetPets(text);
});
