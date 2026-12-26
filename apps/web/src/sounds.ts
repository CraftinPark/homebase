// Short, soft sounds for what is earned. They have their own audio context, because the music pauses its own.
const VOLUME = 0.5, IDLE_MS = 4000;
let context: AudioContext | null = null, out: GainNode;
let idle = 0;

// Call this in a click or key press the first time: browsers only allow sound that starts from one.
export function prepareSounds() {
  if (!context) {
    context = new AudioContext();
    out = context.createGain();
    out.gain.value = VOLUME;
    out.connect(context.destination);
  }
  clearTimeout(idle);
  idle = window.setTimeout(() => context!.suspend(), IDLE_MS);
  context.resume().catch(console.warn);
  return context;
}

const hz = (midi: number) => 440 * 2 ** ((midi - 69) / 12);

function note(type: OscillatorType, from: number, to: number, volume: number, length: number, delay = 0) {
  const c = prepareSounds(), at = c.currentTime + delay, o = c.createOscillator(), gain = c.createGain();
  o.type = type;
  o.frequency.setValueAtTime(from, at);
  o.frequency.exponentialRampToValueAtTime(to, at + length * 0.6);
  gain.gain.setValueAtTime(0.0001, at);
  gain.gain.linearRampToValueAtTime(volume, at + 0.006);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  o.connect(gain).connect(out);
  o.start(at);
  o.stop(at + length);
}

// The lid pops off.
export function playOpen() {
  note('sine', 190, 520, 0.35, 0.16);
  [72, 76, 79].forEach((midi, i) => note('triangle', hz(midi), hz(midi), 0.12, 0.3, 0.07 + i * 0.05));
}

// One coin lands. Each is a little higher than the one before.
export function playCoin(i: number, delay = 0) {
  const midi = 83 + Math.min(i, 9) * 0.5;
  note('triangle', hz(midi), hz(midi), 0.12, 0.07, delay);
  note('triangle', hz(midi + 5), hz(midi + 5), 0.14, 0.22, delay + 0.045);
}

export const playXp = (i: number, delay = 0) => note('sine', hz(76 + i * 2), hz(77 + i * 2), 0.12, 0.2, delay);

export function playLevelUp() {
  [67, 72, 76, 79, 84].forEach((midi, i) => note('triangle', hz(midi), hz(midi), 0.2, i === 4 ? 0.9 : 0.3, i * 0.09));
}
