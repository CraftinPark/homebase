import { BAR_BEATS, BEAT_SECONDS, composeBar, levelsOf, type Levels, type Note } from '@homebase/core';
import { useSyncExternalStore } from 'react';

const KEY = 'homebase-music'; // there while the music is on, so that it goes on after a reload
const VOLUME = 0.5;
const AHEAD = 2.5; // seconds scheduled in advance, because timers are slow in a background tab

let context: AudioContext | null = null;
let noise: AudioBuffer, crackle: AudioBuffer, room: AudioBuffer;
interface Session { stop(): void; levels(): Levels }
let playing: Session | null = null;
let sounding: Session | null = null; // the last one started, until it has faded out
let suspendTimer = 0;
const listeners = new Set<() => void>();

function makeBuffer(seconds: number, sample: (t: number) => number) {
  const buffer = context!.createBuffer(1, Math.floor(seconds * context!.sampleRate), context!.sampleRate);
  const data = buffer.getChannelData(0);
  for (let i = 0; i < data.length; i++) data[i] = sample(i / data.length);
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
  }
  clearTimeout(suspendTimer);
  return context.resume().catch(console.warn);
}

function start() {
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
  echo.buffer = room;
  echoLevel.gain.value = 0.35;
  echo.connect(echoLevel).connect(soft);

  // The pitch drifts slowly, like a record that isn't quite even.
  const drift = c.createOscillator(), driftDepth = c.createGain();
  drift.frequency.value = 0.6;
  driftDepth.gain.value = 7;
  drift.connect(driftDepth);
  drift.start();
  const record = c.createBufferSource(), recordLevel = c.createGain();
  record.buffer = crackle;
  record.loop = true;
  recordLevel.gain.value = 0.35;
  record.connect(recordLevel).connect(soft);
  record.start();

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

  function play({ instrument, beats, midi, volume }: Note, at: number) {
    const frequency = 440 * 2 ** ((midi - 69) / 12), length = beats * BEAT_SECONDS;
    if (instrument === 'keys' || instrument === 'lead') {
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
    // After a long pause, such as a sleeping laptop, go on from now.
    if (barAt < c.currentTime) barAt = c.currentTime + 0.1;
    while (barAt < c.currentTime + AHEAD) {
      for (const note of composeBar(bar)) play(note, barAt + note.beat * BEAT_SECONDS);
      bar++;
      barAt += BAR_BEATS * BEAT_SECONDS;
    }
  }
  schedule();
  const timer = window.setInterval(schedule, 500);

  const session: Session = {
    levels() {
      meter.getFloatFrequencyData(spectrum);
      return levelsOf(spectrum, c.sampleRate / meter.fftSize);
    },
    stop() {
      clearInterval(timer);
      fall.gain.setTargetAtTime(0, c.currentTime, 0.4);
      suspendTimer = window.setTimeout(() => { if (!playing) c.suspend(); }, 2700);
      setTimeout(() => {
        out.disconnect();
        drift.stop();
        record.stop();
        if (sounding === session) sounding = null;
      }, 2500);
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
    playing = start();
  }
  if (playing) localStorage.setItem(KEY, 'on');
  else localStorage.removeItem(KEY);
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
