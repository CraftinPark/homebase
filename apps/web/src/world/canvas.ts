import {
  COLORS, GLOW_STOPS, WORLD_H, WORLD_W, type Figure, type Glow, type Lighting, type Painter, type Sprite,
} from '@homebase/core';

type Context = CanvasRenderingContext2D;

function newCanvas(width: number, height: number): Context {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  return canvas.getContext('2d')!;
}

const images = new WeakMap<Sprite, HTMLCanvasElement>();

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

// Returns a function that draws the light over the painted world. The light is made at the size of the art and then
// enlarged with it, so that it has the same pixels.
export function canvasLighting() {
  const shade = newCanvas(WORLD_W, WORLD_H);
  const shine = newCanvas(WORLD_W, WORLD_H);
  const panes = newCanvas(WORLD_W, WORLD_H);
  panes.imageSmoothingEnabled = false;
  // `before` is what can be in front of the window, such as a cat on its sill: the light of the room falls on it.
  return (g: Context, light: Lighting, before: readonly Pick<Figure, 'paint'>[]) => {
    panes.globalCompositeOperation = 'source-over';
    panes.clearRect(0, 0, WORLD_W, WORLD_H);
    light.panes.forEach(b => canvasPainter(panes).rect(b.color, b.x, b.y, b.w, b.h));
    panes.globalCompositeOperation = 'destination-out';
    before.forEach(figure => figure.paint(canvasPainter(panes)));

    shade.globalCompositeOperation = 'source-over';
    shade.fillStyle = light.ambient;
    shade.fillRect(0, 0, WORLD_W, WORLD_H);
    shade.globalCompositeOperation = 'lighter';
    light.pools.forEach(p => drawGlow(shade, p));
    shade.drawImage(panes.canvas, 0, 0);

    shine.clearRect(0, 0, WORLD_W, WORLD_H);
    shine.globalCompositeOperation = 'lighter';
    for (const { color, points } of light.beams) {
      shine.fillStyle = color;
      shine.beginPath();
      points.forEach(([x, y]) => shine.lineTo(x, y));
      shine.fill();
    }
    light.glows.forEach(p => drawGlow(shine, p));
    light.dust.forEach(b => canvasPainter(shine).rect(b.color, b.x, b.y, b.w, b.h));

    g.save();
    g.globalCompositeOperation = 'multiply';
    g.drawImage(shade.canvas, 0, 0);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(shine.canvas, 0, 0);
    g.restore();
  };
}
