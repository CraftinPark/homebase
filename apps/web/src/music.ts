import { levelsOf, nextOnAlbum, trackById, type Levels, type Note, type Track } from '@homebase/core';
import { useSyncExternalStore } from 'react';

const KEY = 'homebase-music'; // there while the music is on, so that it goes on after a reload
const TRACK_KEY = 'homebase-track'; // the one chosen last
const VOLUME = 0.5;
const AHEAD = 2.5; // seconds scheduled in advance, because timers are slow in a background tab

let context: AudioContext | null = null;
let noise: AudioBuffer, crackle: AudioBuffer, room: AudioBuffer, hall: AudioBuffer, wind: AudioBuffer;
interface Session { stop(slowness?: number): void; levels(): Levels }
let track = trackById(localStorage.getItem(TRACK_KEY));
let playing: Session | null = null;
let sounding: Session | null = null; // the last one started, until it has faded out
let suspendTimer = 0;
const listeners = new Set<() => void>();

function makeBuffer(seconds: number, sample: (t: number) => number, channels = 1) {
  const buffer = context!.createBuffer(channels, Math.floor(seconds * context!.sampleRate), context!.sampleRate);
  for (let channel = 0; channel < channels; channel++) {
    const data = buffer.getChannelData(channel);
    for (let i = 0; i < data.length; i++) data[i] = sample(i / data.length);
  }
  return buffer;
}

// Call this in a click or key press: browsers only allow sound that starts from one.
function prepareMusic() {
  if (!context) {
    context = new AudioContext();
    const random = () => Math.random() * 2 - 1;
    noise = makeBuffer(1, random);
    let pop = 0;
    crackle = makeBuffer(7, () => {
      if (Math.random() < 0.00012) pop = random();
      pop *= -0.7;
      return pop * 0.5 + random() * 0.012;
    });
    room = makeBuffer(1.8, t => random() * (1 - t) ** 3);
    hall = makeBuffer(5, t => random() * Math.min(1, t * 40) * (1 - t) ** 4, 2);
    wind = makeBuffer(11, random, 2);
  }
  clearTimeout(suspendTimer);
  return context.resume().catch(console.warn);
}

