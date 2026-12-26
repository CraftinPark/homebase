import { describe, expect, it } from 'vitest';
import { ALBUMS, albumFacts, albumOf, nextOnAlbum, nextTrack, previousTrack, trackById, trackLength } from './index';

const all = ALBUMS.flatMap(a => a.tracks);
const [lofi, quiet] = ALBUMS;

describe('tracks', () => {
  it('finds a track, or the first one for an unknown name', () => {
    expect(new Set(all.map(t => t.id)).size).toBe(all.length);
    for (const t of all) expect(trackById(t.id)).toBe(t);
    expect(trackById(null)).toBe(all[0]);
    expect(trackById('gone')).toBe(all[0]);
  });
  it('skips through all albums, but stays on the album by itself', () => {
    expect(nextTrack(lofi.tracks[0])).toBe(quiet.tracks[0]);
    expect(nextTrack(all[all.length - 1])).toBe(all[0]);
    for (const t of all) expect(previousTrack(nextTrack(t))).toBe(t);
    for (const t of all) expect(albumOf(nextOnAlbum(t))).toBe(albumOf(t));
    expect(nextOnAlbum(quiet.tracks[quiet.tracks.length - 1])).toBe(quiet.tracks[0]);
  });
  it('says how long tracks and albums are', () => {
    expect(trackLength(quiet.tracks[0])).toBe('4:16');
    expect(trackLength(lofi.tracks[0])).toBe('∞');
    expect(albumFacts(quiet)).toBe('Ambient · 5 tracks · 22 min');
    expect(albumFacts(lofi)).toBe('Lofi · 1 track');
  });
  it('has a square cover for every album, with only its own colors', () => {
    for (const { cover } of ALBUMS) {
      expect(cover.rows.length).toBe(16);
      for (const row of cover.rows) expect(row.length === 16 && [...row].every(c => c in cover.colors)).toBe(true);
    }
  });
  it('starts every note inside its bar', () => {
    for (const t of all) for (let bar = 0; bar < 60; bar++) for (const n of t.compose(bar)) {
      expect(n.beat).toBeGreaterThanOrEqual(0);
      expect(n.beat).toBeLessThan(t.barBeats);
      expect(n.beats).toBeGreaterThan(0);
      expect(n.volume > 0 && n.volume <= 1 && n.midi > 24 && n.midi < 96 || ['kick', 'snare', 'hat'].includes(n.instrument)).toBe(true);
    }
  });
  it('has no beat and no tune on the ambient album, and silence after every chord', () => {
    for (const t of quiet.tracks) for (let bar = 0; bar < t.bars!; bar++) {
      const notes = t.compose(bar);
      expect(notes.every(n => ['pad', 'drone', 'glint'].includes(n.instrument))).toBe(true);
      expect(notes.filter(n => n.instrument === 'glint').length).toBeLessThanOrEqual(1);
      expect(notes.length).toBeGreaterThan(0);
      expect(Math.max(...notes.map(n => n.beat + n.beats))).toBeLessThanOrEqual(t.barBeats - 5 + 1e-9);
    }
  });
});
