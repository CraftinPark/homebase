import { askSince, emptyData, newSync, pending, receive, sent, type Change, type SyncState } from '@homebase/core';
import { useSyncExternalStore } from 'react';
import { PETS_KEY, meetPets, savePetsNow } from '../pets';
import { DATA_KEY, store } from '../store';

// Signing in, and keeping the data the same on all devices of an account. Without an account none of this runs, and the
// data stays in this browser. The rules are in core (sync.ts), and what is special to the service in firebase.ts.

type Cloud = typeof import('./firebase');
export type Status = 'out' | 'starting' | 'saving' | 'saved' | 'offline' | 'elsewhere'; // elsewhere: another tab does it
interface Account { email: string; status: Status; problem: string }

const HAS_ACCOUNT = 'homebase-account', SYNC_KEY = 'homebase-sync', PET = 'pet:cat';
const WAIT_MS = 1500; // for more changes, such as while typing
const PET_EVERY_MS = 10 * 60_000, PET_HIDDEN_MS = 30_000; // at most this often, also when the app goes to the background
const RETRY_MS = 5000, LONGEST_RETRY_MS = 60_000; // twice as long after each failure
const AWAY_MS = 5000; // hidden for longer, a phone may have cut the connection without telling
const LONGEST = 300_000; // of a record, as in firestore.rules

let account: Account = { email: '', status: localStorage.getItem(HAS_ACCOUNT) ? 'starting' : 'out', problem: '' };
const listeners = new Set<() => void>();
function set(change: Partial<Account>) {
  account = { ...account, ...change };
  listeners.forEach(listener => listener());
}
export const useAccount = () => useSyncExternalStore(listener => {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}, () => account);

const PROBLEMS: Record<string, string> = {
  'auth/invalid-credential': 'That email and password do not match.',
  'auth/wrong-password': 'That password is not right.',
  'auth/email-already-in-use': 'There is already an account with this email. Sign in instead.',
  'auth/weak-password': 'Use at least 6 characters for the password.',
  'auth/password-does-not-meet-requirements': 'Use a longer password.',
  'auth/invalid-email': 'That is not an email address.',
  'auth/admin-restricted-operation': 'New accounts are closed for now.',
  'auth/operation-not-allowed': 'New accounts are closed for now.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes.',
  'auth/network-request-failed': 'You seem to be offline.',
  'deadline-exceeded': 'The server does not answer. It is tried again soon.',
  'unavailable': 'The server can’t be reached. It is tried again soon.',
  'permission-denied': 'The server refused the changes. Sign out and in again.',
  'resource-exhausted': 'The free limit for today is used up. Syncing goes on tomorrow.',
};
export const explain = (e: unknown) => PROBLEMS[(e as { code?: string }).code ?? '']
  ?? (/NetworkError|Failed to fetch|Load failed/.test((e as Error).message) ? PROBLEMS.unavailable : (e as Error).message);

function savedState(): SyncState | null {
  try {
    return JSON.parse(localStorage.getItem(SYNC_KEY) ?? 'null');
  } catch {
    return null;
  }
}
const saveState = (state: SyncState) => localStorage.setItem(SYNC_KEY, JSON.stringify(state));

let cloud: Promise<Cloud> | null = null;
let stop = () => {}; // ends the syncing of this tab
let user: { id: string; email: string } | null = null;

// Loads the service once, and starts to sync when someone is signed in.
function connect(): Promise<Cloud> {
  cloud ??= import('./firebase').then(service => {
    service.onUser(next => {
      stop();
      user = next;
      if (next) {
        localStorage.setItem(HAS_ACCOUNT, 'yes');
        set({ email: next.email, status: 'starting', problem: '' });
        lead(service);
      } else {
        localStorage.removeItem(HAS_ACCOUNT);
        set({ email: '', status: 'out' });
      }
    });
    return service;
  });
  cloud.catch(() => { cloud = null; }); // such as when offline; tried again later
  return cloud;
}

// Only one tab syncs: the one that was looked at last.
function lead(service: Cloud) {
  stop();
  if (!user) return;
  const { id } = user;
  if (!navigator.locks) {
    stop = sync(service, id);
    return;
  }
  void navigator.locks.request(SYNC_KEY, { steal: true }, () => new Promise<void>(resolve => {
    const end = sync(service, id);
    stop = () => { end(); resolve(); };
  })).catch(() => { // another tab took over
    stop();
    if (user) set({ status: 'elsewhere' });
  });
}

