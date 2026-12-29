import {
  BEDSIDE, BEDTIME_MS, DAILY_GIFT, GIFT, LIGHTS, hasGift, openGift, today, bedLights, bedPlace, blendLighting, distance, goToSleep, OUTSIDE, PAGES, THINGS, WORLD_H, WORLD_W, Walker, coverOf, isLight, lightingAt, paintTint, paintWorld, playerAt, roomBible, roomBooks, roomTodos,
  stepPlayer, thingAt, thingNamed, topOf,
  type Data, type Dir, type Scene, type Thing, type Use, shineOn, sunDirection, sunnyFloor,
} from '@homebase/core';
import { useLayoutEffect, useRef, useState } from 'react';
import { toggleLight, useLights } from '../lights';
import { isPlaying, musicLevels, toggleMusic, usePlaying } from '../music';
import { currentPage, openPage } from '../navigation';
import { pets, savePets } from '../pets';
import { reward } from '../rewards';
import { playOpen } from '../sounds';
import { store, useData } from '../store';
import { localSky } from '../weather';
import { canvasLighting, canvasPainter } from './canvas';
import { Customize } from './Customize';
import { Sides } from './Sides';
import { Asleep } from './Asleep';
import { ThingName, type Tip } from './ThingName';

const EDGE = 6; // the wall around the room, in art pixels
const VIEW_W = WORLD_W + EDGE * 2, VIEW_H = WORLD_H + EDGE * 2;
const MAX_WIDTH = 760; // of the room on the page, in CSS pixels
const HINT_HEIGHT = 72, CUE_HEIGHT = 56; // kept free below the room for the text and the way down to Customize
const MUSIC_HEIGHT = 36; // of the strip that says what plays on a phone, as in nowPlaying.css
const GIFT_OPEN_MS = 1300, GIFT_NEAR = 24; // how long the open gift stays, and how near the hero is for the keys to open it
const inGift = ({ x, y }: { x: number; y: number }) => Math.abs(x - GIFT.x) < 12 && y > GIFT.y - 20 && y < GIFT.y + 5; // easy to hit with a finger
type Near = Use | 'gift';
const BIBLE_CASE = thingNamed('bible');
const OUT_OF_VIEW = 12; // CSS pixels from the edge of the screen, where a name can't point at its object any more
const TINT = 0.22, TINT_IN_MS = 180, TINT_OUT_MS = 300; // how strong a light under the mouse is tinted, and how fast
const HOLD_MS = 220; // a press longer than this steers instead of choosing a spot
const FOLLOW_MS = 350; // how far the view stays behind the hero, where the room is wider than the screen
const KEYS: Record<string, Dir> = {
  arrowup: 'up', w: 'up', arrowdown: 'down', s: 'down',
  arrowleft: 'left', a: 'left', arrowright: 'right', d: 'right',
};

const TIP_STAYS_MS = 300; // time to move the mouse from the record player to its label, which is a button

// All names show for a while when the website opens, and as long as the help button is held.
const NAMES_AT_START_MS = 5000, NAMES_AFTER_TAP_MS = 2500, SHORT_TAP_MS = 300;
let namesFor = NAMES_AT_START_MS; // how much longer; not again when you come back to the room
const NAMED = [...new Set(THINGS.flatMap(t => (t.opens && !isLight(t.opens) ? [t.opens] : [])))];

// The room is still there while it fades to black, but can't be used any more.
const isLeaving = () => currentPage() !== 'home';

const isAsleep = () => store.get().rest.asleep;
const GET_UP_SPEED = 1.7; // getting up is going to bed backward, and faster

// Lights and music are used from anywhere, without walking to them.
const isDirect = (use: Use) => use === 'music' || isLight(use);

const isTyping = (e: KeyboardEvent) => e.target instanceof Element && e.target.closest('input:not([type=checkbox]), select, textarea, dialog') !== null;

function act(use: Use) {
  if (use === 'music') toggleMusic();
  else if (isLight(use)) toggleLight(use);
}

// Kept between visits to the page, so that you come back to where you were standing.
const walker = new Walker();

