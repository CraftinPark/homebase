import {
  COLORS, GLOW_STOPS, WORLD_H, WORLD_W, paintSunlight, sunDirection, sunnyBox, type Glow, type Lighting, type Painter, type Scene, type Sprite,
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
  const sun = newCanvas(1, 1), sunRect = canvasPainter(sun).rect;
  const erase = (g: Context): Painter => {
    const p = canvasPainter(g);
    const taking = <A extends unknown[]>(draw: (...a: A) => void) => (...a: A) => {
      g.globalCompositeOperation = 'destination-out';
      draw(...a);
      g.globalCompositeOperation = 'source-over';
    };
    return { rect: taking(p.rect), sprite: taking(p.sprite) };
  };
  const noSun = erase(sun);
  return (g: Context, light: Lighting, scene: Scene) => {
    panes.globalCompositeOperation = 'source-over';
    panes.clearRect(0, 0, WORLD_W, WORLD_H);
    light.panes.forEach(b => canvasPainter(panes).rect(b.color, b.x, b.y, b.w, b.h));
    panes.globalCompositeOperation = 'destination-out';
    // Pets can be in front of the window, such as a cat on its sill: the light of the room falls on them.
    scene.pets.forEach(figure => figure.paint(canvasPainter(panes)));

    shade.globalCompositeOperation = 'source-over';
    shade.fillStyle = light.ambient;
    shade.fillRect(0, 0, WORLD_W, WORLD_H);
    shade.globalCompositeOperation = 'lighter';
    light.pools.forEach(p => drawGlow(shade, p));
    shade.drawImage(panes.canvas, 0, 0);

    shine.clearRect(0, 0, WORLD_W, WORLD_H);
    shine.globalCompositeOperation = 'lighter';
    light.glows.forEach(p => drawGlow(shine, p));
    light.dust.forEach(b => canvasPainter(shine).rect(b.color, b.x, b.y, b.w, b.h));

    // As large as on the screen, because those who walk are between whole pixels of the art.
    const lit = sunnyBox(sunDirection(scene.sky)), scale = g.getTransform().a, wide = lit.w * scale, high = lit.h * scale;
    if (sun.canvas.width !== wide || sun.canvas.height !== high) {
      sun.canvas.width = wide;
      sun.canvas.height = high;
    } else {
      sun.setTransform(1, 0, 0, 1, 0, 0);
      sun.clearRect(0, 0, wide, high);
    }
    sun.setTransform(scale, 0, 0, scale, -lit.x * scale, -lit.y * scale);
    sun.imageSmoothingEnabled = false;
    paintSunlight(sunRect, noSun, light.sun, scene);

    g.save();
    g.globalCompositeOperation = 'multiply';
    g.drawImage(shade.canvas, 0, 0);
    g.globalCompositeOperation = 'color-dodge';
    g.drawImage(sun.canvas, lit.x, lit.y, lit.w, lit.h);
    g.globalCompositeOperation = 'lighter';
    g.drawImage(shine.canvas, 0, 0);
    g.restore();
  };
}
