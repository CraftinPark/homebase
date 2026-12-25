import {
  Walker, WORLD_H, WORLD_W, isLight, lightingAt, lightsAt, paintWorld, playerAt, roomBooks, skyAt, thingAt, type LightName, type Page,
} from '@homebase/core';
import { Skia, type SkPicture } from '@shopify/react-native-skia';
import * as Haptics from 'expo-haptics';
import { useEffect, useRef, useState } from 'react';
import { PixelRatio, StyleSheet, Text, View, useWindowDimensions } from 'react-native';
import { cat, savePets, store } from './saved';
import { Screen } from './Screen';
import { clear, drawLight, skiaPainter } from './skia';
import { styles } from './styles';

const EDGE = 6, VIEW_W = WORLD_W + EDGE * 2, VIEW_H = WORLD_H + EDGE * 2;
const HOLD_MS = 220;
const walker = new Walker();
let chosen: Partial<Record<LightName, boolean>> = {};
export const measured = { fps: 0, ms: 0 };

export function Room({ open }: { open: (page: Page) => void }) {
  const { width } = useWindowDimensions(), dpr = PixelRatio.get();
  const scale = Math.max(1, Math.floor(Math.min(width, 760) * dpr / VIEW_W)); // whole device pixels keep the art sharp
  const size = scale / dpr; // of an art pixel, in points
  const [picture, setPicture] = useState<SkPicture | null>(null);
  const [speed, setSpeed] = useState('');
  const finger = useRef<{ x: number; y: number; since: number; steering: boolean } | null>(null);
  const toRoom = (x: number, y: number) => ({ x: x / size - EDGE, y: y / size - EDGE });

  useEffect(() => {
    let frame = 0, count = 0, spent = 0, counted = performance.now(), savedAt = 0;
    function loop() {
      const now = performance.now(), started = now, held = finger.current;
      if (held && now - held.since > HOLD_MS) {
        held.steering = true;
        const to = toRoom(held.x, held.y);
        walker.steer(to.x - walker.at.x, to.y - walker.at.y);
      }
      const arrived = walker.update(now);
      if (arrived && !isLight(arrived) && arrived !== 'music') open(arrived);
      const snap = (at: number) => Math.round(at * scale) / scale;
      const hero = walker.view(), date = new Date(), sky = skyAt(date), lights = lightsAt(sky, chosen), data = store.get();
      hero.x = snap(hero.x);
      hero.y = snap(hero.y);
      cat.update(now, {
        hero: { ...walker.at, dir: walker.dir, moving: hero.moving }, sunny: sky.dark < 0.4, dark: sky.dark, music: false, lamp: lights.lamp > 0,
        gloomy: 0, storm: 0, room: Object.values(data.room).join(), clock: (date.getHours() + date.getMinutes() / 60) / 24,
      }, false);
      if (now - savedAt > 15_000) { savedAt = now; void savePets(); }

      const recorder = Skia.PictureRecorder(), g = recorder.beginRecording(Skia.XYWHRect(0, 0, VIEW_W * size, VIEW_H * size));
      clear(g);
      g.scale(size, size);
      g.translate(EDGE, EDGE);
      paintWorld(skiaPainter(g), {
        hero, pets: [cat.figure(now, snap)], sky, date, books: roomBooks(data.books), room: data.room, player: playerAt(false), lights, now, calm: false,
      });
      drawLight(g, lightingAt(sky, hero, now, false, 0, lights, data.room.clock));
      setPicture(recorder.finishRecordingAsPicture());

      spent += performance.now() - started;
      if (++count === 60) {
        measured.fps = 60_000 / (performance.now() - counted);
        measured.ms = spent / 60;
        setSpeed(`${measured.fps.toFixed(0)} fps, ${measured.ms.toFixed(1)} ms per frame`);
        count = spent = 0;
        counted = performance.now();
      }
      frame = requestAnimationFrame(loop);
    }
    frame = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(frame); walker.stop(); };
  }, [size]);

  function release(x: number, y: number) {
    const held = finger.current;
    finger.current = null;
    if (!held) return;
    if (held.steering) { walker.letGo(); return; }
    const at = toRoom(x, y), use = thingAt(at)?.opens;
    if (use && isLight(use)) {
      void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);
      chosen = { ...chosen, [use]: lightsAt(skyAt(new Date()), chosen)[use] === 0 };
    } else walker.tap(at);
  }

  return (
    <View style={local.page}>
      <View style={{ width: VIEW_W * size, height: VIEW_H * size }}
        onStartShouldSetResponder={() => true}
        onResponderGrant={({ nativeEvent: e }) => { finger.current = { x: e.locationX, y: e.locationY, since: performance.now(), steering: false }; }}
        onResponderMove={({ nativeEvent: e }) => { if (finger.current) Object.assign(finger.current, { x: e.locationX, y: e.locationY }); }}
        onResponderRelease={({ nativeEvent: e }) => release(e.locationX, e.locationY)}
        onResponderTerminate={() => { finger.current = null; walker.letGo(); }}>
        <View pointerEvents="none" style={StyleSheet.absoluteFill}>
          {picture && <Screen picture={picture} width={VIEW_W * size} height={VIEW_H * size} />}
        </View>
      </View>
      <Text style={[styles.muted, local.hint]}>Tap or hold where you want to go.{'\n'}Tap a lamp to turn it on or off.</Text>
      <Text style={styles.muted}>{speed}</Text>
    </View>
  );
}

const local = StyleSheet.create({
  page: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hint: { textAlign: 'center', marginVertical: 20 },
});