// The bookshelf and the table share one name, over the table and beside the shelf.
function tipFor(use: Use, scene: Scene): Tip {
  const shelf = use === 'books' ? thingNamed('shelf') : undefined;
  const top = topOf(THINGS.find(t => t.opens === use && t !== shelf)!, scene);
  return {
    use, x: (top.x + EDGE) / VIEW_W * 100, y: (top.y + EDGE) / VIEW_H * 100,
    side: shelf && (shelf.hit.x + shelf.hit.w + EDGE) / VIEW_W * 100,
  };
}

function runWorld(box: HTMLElement, canvas: HTMLCanvasElement, onWalk: () => void, onNear: (page: Near | null) => void, onTip: (tip: Tip | null) => void, onAllNames: (tips: Tip[] | null) => void, onBed: (inBed: boolean) => void) {
  const g = canvas.getContext('2d')!;
  const painter = canvasPainter(g);
  const drawLight = canvasLighting();
  const phone = matchMedia('(max-width: 560px)'); // as in phone.css
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  let pointer: { id: number; x: number; y: number; since: number; steering: boolean; left: number; direct?: Near } | null = null;
  let mouse: { x: number; y: number } | null = null; // where it hovers over the room
  const tints = new Map<Thing, number>(); // how far each has appeared, from 0 to 1
  let named: Use | null = null; // what the name that shows is for
  let helpSince: number | null = null, allNamed = false; // since when the help button is held, and whether all names show
  let onLabel = false, lastNamed = 0; // whether the mouse is on the label, and when it was last on it or its object
  let lastFrame = 0;
  let player = playerAt(isPlaying());
  let scale = 1; // device pixels per art pixel
  let left: number | null = null; // where the view starts, in art pixels from the left of the outer wall
  let frameId = 0;
  let bedtime = 0, toBed = false; // how far going to bed is, and whether the hero is on the way there
  if (isAsleep()) {
    bedtime = BEDTIME_MS;
    walker.at = BEDSIDE;
  }
  onBed(bedtime > 0);
  let resting = false; // the screen is black, so there is nothing to draw

  // What the bookshelves and the cork board show, worked out again only when the data changes.
  let data: Data | null = null, books = roomBooks([]), todos = roomTodos([]), bible = roomBible(store.get());
  function shownData() {
    if (data !== store.get()) {
      data = store.get();
      books = roomBooks(data.books);
      todos = roomTodos(data.todos);
      bible = roomBible(data);
    }
    return { books, todos, bible };
  }

  let giftOpened: number | null = null; // when, until it is gone
  let day = '', giftData: Data | null = null, gift = false; // looked up again only when the day or the data changes
  function hasGiftNow() {
    const now = today();
    if (day !== now || giftData !== store.get()) {
      day = now;
      giftData = store.get();
      gift = hasGift(giftData, now);
    }
    return gift;
  }
  function takeGift() {
    if (!hasGiftNow() || isBusy() || isLeaving()) return;
    giftOpened = performance.now();
    playOpen(); // in the click itself, which allows the sound
    const b = canvas.getBoundingClientRect(), px = b.width / canvas.width * scale;
    reward(d => openGift(d), { x: b.left + (GIFT.x + EDGE - (left ?? 0)) * px, y: b.top + (GIFT.y + EDGE - GIFT.h / 2) * px });
  }
  const nearNow = (): Near | null => walker.facing()
    ?? (hasGiftNow() && !walker.moving && Math.hypot(walker.at.x - GIFT.x, walker.at.y - GIFT.y) < GIFT_NEAR ? 'gift' : null);

  // Uses the object in front of the hero.
  function open(use: Near) {
    if (isLeaving()) return;
    letGo();
    if (use === 'gift') {
      takeGift();
      return;
    }
    if (use === 'music' || isLight(use)) {
      act(use);
      return;
    }
    if (use === 'sleep') {
      walker.stop();
      store.update(d => goToSleep(d));
      return;
    }
    openPage(use);
  }

  // The whole room is visible, but on a phone it is as high as the screen allows, and the view follows the hero sideways.
  function fit() {
    const page = box.parentElement!; // it scrolls down to Customize
    const dpr = window.devicePixelRatio || 1;
    const spare = phone.matches && !isPlaying() ? MUSIC_HEIGHT : 0; // so that the room stays as large when the music starts
    const across = Math.round(box.clientWidth * dpr);
    const width = Math.min(across, MAX_WIDTH * dpr), height = (page.clientHeight - HINT_HEIGHT - CUE_HEIGHT - spare) * dpr;
    // Whole device pixels per art pixel keep the art sharp.
    scale = Math.max(1, phone.matches
      ? Math.max(Math.floor(height / VIEW_H), Math.ceil(across / VIEW_W))
      : Math.floor(Math.min(width / VIEW_W, height / VIEW_H)));
    const seen = Math.min(VIEW_W * scale, across);
    if (canvas.width !== seen || canvas.height !== VIEW_H * scale) {
      canvas.width = seen;
      canvas.height = VIEW_H * scale;
    }
    const cssWidth = `${seen / dpr}px`;
    if (canvas.style.width !== cssWidth) {
      canvas.style.width = cssWidth;
      box.style.setProperty('--room-width', cssWidth);
    }
  }

  // Keeps the hero in the middle, as far as the room goes.
  function follow(x: number, passed: number) {
    const seen = canvas.width / scale;
    const goal = Math.max(0, Math.min(VIEW_W - seen, x + EDGE - seen / 2));
    const next = left === null || calm ? goal : left + (goal - left) * (1 - Math.exp(-passed / FOLLOW_MS));
    left = Math.max(0, Math.min(VIEW_W - seen, next));
    const room = canvas.parentElement!.style, start = `${(-left * scale / canvas.width * 100).toFixed(2)}%`;
    if (room.getPropertyValue('--room-left') !== start) room.setProperty('--room-left', start);
    const whole = `${(VIEW_W * scale / canvas.width * 100).toFixed(2)}%`;
    if (room.getPropertyValue('--whole-room') !== whole) room.setProperty('--whole-room', whole);
    // Names of what is out of view stay at the edge of the screen and point there.
    const px = scale / (window.devicePixelRatio || 1), from = `${(left * px).toFixed(1)}px`;
    if (room.getPropertyValue('--seen-from') !== from) room.setProperty('--seen-from', from);
    for (const name of canvas.parentElement!.querySelectorAll<HTMLElement>('.thing-name')) {
      const at = (Number(name.dataset.x) / 100 * VIEW_W - left) * px;
      const out = at < OUT_OF_VIEW ? 'left' : at > seen * px - OUT_OF_VIEW ? 'right' : '';
      if ((name.dataset.out ?? '') !== out) name.dataset.out = out;
    }
  }

  function toWorld(x: number, y: number, from = left ?? 0) {
    const b = canvas.getBoundingClientRect();
    return { x: from + (x - b.left) / b.width * canvas.width / scale - EDGE, y: (y - b.top) / b.height * VIEW_H - EDGE };
  }

  const thingUnder = (x: number, y: number, from?: number) => thingAt(toWorld(x, y, from));
  function directUnder(x: number, y: number, from?: number): Near | undefined {
    if (hasGiftNow() && inGift(toWorld(x, y, from))) return 'gift';
    const use = thingUnder(x, y, from)?.opens;
    return use && isDirect(use) ? use : undefined;
  }

  const isBusy = () => isAsleep() || bedtime > 0;

  // Walks to the side of the bed, gets in, and stays until it is time to get up.
  function stepBed(passed: number) {
    const asleep = isAsleep(), before = bedtime;
    if (asleep && !bedtime && distance(walker.at, BEDSIDE) > 0.5) {
      if (!toBed) walker.tap(BEDSIDE);
      toBed = true;
      return;
    }
    if (toBed && !asleep) walker.stop();
    toBed = false;
    if (asleep && !bedtime) walker.stop();
    bedtime = asleep ? Math.min(BEDTIME_MS, bedtime + passed) : Math.max(0, bedtime - passed * GET_UP_SPEED);
    if (bedtime > 0) walker.dir = 'down';
    if (bedtime > 0 !== before > 0) onBed(bedtime > 0);
  }

  function loop(now: number) {
    const passed = lastFrame && Math.max(0, now - lastFrame); // the first frame's time can be a little later than the second's
    lastFrame = now;
    fit();
    if (pointer && !pointer.direct && now - pointer.since > HOLD_MS) {
      pointer.steering = true;
      const p = toWorld(pointer.x, pointer.y);
      walker.steer(p.x - walker.at.x, p.y - walker.at.y);
    }
    const arrived = walker.update(now);
    if (arrived) open(arrived);
    stepBed(passed);
    onNear(nearNow());

    const hero = walker.view();
    if (hero.moving) onWalk();
    // On whole device pixels, so that the hero moves smoothly.
    const snap = (at: number) => Math.round(at * scale) / scale;
    hero.x = snap(hero.x);
    hero.y = snap(hero.y);
    const busy = isBusy(), place = bedtime ? bedPlace(calm ? (bedtime > BEDTIME_MS / 2 ? BEDTIME_MS : 0) : bedtime) : hero;
    follow(place.x, passed);

    const date = new Date();
    const sky = localSky(date);
    const dimming = bedLights(sky, store.get().lights, bedtime), { lights } = dimming;
    g.setTransform(1, 0, 0, 1, 0, 0);
    g.fillStyle = OUTSIDE;
    g.fillRect(0, 0, canvas.width, canvas.height);
    g.setTransform(scale, 0, 0, scale, EDGE * scale - Math.round(left! * scale), EDGE * scale);
    g.imageSmoothingEnabled = false;
    player = stepPlayer(player, isPlaying(), musicLevels(), passed, calm);
    const around = {
      hero: { ...walker.at, dir: walker.dir, moving: hero.moving },
      sunny: sky.dark < 0.4 && coverOf(sky.weather) < 0.5, dark: sky.dark, music: isPlaying(), lamp: lights.lamp > 0,
      gloomy: coverOf(sky.weather), storm: sky.weather.thunder ? 1 : sky.weather.amount * 0.5, room: Object.values(store.get().room).join(),
      clock: (date.getHours() + date.getMinutes() / 60) / 24,
    };
    if (around.sunny) shineOn(sunnyFloor(sunDirection(sky)));
    pets.forEach(pet => pet.update(now, around, calm));
    savePets(now);
    if (giftOpened !== null && now - giftOpened > GIFT_OPEN_MS) giftOpened = null;
    const shownGift = giftOpened !== null ? { opened: Math.max(0, now - giftOpened) } : hasGiftNow() ? { opened: null } : undefined;
    const scene = { hero, pets: pets.map(pet => pet.figure(now, snap)), sky, date, ...shownData(), room: store.get().room, look: store.get().look, player, bedtime, lights, now, calm, gift: shownGift };
    paintWorld(painter, scene);
    const lightOf = (on: typeof lights) => lightingAt(sky, place, now, calm, player.power, on, scene.room.clock, scene.room);
    const light = blendLighting(lightOf(dimming.from), dimming.amount ? lightOf(dimming.to) : lightOf(dimming.from), dimming.amount);
    if (shownGift) {
      // It has its own light, so that it is easy to see in the dark.
      const at = { x: GIFT.x, y: GIFT.y - 7, color: '255,232,196' }, dim = 1 - lights.ceiling;
      light.pools.push({ ...at, radius: 46, alpha: 0.95 * dim });
      light.glows.push({ ...at, radius: 24, color: '255,205,110', alpha: 0.12 + 0.1 * dim });
    }
    // The open Bible shines a little, slowly brighter and dimmer.
    light.glows.push({ x: BIBLE_CASE.x + 11.5, y: BIBLE_CASE.y - 10, radius: 15, color: '255,226,160', alpha: (0.17 + (calm ? 0 : 0.06 * Math.sin(now / 1900))) * (1 - 0.6 * lights.ceiling) });
    if (scene.bible.candle) light.glows.push({ x: BIBLE_CASE.x + 37.5, y: BIBLE_CASE.y - 13, radius: 18, color: '255,180,90', alpha: 0.4 - 0.25 * lights.ceiling });
    drawLight(g, light, scene);
    const hovered = mouse && !busy && !isLeaving() && !pointer?.steering && thingUnder(mouse.x, mouse.y);
    const use = hovered ? hovered.opens : undefined;
    // Lights are tinted; everything else says what it is.
    if (hovered && use && isLight(use) && !tints.has(hovered)) tints.set(hovered, 0);
    let toName = use && !isLight(use) ? use : null;
    if (named === 'music' && (onLabel || toName === named)) lastNamed = now;
    if (!toName && named === 'music' && now - lastNamed < TIP_STAYS_MS) toName = named;
    if (toName !== named) {
      named = toName;
      onTip(toName && tipFor(toName, scene));
    }
    namesFor = Math.max(0, namesFor - Math.min(passed, 100)); // at most a little per frame, so that a hidden tab doesn't use it up
    if ((!busy && (helpSince !== null || namesFor > 0)) !== allNamed) {
      allNamed = !allNamed;
      onAllNames(allNamed ? NAMED.map(name => tipFor(name, scene)) : null);
    }
    for (const [thing, shown] of tints) {
      const next = thing === hovered ? Math.min(1, shown + passed / TINT_IN_MS) : shown - passed / TINT_OUT_MS;
      if (next <= 0) {
        tints.delete(thing);
        continue;
      }
      tints.set(thing, next);
      paintTint(painter, thing, scene, TINT * next * next * (3 - 2 * next)); // starts and ends softly
    }
    if (!resting) frameId = requestAnimationFrame(loop);
  }

  const listeners = new AbortController();
  const { signal } = listeners;
  canvas.addEventListener('pointerdown', e => {
    if (pointer || isBusy() || isLeaving() || e.button !== 0) return;
    (document.activeElement as HTMLElement | null)?.blur(); // so that the keys walk again after typing
    pointer = { id: e.pointerId, x: e.clientX, y: e.clientY, since: performance.now(), steering: false, left: left ?? 0, direct: directUnder(e.clientX, e.clientY) };
  }, { signal });
  canvas.addEventListener('pointermove', e => {
    if (e.pointerType === 'mouse') mouse = { x: e.clientX, y: e.clientY }; // a finger can't hover
  }, { signal });
  canvas.addEventListener('pointerleave', () => { mouse = null; }, { signal });
  box.addEventListener('pointerover', e => { onLabel = (e.target as Element).closest('.thing-name') !== null; }, { signal });
  box.addEventListener('pointerleave', () => { onLabel = false; }, { signal });
  window.addEventListener('pointermove', e => {
    if (pointer?.id !== e.pointerId) return;
    pointer.x = e.clientX;
    pointer.y = e.clientY;
  }, { signal });
  window.addEventListener('pointerup', e => {
    if (pointer?.id !== e.pointerId) return;
    // The view may have moved since, so it is about what was there when the finger came down.
    if (pointer.direct) {
      if (directUnder(e.clientX, e.clientY, pointer.left) === pointer.direct) {
        if (pointer.direct === 'gift') takeGift();
        else act(pointer.direct);
      }
    } else if (pointer.steering) {
      walker.letGo();
    } else {
      walker.tap(toWorld(e.clientX, e.clientY, pointer.left));
    }
    pointer = null;
  }, { signal });
  function letGo() {
    pointer = null;
    walker.letGo();
  }
  window.addEventListener('pointercancel', letGo, { signal });
  window.addEventListener('blur', letGo, { signal });

  window.addEventListener('keydown', e => {
    if (canvas.getBoundingClientRect().bottom < box.parentElement!.getBoundingClientRect().top + 40) return; // scrolled away: the keys scroll
    if (isBusy() || isLeaving() || isTyping(e) || e.ctrlKey || e.metaKey || e.altKey) return;
    const near = nearNow();
    if (near && !e.repeat && (e.key === ' ' || e.key === 'Enter') && !(e.target as Element).closest?.('a, button, input')) {
      e.preventDefault();
      open(near);
    }
    const dir = KEYS[e.key.toLowerCase()];
    if (!dir) return;
    e.preventDefault();
    if (!e.repeat) walker.press(dir);
  }, { signal });
  window.addEventListener('keyup', e => {
    const dir = KEYS[e.key.toLowerCase()];
    if (dir) walker.release(dir);
  }, { signal });

  loop(performance.now()); // at once, so that the page never shows without the room
  return {
    open,
    rest(black: boolean) {
      if (black === resting) return;
      resting = black;
      cancelAnimationFrame(frameId);
      if (!black) loop(performance.now());
    },
    holdHelp() { helpSince ??= performance.now(); },
    // After a short tap the names stay a little, for those who don't hold.
    releaseHelp() {
      if (helpSince === null) return;
      namesFor = performance.now() - helpSince < SHORT_TAP_MS ? NAMES_AFTER_TAP_MS : 0;
      helpSince = null;
    },
    stop() {
      cancelAnimationFrame(frameId);
      listeners.abort();
      walker.stop();
    },
  };
}

