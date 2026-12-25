const parse = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));
export function mix(a, b, t) {
  const p = parse(a), q = parse(b);
  return '#' + p.map((v, i) => Math.round(v + (q[i] - v) * t).toString(16).padStart(2, '0')).join('');
}

// hour, sky top, sky bottom, light in the room, how dark it is (0 to 1: how far the lamps are on)
const DAY = [
  [0, '#0b1030', '#1c2350', '#4c5190', 1],
  [5, '#0b1030', '#1c2350', '#4c5190', 1],
  [6.5, '#5a5a9a', '#f0a080', '#b39cba', 0.6],
  [8, '#7fc4ee', '#cfeaf5', '#fff4e4', 0],
  [12, '#6dbcf0', '#bfe6fa', '#ffffff', 0],
  [16.5, '#7ab8e8', '#f5dcb0', '#fff0d8', 0],
  [18.5, '#6a4f9a', '#f58a58', '#d49c98', 0.7],
  [20, '#1c2050', '#4a3a70', '#6a6298', 1],
  [21.5, '#0b1030', '#1c2350', '#4c5190', 1],
  [24, '#0b1030', '#1c2350', '#4c5190', 1],
];

export function skyAt(date) {
  const hour = date.getHours() + date.getMinutes() / 60;
  const i = DAY.findIndex(k => k[0] > hour);
  const a = DAY[i - 1], b = DAY[i];
  const t = (hour - a[0]) / (b[0] - a[0]);
  return { top: mix(a[1], b[1], t), bottom: mix(a[2], b[2], t), room: mix(a[3], b[3], t), dark: a[4] + (b[4] - a[4]) * t };
}

// x, y, radius, color as r,g,b, strength of the light, strength of the glow around the bulb.
// `always` lights shine a little in the daytime too.
const LAMPS = [
  { x: 200, y: 31, radius: 92, color: '255,190,110', light: 0.8, glow: 0.3 },
  { x: 168, y: 35, radius: 46, color: '255,205,130', light: 0.6, glow: 0.3 },
  { x: 150, y: 32, radius: 34, color: '110,200,255', light: 0.5, glow: 0.26, always: 0.3 },
  { x: 152, y: 13, radius: 22, color: '111,242,208', light: 0.4, glow: 0.3, always: 0.4 },
];
const BULBS = Array.from({ length: 16 }, (_, i) => ({
  x: 8 + i * 16, y: 3 + (i % 2) * 2, color: ['255,196,110', '255,150,120', '255,226,150'][i % 3],
}));

function glow(g, x, y, radius, color, alpha) {
  const grad = g.createRadialGradient(x, y, 0, x, y, radius);
  grad.addColorStop(0, `rgba(${color},${alpha})`);
  grad.addColorStop(0.4, `rgba(${color},${alpha * 0.42})`);
  grad.addColorStop(1, `rgba(${color},0)`);
  g.fillStyle = grad;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// Returns a function that lights an already painted room: darken it, except near lamps, then add glow.
export function makeLighting(W, H) {
  const layer = document.createElement('canvas');
  layer.width = W;
  layer.height = H;
  const l = layer.getContext('2d');

  return (g, sky, now, hero) => {
    const flicker = i => 1 + 0.03 * Math.sin(now / 700 + i * 2);
    const level = lamp => Math.max(sky.dark, lamp.always || 0);

    l.globalCompositeOperation = 'source-over';
    l.fillStyle = sky.room;
    l.fillRect(0, 0, W, H);
    l.globalCompositeOperation = 'lighter';
    LAMPS.forEach((p, i) => glow(l, p.x, p.y, p.radius, p.color, p.light * level(p) * flicker(i)));
    // A soft light goes with the hero, so that they stand out at night.
    glow(l, hero.x, hero.y, 44, '255,214,170', 0.62 * sky.dark);
    BULBS.forEach(b => glow(l, b.x, b.y, 20, b.color, 0.35 * sky.dark));

    g.save();
    g.globalCompositeOperation = 'multiply';
    g.drawImage(layer, 0, 0);

    g.globalCompositeOperation = 'lighter';
    // Sun or moonlight falling through the window onto the floor.
    g.fillStyle = sky.dark > 0.5 ? 'rgba(120,150,255,.09)' : `rgba(255,226,150,${0.17 * (1 - sky.dark)})`;
    for (const x of [76, 97]) {
      g.beginPath();
      g.moveTo(x, 50);
      g.lineTo(x + 19, 50);
      g.lineTo(x + 1, 128);
      g.lineTo(x - 26, 128);
      g.fill();
    }
    LAMPS.forEach((p, i) => glow(g, p.x, p.y, p.radius * 0.5, p.color, p.glow * level(p) * flicker(i)));

    g.globalCompositeOperation = 'source-over';
    for (const b of BULBS) {
      g.fillStyle = 'rgba(29,24,48,.6)';
      g.fillRect(b.x - 8, 2, 16, 1);
      g.fillStyle = `rgb(${b.color})`;
      g.fillRect(b.x, b.y, 2, 2);
    }
    g.globalCompositeOperation = 'lighter';
    BULBS.forEach((b, i) => {
      const twinkle = 0.75 + 0.25 * Math.sin(now / 900 + i * 1.9);
      glow(g, b.x + 1, b.y + 1, 9, b.color, 0.5 * Math.max(0.15, sky.dark) * twinkle);
    });
    // Dust drifting in the light.
    if (now) for (let i = 0; i < 12; i++) {
      const x = 56 + (i * 37 + now / (260 + i * 23)) % 100;
      const y = 50 + (i * 29 + now / (420 + i * 31)) % 80;
      g.fillStyle = `rgba(255,236,190,${0.22 + 0.18 * Math.sin(now / 1100 + i)})`;
      g.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
    g.restore();
  };
}