function start(track: Track) {
  prepareMusic();
  const c = context!;
  // The needle lands first, and then the music slowly gets louder. Stopping has its own gain, because it can come
  // while the first one is still rising.
  const rise = c.createGain(), fall = c.createGain(), out = c.createGain();
  rise.gain.setValueAtTime(0, c.currentTime);
  rise.gain.setValueAtTime(0, c.currentTime + 0.9);
  rise.gain.linearRampToValueAtTime(1, c.currentTime + 3.4);
  out.gain.value = VOLUME;
  const limit = c.createDynamicsCompressor();
  const soft = c.createBiquadFilter(); // the muffled sound of an old record
  soft.type = 'lowpass';
  soft.frequency.value = 3400;
  soft.connect(limit).connect(rise).connect(fall).connect(out).connect(c.destination);
  const meter = c.createAnalyser();
  meter.fftSize = 2048;
  meter.smoothingTimeConstant = 0.6;
  fall.connect(meter);
  const spectrum = new Float32Array(meter.frequencyBinCount);
  const echo = c.createConvolver(), echoLevel = c.createGain();
  echo.buffer = track.hall ? hall : room;
  echoLevel.gain.value = track.hall ? 0.8 : 0.35;
  echo.connect(echoLevel).connect(soft);

  // The pitch drifts slowly, like a record that isn't quite even.
  const drift = c.createOscillator(), driftDepth = c.createGain();
  drift.frequency.value = 0.6;
  driftDepth.gain.value = track.drift;
  drift.connect(driftDepth);
  drift.start();
  const record = c.createBufferSource(), recordLevel = c.createGain();
  record.buffer = crackle;
  record.loop = true;
  recordLevel.gain.value = track.crackle;
  record.connect(recordLevel).connect(soft);
  record.start();
  const endless: AudioScheduledSourceNode[] = [drift, record];
  if (track.air) {
    const { hz, level, depth, seconds } = track.air;
    const air = c.createBufferSource(), around = c.createBiquadFilter(), loud = c.createGain(), swell = c.createOscillator(), swellDepth = c.createGain();
    air.buffer = wind;
    air.loop = true;
    around.type = 'bandpass';
    around.frequency.value = hz;
    around.Q.value = 0.6;
    loud.gain.value = level;
    swell.frequency.value = 1 / seconds;
    swellDepth.gain.value = level * depth;
    swell.connect(swellDepth).connect(loud.gain);
    air.connect(around).connect(loud).connect(soft);
    air.start();
    swell.start();
    endless.push(air, swell);
  }

  // Louder at once, and then fading away.
  function pluck(at: number, volume: number, attack: number, length: number) {
    const gain = c.createGain();
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.linearRampToValueAtTime(volume, at + attack);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
    gain.connect(soft);
    return gain;
  }
  function tone(type: OscillatorType, frequency: number, at: number, length: number, to: AudioNode) {
    const o = c.createOscillator();
    o.type = type;
    o.frequency.setValueAtTime(frequency, at);
    driftDepth.connect(o.detune);
    o.connect(to);
    o.start(at);
    o.stop(at + length);
    o.onended = () => driftDepth.disconnect(o.detune);
    return o;
  }
  function hiss(type: BiquadFilterType, frequency: number, at: number, length: number, to: AudioNode) {
    const source = c.createBufferSource(), filter = c.createBiquadFilter();
    source.buffer = noise;
    filter.type = type;
    filter.frequency.value = frequency;
    source.connect(filter).connect(to);
    source.start(at, Math.random() * 0.5, length);
  }

  // Rises and falls so slowly that it has no beginning: two voices, a little out of tune with each other.
  function pad(frequency: number, at: number, length: number, volume: number) {
    const gain = c.createGain(), dull = c.createBiquadFilter(), side = c.createStereoPanner();
    gain.gain.setValueAtTime(0, at);
    gain.gain.linearRampToValueAtTime(volume * 0.2, at + length * 0.2); // gently, because it comes out of silence
    gain.gain.linearRampToValueAtTime(volume, at + length * 0.45);
    gain.gain.linearRampToValueAtTime(volume * 0.25, at + length * 0.75);
    gain.gain.linearRampToValueAtTime(0, at + length);
    dull.type = 'lowpass';
    dull.frequency.setValueAtTime(frequency * 1.5, at);
    dull.frequency.linearRampToValueAtTime(frequency * 3, at + length * 0.5); // it opens a little in the middle
    dull.frequency.linearRampToValueAtTime(frequency * 1.5, at + length);
    side.pan.value = Math.random() - 0.5;
    dull.connect(gain).connect(side).connect(soft);
    side.connect(echo);
    for (const cents of [-5, 5]) tone('sawtooth', frequency * 2 ** (cents / 1200), at, length, dull);
  }

  function play({ instrument, beats, midi, volume }: Note, at: number) {
    const frequency = 440 * 2 ** ((midi - 69) / 12), length = beats * track.beatSeconds;
    if (instrument === 'pad') {
      pad(frequency, at, length, volume * 0.13);
    } else if (instrument === 'drone') {
      pad(frequency, at, length, volume * 0.22);
    } else if (instrument === 'glint') {
      const gain = pluck(at, volume * 0.12, 0.25, length);
      gain.connect(echo);
      tone('sine', frequency, at, length, gain);
    } else if (instrument === 'keys' || instrument === 'lead') {
      const gain = pluck(at, volume * 0.2, 0.03, length + 0.4);
      gain.connect(echo);
      tone('triangle', frequency, at, length + 0.4, gain);
      tone('sine', frequency * 2, at, length * 0.5, pluck(at, volume * 0.05, 0.005, length * 0.5));
    } else if (instrument === 'bass') {
      tone('sine', frequency, at, length + 0.1, pluck(at, volume * 0.42, 0.02, length + 0.1));
    } else if (instrument === 'kick') {
      tone('sine', 120, at, 0.3, pluck(at, volume * 0.6, 0.004, 0.3)).frequency.exponentialRampToValueAtTime(44, at + 0.12);
    } else if (instrument === 'snare') {
      hiss('bandpass', 1700, at, 0.2, pluck(at, volume * 0.4, 0.003, 0.2));
    } else {
      hiss('highpass', 6000, at, 0.06, pluck(at, volume * 0.3, 0.002, 0.06));
    }
  }

  let bar = 0, barAt = c.currentTime + 1.4;
  function schedule() {
    if (bar === track.bars) {
      if (c.currentTime >= barAt) playTrack(nextOnAlbum(track), 2);
      return;
    }
    // After a long pause, such as a sleeping laptop, go on from now.
    if (barAt < c.currentTime) barAt = c.currentTime + 0.1;
    while (barAt < c.currentTime + AHEAD && bar !== track.bars) {
      for (const note of track.compose(bar)) play(note, barAt + note.beat * track.beatSeconds);
      bar++;
      barAt += track.barBeats * track.beatSeconds;
    }
  }
  schedule();
  const timer = window.setInterval(schedule, 500);

  const session: Session = {
    levels() {
      meter.getFloatFrequencyData(spectrum);
      return levelsOf(spectrum, c.sampleRate / meter.fftSize);
    },
    stop(slowness = 0.4) {
      clearInterval(timer);
      fall.gain.setTargetAtTime(0, c.currentTime, slowness);
      clearTimeout(suspendTimer);
      suspendTimer = window.setTimeout(() => { if (!playing) c.suspend(); }, 2700);
      setTimeout(() => {
        out.disconnect();
        endless.forEach(source => source.stop());
        if (sounding === session) sounding = null;
      }, slowness * 6250);
    },
  };
  sounding = session;
  return session;
}

