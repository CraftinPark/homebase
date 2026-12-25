import { CAT, Pet, createStore, recallMind, type Storage } from '@homebase/core';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useSyncExternalStore } from 'react';

// The phone's storage answers later, but core wants it at once, so everything is read before the app shows.
const DATA = 'homebase', PETS = 'homebase-pets';
let text: string | null = null;
const storage: Storage = { read: () => text, write: value => { void AsyncStorage.setItem(DATA, value); } };

export let store: ReturnType<typeof createStore>;
export let cat: Pet<any>;

export async function load() {
  const [data, pets] = await Promise.all([AsyncStorage.getItem(DATA), AsyncStorage.getItem(PETS)]);
  text = data;
  store = createStore(storage);
  let saved: { at?: number; cat?: unknown; where?: unknown } | null = null;
  try { saved = JSON.parse(pets ?? 'null'); } catch { /* a new cat then */ }
  cat = new Pet(CAT, Math.random, recallMind(saved?.cat, Math.random));
  if (typeof saved?.at === 'number') {
    cat.putBack(saved.where);
    cat.wasAway(Math.max(0, Date.now() - saved.at) / 60_000, 0.5);
  }
}

export const savePets = () => AsyncStorage.setItem(PETS, JSON.stringify({ at: Date.now(), cat: cat.mind.state, where: cat.where() }));
export const useData = () => useSyncExternalStore(store.subscribe, store.get);
