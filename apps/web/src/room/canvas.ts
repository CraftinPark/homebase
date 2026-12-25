import {
  COLORS, GLOW_STOPS, ROOM_H, ROOM_W, type Glow, type Lighting, type Painter, type Sprite,
} from '@homebase/core';

type Context = CanvasRenderingContext2D;

function newCanvas(width: number, height: number): Context {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

const images = new Map<Sprite, HTMLCanvasElement>();

function imageOf(sprite: Sprite) {
  let image = images.get(sprite);
  if (!image) {
    const g = newCanvas(sprite[0].length, sprite.length);
    sprite.forEach((row, y) => [...row].forEach((letter, x) => {
      if (letter === '.') return;
      g.fillStyle = COLORS[letter];
      g.fillRect(x, y, 1, 1);
    }));
    image = g.canvas;
    images.set(sprite, image);
  }
  return image;
}

export const canvasPainter = (g: Context): Painter => ({
  rect(color, x, y, w, h) {
    g.fillStyle = color;
    g.fillRect(x, y, w, h);
  },
  sprite(sprite, x, y, from, to) {
    const image = imageOf(sprite);
    g.drawImage(image, 0, from, image.width, to - from, x, y + from, image.width, to - from);
  },
});

function drawGlow(g: Context, { x, y, radius, color, alpha }: Glow) {
  const gradient = g.createRadialGradient(x, y, 0, x, y, radius);
  for (const [at, part] of GLOW_STOPS) gradient.addColorStop(at, `rgba(${color},${alpha * part})`);
  g.fillStyle = gradient;
  g.fillRect(x - radius, y - radius, radius * 2, radius * 2);
}

// Returns a function that draws the light over a painted room.
export function canvasLighting() {
  const layer = newCanvas(ROOM_W, ROOM_H);
  return (g: Context, light: Lighting) => {
    layer.globalCompositeOperation = 'source-over';
    layer.fillStyle = light.ambient;
    layer.fillRect(0, 0, ROOM_W, ROOM_H);
    layer.globalCompositeOperation = 'lighter';
    light.pools.forEach(p => drawGlow(layer, p));

    const { rect } = canvasPainter(g);
    g.save();
    g.globalCompositeOperation = 'multiply';
    g.drawImage(layer.canvas, 0, 0);
    g.globalCompositeOperation = 'lighter';
    for (const { color, points } of light.beams) {
      g.fillStyle = color;
      g.beginPath();
      points.forEach(([x, y]) => g.lineTo(x, y));
      g.fill();
    }
    light.glows.forEach(p => drawGlow(g, p));
    g.globalCompositeOperation = 'source-over';
    light.solids.forEach(b => rect(b.color, b.x, b.y, b.w, b.h));
    g.globalCompositeOperation = 'lighter';
    light.sparkles.forEach(p => drawGlow(g, p));
    light.dust.forEach(b => rect(b.color, b.x, b.y, b.w, b.h));
    g.restore();
  };
}