export const isPlaying = () => playing !== null;

// How loud the parts of the sound are right now, also while it fades out.
export const musicLevels = (): Levels => sounding?.levels() ?? [0, 0, 0];

export function toggleMusic() {
  stopWaiting();
  if (playing) {
    const old = playing;
    playing = null;
    old.stop();
  } else {
    playing = start(track);
  }
  if (playing) localStorage.setItem(KEY, 'on');
  else localStorage.removeItem(KEY);
  listeners.forEach(listener => listener());
}

// Goes over to another track, or starts with it.
export function playTrack(next: Track, slowness?: number) {
  track = next;
  localStorage.setItem(TRACK_KEY, next.id);
  if (!playing) {
    toggleMusic();
    return;
  }
  playing.stop(slowness);
  playing = start(next);
  listeners.forEach(listener => listener());
}

// After a reload, the music goes on by itself if the browser allows it, else with the first click or key press.
let waiting: AbortController | null = null;
function stopWaiting() {
  waiting?.abort();
  waiting = null;
}
function goOn() {
  if (waiting) toggleMusic();
}
if (localStorage.getItem(KEY)) {
  waiting = new AbortController();
  const { signal } = waiting;
  let touched = false;
  // A press can unblock the sound before its click arrives. Wait for the click, which may be on the record player itself.
  window.addEventListener('pointerdown', () => { touched = true; }, { signal, capture: true });
  for (const type of ['click', 'keydown']) window.addEventListener(type, () => { touched = true; prepareMusic().then(goOn); }, { signal });
  prepareMusic().then(() => { if (!touched) goOn(); });
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => { listeners.delete(listener); };
}
export const usePlaying = () => useSyncExternalStore(subscribe, isPlaying);
export const useTrack = () => useSyncExternalStore(subscribe, () => track);
