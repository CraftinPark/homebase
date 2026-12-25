import { lightsAt, type LightName } from '@homebase/core';
import { useSyncExternalStore } from 'react';
import { localSky } from './weather';

// What was chosen since the app was opened. The other lights follow the time of day.
let chosen: Partial<Record<LightName, boolean>> = {};
const listeners = new Set<() => void>();

export const chosenLights = () => chosen;

export function toggleLight(name: LightName) {
  chosen = { ...chosen, [name]: lightsAt(localSky(), chosen)[name] === 0 };
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}

export const useLights = () => lightsAt(localSky(), useSyncExternalStore(subscribe, chosenLights));
