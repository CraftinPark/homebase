import { emptyData, upgrade, type Data } from './data';

// Where an app keeps its data: localStorage on the web, the phone's storage on mobile.
export interface Storage {
  read(): string | null;
  write(text: string): void;
}

export interface Store {
  get(): Data;
  update(change: (data: Data) => Data): void;
  refresh(): void; // reads again what is stored, if something else changed it, such as another tab
  subscribe(listener: () => void): () => void;
}

export function createStore(storage: Storage): Store {
  const parse = (saved: string | null): Data => (saved ? upgrade(JSON.parse(saved)) : emptyData());
  let text = storage.read(), data = parse(text);
  const listeners = new Set<() => void>();
  return {
    get: () => data,
    update(change) {
      this.refresh();
      const next = change(data);
      if (next === data) return;
      data = next;
      text = JSON.stringify(data);
      storage.write(text);
      listeners.forEach(listener => listener());
    },
    refresh() {
      const stored = storage.read();
      if (stored === text) return;
      text = stored;
      data = parse(text);
      listeners.forEach(listener => listener());
    },
    subscribe(listener) {
      listeners.add(listener);
      return () => { listeners.delete(listener); };
    },
  };
}
