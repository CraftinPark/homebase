import { Skia, type SkPicture, type SkSurface } from '@shopify/react-native-skia';
import { useEffect, useRef } from 'react';
import { PixelRatio } from 'react-native';

// Only for looking at the app in a browser: drawn without the graphics card, so that it works in any.
export function Screen({ picture, width, height }: { picture: SkPicture; width: number; height: number }) {
  const canvas = useRef<HTMLCanvasElement>(null), surface = useRef<SkSurface | null>(null), dpr = PixelRatio.get();
  const w = Math.round(width * dpr), h = Math.round(height * dpr);
  useEffect(() => { surface.current = Skia.Surface.Make(w, h); }, [w, h]);
  useEffect(() => {
    const g = surface.current?.getCanvas();
    if (!g) return;
    g.save();
    g.scale(dpr, dpr);
    g.drawPicture(picture);
    g.restore();
    const pixels = surface.current!.makeImageSnapshot().readPixels() as Uint8Array | null;
    if (pixels) canvas.current!.getContext('2d')!.putImageData(new ImageData(new Uint8ClampedArray(pixels), w, h), 0, 0);
  }, [picture]);
  return <canvas ref={canvas} width={w} height={h} style={{ width, height }} />;
}