export function World() {
  const box = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [walked, setWalked] = useState(false);
  const playing = usePlaying();
  const lights = useLights();
  const { asleep } = useData().rest;
  const [inBed, setInBed] = useState(asleep);
  const [near, setNear] = useState<Near | null>(null);
  const [tips, setTips] = useState<Tip[]>([]); // every name so far, so that each fades on its own
  const [named, setNamed] = useState<Use | null>(null);
  const [allNamed, setAllNamed] = useState(false);
  const world = useRef<ReturnType<typeof runWorld>>(null);
  const customize = useRef<HTMLElement>(null);
  useLayoutEffect(() => {
    const running = runWorld(box.current!, canvas.current!, () => setWalked(true), setNear, next => {
      if (next) setTips(before => [...before.filter(t => t.use !== next.use), next]);
      setNamed(next && next.use);
    }, all => {
      if (all) setTips(all);
      setAllNamed(all !== null);
    }, setInBed);
    world.current = running;
    return running.stop;
  }, []);

  return (
    <div className={asleep ? 'world asleep' : 'world'} ref={box}>
      {/* What is visible without scrolling: the room, with space around it for more. */}
      <div className="first-screen">
        <div className="room">
          <canvas ref={canvas} role="img"
            aria-label="Your room, with a bookshelf and a book table for Books, a fridge for Health, a desk for Routines, a cork board for To-do, a record player for music, a bed to sleep in, a gift on the floor once a day, a cat that lives there, and lamps and a switch for the lights. The links above open them too." />
          {tips.map(tip => <ThingName key={tip.use} tip={tip} shown={allNamed || tip.use === named} />)}
          <button type="button" className="help" aria-label="Show all names" title="Hold to see what everything is"
            onPointerDown={e => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId); // so that letting go counts anywhere
              world.current?.holdHelp();
            }}
            onLostPointerCapture={() => world.current?.releaseHelp()}
            onKeyDown={e => { if (e.key === ' ' || e.key === 'Enter') world.current?.holdHelp(); }}
            onKeyUp={() => world.current?.releaseHelp()} onBlur={() => world.current?.releaseHelp()}
            onContextMenu={e => e.preventDefault()}>
            {/* A speech bubble, like the names. */}
            <svg width="40" height="44" viewBox="0 0 20 22" shapeRendering="crispEdges" aria-hidden="true">
              <path className="line" d="M1 0h18v1h1v16h-1v1h-6v1h-1v1h-1v1h-2v-1h-1v-1h-1v-1h-6v-1h-1v-16h1z" />
              <path d="M1 1h18v16h-7v1h-1v1h-2v-1h-1v-1h-7z" />
              <path className="mark" d="M7 4h6v1h1v4h-1v1h-1v1h-1v1h-2v-2h1v-1h1v-1h1v-2h-4v2h-2v-3h1zM9 13h2v2h-2z" />
            </svg>
          </button>
          <Sides />
        </div>
        {asleep || inBed ? <Asleep inBed={inBed} onBlack={black => world.current?.rest(black)} /> : <p>
          {near ? (
            <button type="button" onClick={() => world.current?.open(near)}>
              {near === 'gift' ? `Open your daily gift: ${DAILY_GIFT.coins} coins and ${DAILY_GIFT.xp} XP`
                : near === 'music' ? `Turn the music ${playing ? 'off' : 'on'}`
                : isLight(near) ? `Turn the ${LIGHTS[near]} ${lights[near] > 0 ? 'off' : 'on'}`
                : near === 'sleep' ? 'Go to sleep'
                : PAGES.find(p => p.id === near)!.label} <kbd>Space</kbd>
            </button>
          ) : !walked && (
            <>
              <span className="with-mouse">Walk with the arrow keys, or click or hold where you want to go.<br />Click things to use them, such as the bookshelf, the fridge or a lamp.</span>
              <span className="with-finger">Tap or hold where you want to go.<br />Tap things to use them, such as the bookshelf, the fridge or a lamp.</span>
            </>
          )}
        </p>}
        <button type="button" className="to-customize" onClick={() => customize.current?.scrollIntoView({
          behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
        })}>Customize<i aria-hidden="true" /></button>
      </div>
      <Customize ref={customize} />
    </div>
  );
}
