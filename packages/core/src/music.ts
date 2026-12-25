// Endless lofi music, composed as it plays. An app turns the notes into sound.
export const BEAT_SECONDS = 60 / 74;
export const BAR_BEATS = 4;

export type Instrument = 'keys' | 'bass' | 'lead' | 'kick' | 'snare' | 'hat';
export interface Note { instrument: Instrument; beat: number; beats: number; midi: number; volume: number }

// Four bars each: the bass note, then the chord.
const PROGRESSIONS = [
  [[38, 53, 57, 60, 64], [43, 53, 57, 59, 64], [36, 52, 55, 59, 62], [45, 52, 55, 60, 64]],
  [[41, 52, 57, 60, 64], [40, 50, 55, 59, 62], [38, 53, 57, 60, 64], [36, 52, 55, 59, 62]],
  [[45, 52, 55, 60, 64], [38, 53, 57, 60, 64], [41, 52, 57, 60, 67], [43, 53, 57, 60, 62]],
  [[36, 52, 55, 59, 62], [45, 55, 60, 64, 67], [41, 55, 57, 60, 64], [43, 53, 57, 60, 64]],
];
const SCALE = [67, 69, 72, 74, 76, 79, 81]; // it fits all of these chords
const SWING = 0.12; // how late the notes between the beats are

export function composeBar(bar: number, random: () => number = Math.random): Note[] {
  const notes: Note[] = [];
  const add = (instrument: Instrument, beat: number, beats: number, midi: number, volume: number) =>
    notes.push({ instrument, beat: beat % 1 === 0.5 ? beat + SWING : beat, beats, midi, volume });
  const section = Math.floor(bar / 8);
  const [bass, ...chord] = PROGRESSIONS[section % PROGRESSIONS.length][bar % 4];

  // The chord, rolled a little like by hand, and sometimes once more.
  chord.forEach((midi, i) => add('keys', i * 0.04, 3.4, midi, 0.5 + random() * 0.15));
  if (random() < 0.5) chord.slice(1).forEach((midi, i) => add('keys', 2.5 + i * 0.03, 1.2, midi, 0.3));
  add('bass', 0, 1.6, bass, 0.8);
  add('bass', random() < 0.5 ? 2.5 : 2, 1.2, bass + (random() < 0.3 ? 7 : 0), 0.6);

  // The drums rest for the first two bars and at the end of every other section.
  if (bar >= 2 && !(section % 2 === 1 && bar % 8 === 7)) {
    add('kick', 0, 1, 0, 0.9);
    add('kick', 2.5, 1, 0, 0.7);
    if (random() < 0.3) add('kick', 1.5, 1, 0, 0.4);
    add('snare', 1, 1, 0, 0.6);
    add('snare', 3, 1, 0, 0.65);
    for (let beat = 0; beat < BAR_BEATS; beat += 0.5) add('hat', beat, 0.2, 0, beat % 1 ? 0.18 : 0.3);
  }
  // A few notes of melody, with room between them.
  if (bar >= 4 && random() < 0.65) {
    let step = Math.floor(random() * SCALE.length);
    for (let beat = random() < 0.5 ? 0.5 : 1; beat < 3.6; beat += random() < 0.5 ? 0.5 : 1) {
      if (random() < 0.3) continue;
      add('lead', beat, 0.9, SCALE[step], 0.25 + random() * 0.12);
      step = Math.min(SCALE.length - 1, Math.max(0, step + Math.floor(random() * 5) - 2));
    }
  }
  return notes;
}

// How loud the bass, the middle and the high sounds are, each from 0 to 1.
export type Levels = readonly [bass: number, mid: number, high: number];

// Each band in Hz, with the loudness in decibels at which its bar is empty and full.
export const BANDS = [
  { from: 30, to: 180, empty: -65, full: -25 },
  { from: 180, to: 1500, empty: -68, full: -32 },
  { from: 1500, to: 9000, empty: -84, full: -60 },
];

// From a spectrum in decibels, whose entries are `step` Hz apart. The loudest entry of a band counts.
export function levelsOf(spectrum: ArrayLike<number>, step: number): Levels {
  const [bass, mid, high] = BANDS.map(({ from, to, empty, full }) => {
    let loudest = -Infinity;
    for (let i = Math.ceil(from / step); i * step < to && i < spectrum.length; i++) loudest = Math.max(loudest, spectrum[i]);
    return Math.min(1, Math.max(0, (loudest - empty) / (full - empty)));
  });
  return [bass, mid, high];
}
