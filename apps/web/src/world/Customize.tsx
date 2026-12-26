import {
  FLOOR_PAINT, KIND_ART, MAT_H, MAT_PAINT, MAT_W, PAINT_POT, SHOP, SHOP_KINDS, TEST_COINS, VIEW_H, VIEW_W, WALL_PAINT, WORLD_H, WORLD_W, buyItem, inUse, paintHero,
  lightingAt, lightsAt, nextSunEvent, owns, paintClock, paintOutside, paintWorld, placeItem, playerAt, roomBooks, roomTodos, skyAt, type RoomStyle, type ShopItem,
} from '@homebase/core';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react';
import { Pixels } from '../Pixels';
import { pets } from '../pets';
import { store, useData } from '../store';
import { localSky, localWeather, turnWeatherOff, turnWeatherOn, useWeather } from '../weather';
import { canvasLighting, canvasPainter } from './canvas';

const NOON = new Date(2026, 5, 1, 12); // previews show the view by day
const TEN_TEN = new Date(2026, 5, 1, 10, 10); // and clocks at ten past ten

function Coins({ amount }: { amount: number }) {
  return (
    <span className="coins">
      <svg width="16" height="16" viewBox="0 0 8 8" shapeRendering="crispEdges" aria-hidden="true">
        <path fill="#a8691c" d="M2 0h4v1h1v1h1v4h-1v1h-1v1h-4v-1h-1v-1h-1v-4h1v-1h1z" />
        <path fill="#f2c14e" d="M2 1h4v1h1v4h-1v1h-4v-1h-1v-4h1z" />
        <path fill="#ffe9a8" d="M2 1h3v1h-3zM1 2h1v3h-1z" />
        <path fill="#c98a2b" d="M4 2h1v4h-1z" />
      </svg>
      {amount.toLocaleString('en')}<span className="sr-only"> coins</span>
    </span>
  );
}

function Preview({ item }: { item: ShopItem }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { wall, floor } = useData().room;
  const [width, height] = item.kind === 'outside' ? [VIEW_W, VIEW_H] : item.kind === 'clock' ? [48, 36] : item.kind === 'mat' ? [112, 84] : item.kind === 'costume' ? [48, 36] : [64, 48];
  useEffect(() => {
    const painter = canvasPainter(canvas.current!.getContext('2d')!), { rect } = painter;
    if (item.kind === 'outside') paintOutside(rect, item.id, skyAt(NOON), 0);
    else if (item.kind === 'clock') {
      WALL_PAINT[wall](rect, width, height);
      paintClock(rect, item.id, width / 2, height / 2 - 1, TEN_TEN, 0);
    } else if (item.kind === 'mat') {
      FLOOR_PAINT[floor](rect, width, height);
      MAT_PAINT[item.id]((color, x, y, w, h) => rect(color, (width - MAT_W) / 2 + x, (height - MAT_H) / 2 + y, w, h));
    } else if (item.kind === 'costume') {
      const wallHeight = 22;
      WALL_PAINT[wall](rect, width, wallHeight);
      FLOOR_PAINT[floor]((color, x, y, w, h) => rect(color, x, wallHeight + y, w, h), width, height - wallHeight);
      rect('rgba(30,18,40,.3)', width / 2 - 6, height - 5, 12, 2);
      paintHero(painter, { costume: item.id, dir: 'down', x: width / 2, y: height - 5, frame: 0, now: 0, calm: true });
    } else (item.kind === 'wall' ? WALL_PAINT[item.id] : FLOOR_PAINT[item.id])(rect, width, height);
  }, [item, width, height, wall, floor]);
  return <canvas ref={canvas} width={width} height={height} aria-hidden="true" />;
}

// Whether the view shows the weather where you are.
function WeatherSwitch() {
  const { saved, busy, problem } = useWeather();
  const weather = localWeather();
  const event = saved && nextSunEvent(new Date(), saved.place);
  const sun = event && `${event.kind === 'sunset' ? 'Sunset' : 'Sunrise'} ${event.at.toLocaleTimeString('en', { hour: 'numeric', minute: '2-digit' })}`;
  return (
    <div className="weather">
      <button type="button" aria-pressed={saved !== null} disabled={busy && !saved} onClick={saved ? turnWeatherOff : turnWeatherOn}>
        {saved ? 'Local weather and sun: on' : busy ? 'Looking outside…' : 'Local weather and sun: off'}
      </button>
      <span className="muted" role="status">
        {problem || (!saved ? 'Shows the weather and the sun where you are, instead of a guess from your time zone. Your rough location (about 10 km) goes to Open-Meteo.'
          : weather ? <>{weather.label}{weather.celsius !== null && `, ${Math.round(weather.celsius)} °C`}{sun && ` · ${sun}`} · <a href="https://open-meteo.com/" target="_blank" rel="noreferrer">Weather data by Open-Meteo.com</a></>
          : `The weather is not known right now.${sun ? ` ${sun}.` : ''}`)}
      </span>
    </div>
  );
}

const HERO = { x: 186, y: 140, dir: 'down' as const, frame: 0, moving: false }; // off the mat, so that all of it shows
const TURNS = ['down', 'right', 'up', 'left'] as const, TURN_MS = 1200;
const EDGE = 6, FRAME_MS = 200;

