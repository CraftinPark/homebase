import type { Data } from './data';

// The battery that shows while you sleep: it fills while you sleep, also with the app closed, and drains slowly while you are up.
export const HOURS_TO_FILL = 6, HOURS_TO_DRAIN = 16;
export const FULL_CHARGE = 100_000_000; // what a full battery counts to, so that you can watch it go up
const HOUR = 3_600_000;

export interface Rest { asleep: boolean; at: number; level: number } // since when, in ms, and how full it was then, from 0 to 1
export const NO_REST: Rest = { asleep: false, at: 0, level: 0 };

const limit = (value: number) => Math.min(1, Math.max(0, value));

export function levelAt({ asleep, at, level }: Rest, now: number): number {
  const hours = Math.max(0, now - at) / HOUR; // the clock of another device can be a little ahead
  return limit(asleep ? level + hours / HOURS_TO_FILL : level - hours / HOURS_TO_DRAIN);
}

// When it will be full, or was.
export const fullAt = ({ at, level }: Rest) => at + (1 - level) * HOURS_TO_FILL * HOUR;

const turn = (data: Data, asleep: boolean, now: number): Data =>
  (data.rest.asleep === asleep ? data : { ...data, rest: { asleep, at: now, level: levelAt(data.rest, now) } });
export const goToSleep = (data: Data, now = Date.now()) => turn(data, true, now);
export const getUp = (data: Data, now = Date.now()) => turn(data, false, now);

export const cleanRest = (rest?: Partial<Rest>): Rest => (rest && Number.isFinite(rest.at) && Number.isFinite(rest.level)
  ? { asleep: rest.asleep === true, at: rest.at!, level: limit(rest.level!) } : NO_REST);
