import type { Levels } from '../music';

const SWITCH_MS = 1400; // to start or stop completely
const TURN_MS = 260; // for one radian at full speed

export interface RecordPlayer {
  power: number; // from 0, off, to 1, playing
  angle: number; // of the record, in radians
  levels: Levels; // how loud the sound is
}

export const playerAt = (on: boolean): RecordPlayer => ({ power: on ? 1 : 0, angle: 0.6, levels: [0, 0, 0] });

// The record player `ms` later. The record speeds up and slows down with the power.
export function stepPlayer({ power, angle }: RecordPlayer, on: boolean, levels: Levels, ms: number, calm: boolean): RecordPlayer {
  if (calm) return { ...playerAt(on), levels };
  const next = Math.min(1, Math.max(0, power + (on ? ms : -ms) / SWITCH_MS));
  return { power: next, angle: (angle + ms * (power + next) / 2 / TURN_MS) % (2 * Math.PI), levels };
}

// The pixels of the arm, from hanging beside the record to lying on it.
const ARM: [number, number][][] = [
  [[18, -10], [18, -9], [18, -8], [18, -7]],
  [[17, -10], [17, -9], [16, -8], [16, -7]],
  [[17, -11], [16, -10], [15, -9], [14, -8]],
  [[17, -11], [16, -11], [15, -10], [14, -10], [13, -9]],
];
// It swings once the record turns, and leaves the record before that stops.
export const armAt = (power: number) => ARM[Math.min(3, Math.max(0, Math.floor((power - 0.35) / 0.2) + 1))];
