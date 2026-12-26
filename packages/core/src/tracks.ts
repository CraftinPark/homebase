import { HOMEBASE_COVER, QUIET_HOURS_COVER, type Cover } from './covers';
import { BAR_BEATS, BEAT_SECONDS, composeBar, type Note } from './music';

// Wind, waves or rain, barely there under a track: noise around a pitch, which swells and fades. With a depth of 1 it fades out completely.
export interface Air { hz: number; level: number; depth: number; seconds: number }

export interface Track {
  id: string;
  title: string;
  beatSeconds: number;
  barBeats: number;
  bars?: number; // then the next track of the album follows; without it, the track never ends
  compose: (bar: number, random?: () => number) => Note[];
  hall?: boolean; // a long echo instead of that of a small room
  crackle: number; // of the record
  drift: number; // how far the pitch wavers, in cents
  air?: Air;
}
export interface Album { title: string; genre: string; cover: Cover; tracks: Track[] }

interface Piece {
  chords: number[][]; // the low note, then the notes above it
  seconds: number; // for each chord
  bars: number;
  glints?: number; // how often a single high note rings, from 0 to 1
  breath?: boolean; // each chord swells twice, like someone asleep
}

const REST = 5; // seconds of near silence after each chord, so that the ears rest; the echo fades in them

// Single soft chords with silence between them, without a beat or a tune. The beats are seconds.
export function composeAmbient({ chords, seconds, glints = 0, breath }: Piece, bar: number, random: () => number = Math.random): Note[] {
  const [low, ...chord] = chords[bar % chords.length];
  const notes: Note[] = [];
  const swells = breath ? 2 : 1, long = seconds / swells, sound = long - REST;
  // A note from `late` seconds into the chord, which is over before the rest.
  const add = (instrument: Note['instrument'], swell: number, late: number, midi: number, volume: number) =>
    notes.push({ instrument, beat: swell * long + late, beats: sound - late, midi, volume });
  // One or two notes stay out, so that it is light and no two rounds are alike.
  const resting = Math.floor(random() * chord.length), alsoResting = random() < 0.4 ? Math.floor(random() * chord.length) : -1;
  for (let swell = 0; swell < swells; swell++) chord.forEach((midi, i) => {
    if (i !== resting && i !== alsoResting) add('pad', swell, random() * sound * 0.2, midi, 0.4 + random() * 0.15);
  });
  if (random() < 0.4) add('drone', 0, 0, low, 0.35); // only now and then, or it hums all the time
  if (random() < glints) {
    const midi = chord[Math.floor(random() * chord.length)];
    add('glint', 0, sound * (0.25 + random() * 0.2), midi < 66 ? midi + 24 : midi + 12, 0.15 + random() * 0.1);
  }
  return notes;
}

const ambient = (id: string, title: string, piece: Piece, air?: Air): Track => ({
  id, title, beatSeconds: 1, barBeats: piece.seconds, bars: piece.bars, compose: (bar, random) => composeAmbient(piece, bar, random),
  hall: true, crackle: 0.03, drift: 3, air,
});

export const ALBUMS: Album[] = [
  {
    title: 'Homebase',
    genre: 'Lofi',
    cover: HOMEBASE_COVER,
    tracks: [{ id: 'evening', title: 'Slow Evening', beatSeconds: BEAT_SECONDS, barBeats: BAR_BEATS, compose: composeBar, crackle: 0.12, drift: 7 }],
  },
  {
    title: 'Quiet Hours',
    genre: 'Ambient',
    cover: QUIET_HOURS_COVER,
    tracks: [
      ambient('snow', 'Snow on the Roof', {
        chords: [[38, 57, 62, 64, 69], [43, 55, 62, 66, 69], [35, 54, 62, 66, 69], [43, 57, 59, 62, 66]], seconds: 16, bars: 16, glints: 0.5,
      }, { hz: 420, level: 0.035, depth: 1, seconds: 13 }),
      ambient('tide', 'Low Tide', {
        chords: [[41, 53, 60, 64, 67], [36, 55, 60, 62, 67], [38, 53, 57, 64, 65], [34, 53, 58, 62, 65]], seconds: 18, bars: 16, glints: 0.2,
      }, { hz: 700, level: 0.056, depth: 1, seconds: 9 }),
      ambient('rain', 'Rain on the Window', {
        chords: [[33, 57, 60, 64, 71], [41, 57, 60, 64, 67], [36, 55, 59, 64, 67], [40, 55, 59, 62, 66]], seconds: 15, bars: 16, glints: 0.35,
      }, { hz: 2600, level: 0.045, depth: 1, seconds: 21 }),
      ambient('lamp', 'Lamplight', {
        chords: [[39, 55, 58, 62, 65], [44, 55, 60, 63, 67], [36, 55, 58, 63, 65], [44, 56, 58, 63, 67]], seconds: 17, bars: 16, glints: 0.4,
      }),
      ambient('asleep', 'The Cat Is Asleep', {
        chords: [[40, 56, 59, 63, 66], [45, 56, 59, 61, 64], [37, 56, 59, 64, 66], [45, 57, 59, 64, 66]], seconds: 24, bars: 11, breath: true,
      }, { hz: 260, level: 0.032, depth: 1, seconds: 7 }),
    ],
  },
];

const ALL = ALBUMS.flatMap(a => a.tracks);
const after = (tracks: Track[], track: Track, steps = 1) => tracks[(tracks.indexOf(track) + steps + tracks.length) % tracks.length];

// In seconds; Infinity for a track that never ends.
export const lengthOf = (track: Track) => (track.bars ?? Infinity) * track.barBeats * track.beatSeconds;
export const trackLength = (track: Track) => {
  const seconds = Math.round(lengthOf(track));
  return seconds === Infinity ? '∞' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
};
// Such as: Ambient · 5 tracks · 22 min
export function albumFacts({ genre, tracks }: Album) {
  const minutes = Math.round(tracks.reduce((sum, t) => sum + lengthOf(t), 0) / 60);
  return [genre, tracks.length === 1 ? '1 track' : `${tracks.length} tracks`, ...(minutes === Infinity ? [] : [`${minutes} min`])].join(' · ');
}

export const trackById = (id: string | null) => ALL.find(t => t.id === id) ?? ALL[0];
export const albumOf = (track: Track) => ALBUMS.find(a => a.tracks.includes(track))!;
// The ones after and before it on all albums, and the one that follows by itself, which stays on the album.
export const nextTrack = (track: Track) => after(ALL, track);
export const previousTrack = (track: Track) => after(ALL, track, -1);
export const nextOnAlbum = (track: Track) => after(albumOf(track).tracks, track);
