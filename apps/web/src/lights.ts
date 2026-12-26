import { lightsAt, setLight, type LightName } from '@homebase/core';
import { store, useData } from './store';
import { localSky } from './weather';

// Turns it on if it is off, and the other way round. It stays that way.
export function toggleLight(name: LightName) {
  store.update(data => setLight(data, name, lightsAt(localSky(), data.lights)[name] === 0));
}

export const useLights = () => lightsAt(localSky(), useData().lights);
