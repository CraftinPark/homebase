import { createStore } from '@homebase/core';
import { useSyncExternalStore } from 'react';

export const DATA_KEY = 'homebase';

export const store = createStore({
  read: () => localStorage.getItem(DATA_KEY),
  write: text => localStorage.setItem(DATA_KEY, text),
});

// Another tab changed it.
window.addEventListener('storage', e => { if (e.key === DATA_KEY || e.key === null) store.refresh(); });

export const useData = () => useSyncExternalStore(store.subscribe, store.get);
