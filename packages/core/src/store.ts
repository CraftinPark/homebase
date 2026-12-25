import { emptyData, type Data } from './data';

// Where an app keeps its data: localStorage on the web, the phone's storage on mobile.
export interface Storage {
  read(): string | null;
  write(text: string): void;
}

export interface Store {
  get(): Data;
  update(change: (data: Data) => Data): void;
  subscribe(listener: () => void): () => void;
}

export function createStore(storage: Storage): Store {
  const saved = storage.read();
  let data: Data = saved ? { ...emptyData(), ...JSON.parse(saved) } : emptyData();
  const listeners = new Set<() => void>();
  return {
    get: () => data,
    update(change) {
      data = change(data);
      storage.write(JSON.stringify(data));
      listeners.forEach(listener => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
