import { parseWeather, roughPlace, skyAt, weatherUrl, type Place, type Weather } from '@homebase/core';
import { useSyncExternalStore } from 'react';

// Kept apart from the other data, so that backups don't contain where you are.
const KEY = 'homebase-weather';
const MINUTE = 60_000;
const FRESH = 14 * MINUTE; // the service has new weather every 15 minutes
const TOO_OLD = 120 * MINUTE; // better none than weather from this long ago

interface Saved { place: Place; weather: Weather | null; at: number } // at: when the weather was loaded
interface State { saved: Saved | null; busy: boolean; problem: string }

function load(): Saved | null {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    return saved?.place ? saved : null;
  } catch {
    return null;
  }
}

let state: State = { saved: load(), busy: false, problem: '' };
const listeners = new Set<() => void>();

function set(change: Partial<State>) {
  state = { ...state, ...change };
  if ('saved' in change) {
    if (state.saved) localStorage.setItem(KEY, JSON.stringify(state.saved));
    else localStorage.removeItem(KEY);
  }
  listeners.forEach(listener => listener());
}

const locate = () => new Promise<Place>((resolve, reject) => {
  if (!('geolocation' in navigator) || !window.isSecureContext) {
    reject(new Error('This browser only shares your location on localhost or an https address.'));
    return;
  }
  navigator.geolocation.getCurrentPosition(({ coords }) => resolve(roughPlace(coords)), e => reject(new Error(
    e.code === e.PERMISSION_DENIED ? 'Your browser does not share your location with Homebase. Allow it in the site settings, then try again.'
      : 'Your location could not be found.',
  )), { timeout: 20_000, maximumAge: 10 * MINUTE });
});

async function loadWeather(place: Place): Promise<Saved> {
  const answer = await fetch(weatherUrl(place), { signal: AbortSignal.timeout(20_000) });
  if (!answer.ok) throw new Error(`Weather: ${answer.status}`);
  return { place, weather: parseWeather(await answer.json()), at: Date.now() };
}

export async function turnWeatherOn() {
  if (state.busy) return;
  set({ busy: true, problem: '' });
  try {
    const place = await locate();
    // The place alone is enough for the sun; the weather is tried again later.
    const saved = await loadWeather(place).catch((): Saved => ({ place, weather: null, at: 0 }));
    set({ saved, busy: false });
  } catch (e) {
    set({ busy: false, problem: (e as Error).message });
  }
}

export const turnWeatherOff = () => set({ saved: null, problem: '' });

async function refresh() {
  const before = state.saved;
  if (!before || state.busy || document.hidden || Date.now() - before.at < FRESH) return;
  set({ busy: true });
  try {
    // Look again where you are, but only if that doesn't make the browser ask.
    const allowed = await navigator.permissions?.query({ name: 'geolocation' }).then(p => p.state === 'granted', () => false);
    const place = allowed ? await locate().catch(() => before.place) : before.place;
    const saved = await loadWeather(place);
    set(state.saved ? { saved, busy: false } : { busy: false }); // it may have been turned off meanwhile
  } catch (e) {
    console.warn(e); // such as being offline; tried again later
    set({ busy: false });
  }
}
refresh();
setInterval(refresh, 5 * MINUTE);
document.addEventListener('visibilitychange', refresh);

// The weather where you are, or undefined if it is off or not known.
export const localWeather = () =>
  (state.saved?.weather && Date.now() - state.saved.at < TOO_OLD ? state.saved.weather : undefined);

// The sky where you are, as far as it is known.
export const localSky = (date = new Date()) => skyAt(date, localWeather(), state.saved?.place);

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export const useWeather = () => useSyncExternalStore(subscribe, () => state);