// The room as it is now, or with what is being tried on. The room light is on, to see it well at any hour.
// With `turning`, the hero shows a costume from all sides.
function RoomPreview({ room, label, turning }: { room: RoomStyle; label: string; turning: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { books, todos } = useData();
  useEffect(() => {
    const g = canvas.current!.getContext('2d')!, painter = canvasPainter(g), drawLight = canvasLighting(), shelves = roomBooks(books), notes = roomTodos(todos);
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let visible = true;
    function draw() {
      if (!visible || document.hidden) return;
      const date = new Date(), sky = localSky(date), now = performance.now(), lights = lightsAt(sky, { ceiling: true });
      const player = playerAt(false), hero = { ...HERO, dir: turning && !calm ? TURNS[Math.floor((now - start) / TURN_MS) % 4] : HERO.dir };
      g.setTransform(1, 0, 0, 1, EDGE, EDGE);
      paintWorld(painter, { hero, pets: pets.map(pet => pet.figure(now, Math.round)), sky, date, books: shelves, todos: notes, room, player, lights, now, calm });
      drawLight(g, lightingAt(sky, HERO, now, calm, 0, lights, room.clock));
    }
    const watch = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      draw();
    });
    watch.observe(canvas.current!);
    draw();
    const timer = setInterval(draw, FRAME_MS);
    return () => {
      clearInterval(timer);
      watch.disconnect();
    };
  }, [room, books, todos, turning]);
  return <canvas ref={canvas} width={WORLD_W + EDGE * 2} height={WORLD_H + EDGE * 2} role="img" aria-label={label} />;
}

// Below the room: coins, and what they buy for it. A click tries something on, or uses it if it is already yours.
export function Customize({ ref }: { ref: Ref<HTMLElement> }) {
  const data = useData();
  const { coins, room } = data;
  const [kind, setKind] = useState(SHOP_KINDS[0].kind);
  const [tried, setTried] = useState<ShopItem | null>(null);
  const [bought, setBought] = useState<ShopItem | null>(null);
  const trying = tried && !owns(data, tried) ? tried : null;
  const shown = useMemo(() => (trying ? { ...room, [trying.kind]: trying.id } as RoomStyle : room), [room, trying]);
  const short = trying ? trying.price - coins : 0;

  function choose(item: ShopItem) {
    setBought(null);
    setTried(item);
    if (owns(data, item)) store.update(d => placeItem(d, item));
  }

  return (
    <section className="customize" aria-label="Customize" ref={ref}>
      <div className="awning" aria-hidden="true" />
      <header>
        <Pixels art={PAINT_POT} size={4} />
        <div>
          <h1>CUSTOMIZE</h1>
          <p>Make the room yours.</p>
        </div>
        <div className="purse">
          <Coins amount={coins} />
          {import.meta.env.DEV && (
            <button type="button" title="Only shown while developing"
              onClick={() => store.update(d => ({ ...d, coins: d.coins + TEST_COINS }))}>+{TEST_COINS.toLocaleString('en')}</button>
          )}
        </div>
      </header>
      <div className="workshop">
        <div className={trying ? 'easel trying' : 'easel'}>
          <div className="picture">
            <RoomPreview room={shown} turning={kind === 'costume'} label={trying ? `Your room with ${trying.name}` : 'Your room'} />
            {bought && <span key={bought.id} className="sparks" aria-hidden="true">{Array.from({ length: 10 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)}</span>}
          </div>
          <div className="deal" role="status">
            {trying ? (
              <>
                <span><b>{trying.name}</b><small>{short > 0 ? `${short.toLocaleString('en')} more coins to go` : 'Trying it on'}</small></span>
                <button type="button" onClick={() => setTried(null)}>Take off</button>
                <button type="button" className="buy" disabled={short > 0} aria-label={`Buy ${trying.name} for ${trying.price} coins`} onClick={() => {
                  store.update(d => buyItem(d, trying));
                  setBought(trying);
                }}>Buy <Coins amount={trying.price} /></button>
              </>
            ) : <span><b>{bought ? `${bought.name} is yours!` : 'Your room'}</b><small>{bought ? bought.kind === 'costume' ? 'You are wearing it now.' : 'It is in your room now.' : 'Pick anything to try it on first.'}</small></span>}
          </div>
        </div>
        <div className={`stall ${kind}`}>
          <div className="tabs" role="group" aria-label="What to change">
            {SHOP_KINDS.map(k => (
              <button key={k.kind} type="button" className={k.kind} aria-pressed={k.kind === kind} onClick={() => {
                setKind(k.kind);
                setTried(null);
                setBought(null);
              }}><Pixels art={KIND_ART[k.kind]} size={2} />{k.label}</button>
            ))}
          </div>
          <div className="goods">
            {kind === 'outside' && <WeatherSwitch />}
            <ul>
              {SHOP.filter(i => i.kind === kind).map(item => {
                const owned = owns(data, item), used = inUse(data, item);
                return (
                  <li key={item.id}>
                    <button type="button" className={used ? 'good used' : 'good'} aria-pressed={trying ? trying === item : used} onClick={() => choose(item)}
                      aria-label={`${item.name}, ${used ? 'in use' : owned ? 'yours' : `${item.price} coins`}`}>
                      <Preview item={item} />
                      <b>{item.name}</b>
                      <span className="tag">{used ? 'In use' : owned ? 'Yours' : <Coins amount={item.price} />}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}