function sync(service: Cloud, id: string): () => void {
  let active = true, ready = false, online = true, busy = false, again = false;
  let timer = 0, petSentAt = 0, petText = '', failures = 0;

  const before = savedState();
  // Without the data that it belongs to, it would look as if everything was deleted.
  if (!before || before.user !== id || localStorage.getItem(DATA_KEY) === null) {
    if (before && before.user !== id && !confirm('The data on this device is from another account. Add it to this one? Cancel removes it from this device.')) {
      store.update(emptyData);
      localStorage.removeItem(PETS_KEY);
    }
    if (localStorage.getItem(DATA_KEY) === null) localStorage.setItem(DATA_KEY, JSON.stringify(store.get()));
    saveState(newSync(id));
  }

  // Always from storage, because another tab may have signed out.
  function current(): SyncState | null {
    const state = active && localStorage.getItem(DATA_KEY) !== null ? savedState() : null;
    return state?.user === id ? state : null;
  }
  const show = () => {
    if (active) set({ status: !ready && online ? 'starting' : !online ? 'offline' : busy || timer ? 'saving' : 'saved' });
  };

  function toSend(state: SyncState): Change[] {
    const { [PET]: _, ...known } = state.known;
    const changes = pending(store.get(), { ...state, known });
    const fits = changes.filter(c => (c.text?.length ?? 0) <= LONGEST);
    if (fits.length < changes.length) set({ problem: 'Something is too long to be synced, such as the notes of a book.' });
    return fits.slice(0, service.MOST_AT_ONCE);
  }

  async function send() {
    clearTimeout(timer);
    timer = 0;
    if (busy) {
      again = true;
      return;
    }
    if (!ready) return;
    busy = true;
    try {
      for (let state = current(); state; state = current()) {
        store.refresh();
        const changes = toSend(state), pet = localStorage.getItem(PETS_KEY);
        const petDue = pet && pet !== petText && Date.now() - petSentAt > (document.hidden ? PET_HIDDEN_MS : PET_EVERY_MS);
        if (!changes.length && !petDue) break;
        show();
        // Marked as sent first, because it comes back from the server before this is done.
        const petBefore = petText;
        if (petDue) petText = pet;
        try {
          await service.write(id, petDue ? [...changes, { key: PET, text: pet }] : changes);
        } catch (e) {
          if (petDue && petText === pet) petText = petBefore;
          throw e;
        }
        if (petDue) petSentAt = Date.now();
        failures = 0;
        if (account.problem && active) set({ problem: '' });
        const now = current(); // more may have arrived meanwhile
        if (now) saveState(sent(now, changes));
      }
    } catch (e) {
      if (active) {
        set({ problem: explain(e) });
        timer = window.setTimeout(send, Math.min(LONGEST_RETRY_MS, RETRY_MS * 2 ** failures++));
      }
    }
    busy = false;
    if (again && active) {
      again = false;
      void send();
    }
    show();
  }
  const sendSoon = () => {
    if (!active) return;
    clearTimeout(timer);
    timer = window.setTimeout(send, WAIT_MS);
    show();
  };

  const now = current();
  const mute = service.listen(id, now ? askSince(now) : 0, ({ changes, since }) => {
    const state = current();
    if (!state) return;
    const pet = changes.find(c => c.key === PET)?.text;
    if (pet && pet !== petText) { // not what was sent from here
      meetPets(pet);
      savePetsNow(); // or the cat from before would be sent
      petText = localStorage.getItem(PETS_KEY) ?? ''; // not sent back, or two devices in the background would never stop
    }
    let next = state;
    store.update(data => {
      const result = receive(data, state, changes.filter(c => c.key !== PET), since);
      next = result.state;
      return result.data;
    });
    saveState(next); // after the data, so that nothing is taken for deleted if the app stops in between
    if (!ready) set({ problem: '' });
    ready = true;
    void send();
  }, isOnline => {
    if (isOnline && !online) void send(); // what failed while offline
    online = isOnline;
    show();
  }, e => {
    if (!active) return;
    set({ problem: explain(e) });
    setTimeout(() => { if (active) lead(service); }, 60_000);
  });
  const forget = store.subscribe(sendSoon);
  const petTimer = setInterval(send, 60_000);
  let hiddenAt = 0;
  const onHide = () => {
    if (document.hidden) hiddenAt = Date.now();
    else if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) service.reconnect().catch(console.warn);
    void send();
  };
  document.addEventListener('visibilitychange', onHide);
  return () => {
    active = false;
    clearTimeout(timer);
    clearInterval(petTimer);
    document.removeEventListener('visibilitychange', onHide);
    mute();
    forget();
    stop = () => {};
  };
}

export const signIn = async (email: string, password: string) => { await (await connect()).signIn(email, password); };
export const signUp = async (email: string, password: string) => { await (await connect()).signUp(email, password); };
export const resetPassword = async (email: string) => (await connect()).resetPassword(email);

// Whether something here isn't in the account yet.
export function hasUnsent(): boolean {
  const state = savedState();
  if (!state) return true;
  const { [PET]: _, ...known } = state.known;
  return !state.linked || pending(store.get(), { ...state, known }).length > 0;
}

// The data stays in the account, and goes away from this device.
export async function signOut() {
  const service = await connect();
  stop();
  localStorage.removeItem(SYNC_KEY); // first, so that no other tab takes the rest for deleted
  await service.leave();
  for (const key of [DATA_KEY, HAS_ACCOUNT]) localStorage.removeItem(key);
  sessionStorage.setItem('homebase-new-cat', 'yes'); // the page saves its cat once more as it closes
  location.reload();
}

// The other way around: the data stays only on this device.
export async function deleteAccount(password: string) {
  const service = await connect();
  stop();
  try {
    await service.deleteAccount(password);
    localStorage.removeItem(SYNC_KEY);
  } catch (e) {
    lead(service);
    throw e;
  }
}

if (account.status === 'starting') connect().catch(e => set({ status: 'offline', problem: explain(e) }));
const retry = () => {
  if (document.hidden || !localStorage.getItem(HAS_ACCOUNT)) return;
  if (!cloud) connect().catch(e => set({ status: 'offline', problem: explain(e) }));
  else if (account.status === 'elsewhere') void cloud.then(lead);
};
document.addEventListener('visibilitychange', retry);
window.addEventListener('online', retry);
