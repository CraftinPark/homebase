import { createStore } from '@homebase/core';
import { useSyncExternalStore } from 'react';

const KEY = 'homebase';

export const store = createStore({
  read: () => localStorage.getItem(KEY),
  write: text => localStorage.setItem(KEY, text),
});

export const useData = () => useSyncExternalStore(store.subscribe, store.get);
