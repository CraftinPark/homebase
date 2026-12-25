import { COLORS, GLOW_STOPS, OUTSIDE, WORLD_H, WORLD_W, type Glow, type Lighting, type Painter, type Sprite } from '@homebase/core';
import { BlendMode, Skia, TileMode, type SkCanvas, type SkImage, type SkPaint } from '@shopify/react-native-skia';

// The same as canvas.ts of the web app, with Skia instead of a canvas.
const paints = new Map<string, SkPaint>();
function paintOf(color: string): SkPaint {
  let paint = paints.get(color);
  if (!paint) {
    if (paints.size > 3000) paints.clear(); // fading colors are always new ones
    paint = Skia.Paint();
    paint.setAntiAlias(false);
    paint.setColor(Skia.Color(color));
    paints.set(color, paint);
  }
  return paint;
}

const images = new Map<Sprite, SkImage>();
function imageOf(sprite: Sprite): SkImage {
  let image = images.get(sprite);
  if (!image) {
    const w = sprite[0].length, h = sprite.length, pixels = new Uint8Array(w * h * 4);
    sprite.forEach((row, y) => [...row].forEach((letter, x) => {
      if (letter === '.') return;
      const c = COLORS[letter], at = (y * w + x) * 4;
      pixels.set([1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), at);
      pixels[at + 3] = 255;
    }));
    image = Skia.Image.MakeImage({ width: w, height: h, colorType: 4, alphaType: 3 }, Skia.Data.fromBytes(pixels), w * 4)!;
    images.set(sprite, image);
  }
  return image;
}

export const skiaPainter = (g: SkCanvas): Painter => ({
  rect(color, x, y, w, h) { g.drawRect(Skia.XYWHRect(x, y, w, h), paintOf(color)); },
  sprite(sprite, x, y, from, to) {
    const image = imageOf(sprite), w = image.width();
    g.drawImageRect(image, Skia.XYWHRect(0, from, w, to - from), Skia.XYWHRect(x, y + from, w, to - from), paintOf('#000000'));
  },
});

function drawGlow(g: SkCanvas, { x, y, radius, color, alpha }: Glow) {
  const paint = Skia.Paint();
  paint.setBlendMode(BlendMode.Plus);
  paint.setShader(Skia.Shader.MakeRadialGradient({ x, y }, radius,
    GLOW_STOPS.map(([, part]) => Skia.Color(`rgba(${color},${alpha * part})`)), GLOW_STOPS.map(([at]) => at), TileMode.Clamp));
  g.drawRect(Skia.XYWHRect(x - radius, y - radius, radius * 2, radius * 2), paint);
}

const room = Skia.XYWHRect(0, 0, WORLD_W, WORLD_H);
const layer = (mode: BlendMode) => {
  const paint = Skia.Paint();
  paint.setBlendMode(mode);
  return paint;
};
const MULTIPLY = layer(BlendMode.Multiply), ADD = layer(BlendMode.Plus);

export function drawLight(g: SkCanvas, light: Lighting) {
  const { rect } = skiaPainter(g);
  g.save();
  g.clipRect(room, 1, false);
  g.saveLayer(MULTIPLY);
  rect(light.ambient, 0, 0, WORLD_W, WORLD_H);
  light.pools.forEach(p => drawGlow(g, p));
  light.panes.forEach(b => rect(b.color, b.x, b.y, b.w, b.h));
  g.restore();
  g.saveLayer(ADD);
  for (const { color, points } of light.beams) {
    const path = Skia.PathBuilder.Make();
    points.forEach(([x, y], i) => (i ? path.lineTo(x, y) : path.moveTo(x, y)));
    g.drawPath(path.close().build(), paintOf(color));
  }
  light.glows.forEach(p => drawGlow(g, p));
  light.dust.forEach(b => rect(b.color, b.x, b.y, b.w, b.h));
  g.restore();
  g.restore();
}

export const clear = (g: SkCanvas) => g.drawColor(Skia.Color(OUTSIDE));
