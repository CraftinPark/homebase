import { BAR_BEATS, BEAT_SECONDS, composeBar, type Note } from './music';

// Wind, waves or rain, barely there under a track: noise around a pitch, which swells and fades.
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
export interface Album { title: string; tracks: Track[] }

interface Piece {
  chords: number[][]; // the low note, then the notes above it
  seconds: number; // for each chord
  bars: number;
  glints?: number; // how often a single high note rings, from 0 to 1
  breath?: boolean; // each chord swells twice, like someone asleep
}

// Chords that melt into each other, without a beat or a tune. The beats are seconds.
export function composeAmbient({ chords, seconds, glints = 0, breath }: Piece, bar: number, random: () => number = Math.random): Note[] {
  const [low, ...chord] = chords[bar % chords.length];
  const notes: Note[] = [{ instrument: 'drone', beat: 0, beats: seconds * 1.35, midi: low, volume: 0.6 }];
  const swells = breath ? 2 : 1, long = seconds / swells;
  const resting = random() < 0.6 ? Math.floor(random() * chord.length) : -1; // often one note stays out, so that no two rounds are alike
  for (let swell = 0; swell < swells; swell++) chord.forEach((midi, i) => {
    if (i === resting) return;
    // They come in one after the other, in any order.
    const late = breath ? random() * 0.5 : random() * long * 0.3;
    notes.push({ instrument: 'pad', beat: swell * long + late, beats: long * (1.25 + random() * 0.25), midi, volume: 0.4 + random() * 0.2 });
  });
  if (random() < glints) {
    const midi = chord[Math.floor(random() * chord.length)];
    notes.push({ instrument: 'glint', beat: seconds * (0.3 + random() * 0.5), beats: 6, midi: midi < 66 ? midi + 24 : midi + 12, volume: 0.2 + random() * 0.15 });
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
    tracks: [{ id: 'evening', title: 'Slow Evening', beatSeconds: BEAT_SECONDS, barBeats: BAR_BEATS, compose: composeBar, crackle: 0.12, drift: 7 }],
  },
  {
    title: 'Quiet Hours',
    tracks: [
      ambient('snow', 'Snow on the Roof', {
        chords: [[38, 57, 62, 64, 69], [43, 55, 62, 66, 69], [35, 54, 62, 66, 69], [43, 57, 59, 62, 66]], seconds: 16, bars: 16, glints: 0.5,
      }, { hz: 420, level: 0.035, depth: 0.7, seconds: 13 }),
      ambient('tide', 'Low Tide', {
        chords: [[41, 53, 60, 64, 67], [36, 55, 60, 62, 67], [38, 53, 57, 64, 65], [34, 53, 58, 62, 65]], seconds: 18, bars: 16, glints: 0.2,
      }, { hz: 700, level: 0.056, depth: 0.9, seconds: 9 }),
      ambient('rain', 'Rain on the Window', {
        chords: [[33, 57, 60, 64, 71], [41, 57, 60, 64, 67], [36, 55, 59, 64, 67], [40, 55, 59, 62, 66]], seconds: 15, bars: 16, glints: 0.35,
      }, { hz: 2600, level: 0.045, depth: 0.25, seconds: 21 }),
      ambient('lamp', 'Lamplight', {
        chords: [[39, 55, 58, 62, 65], [44, 55, 60, 63, 67], [36, 55, 58, 63, 65], [44, 56, 58, 63, 67]], seconds: 17, bars: 16, glints: 0.4,
      }),
      ambient('asleep', 'The Cat Is Asleep', {
        chords: [[40, 56, 59, 63, 66], [45, 56, 59, 61, 64], [37, 56, 59, 64, 66], [45, 57, 59, 64, 66]], seconds: 14, bars: 18, breath: true,
      }, { hz: 260, level: 0.032, depth: 0.8, seconds: 7 }),
    ],
  },
];

const ALL = ALBUMS.flatMap(a => a.tracks);
const after = (tracks: Track[], track: Track) => tracks[(tracks.indexOf(track) + 1) % tracks.length];

export const trackById = (id: string | null) => ALL.find(t => t.id === id) ?? ALL[0];
export const albumOf = (track: Track) => ALBUMS.find(a => a.tracks.includes(track))!;
// The one after it on all albums, and the one that follows by itself, which stays on the album.
export const nextTrack = (track: Track) => after(ALL, track);
export const nextOnAlbum = (track: Track) => after(albumOf(track).tracks, track);
