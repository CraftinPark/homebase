import {
  FLOOR_PAINT, HAIR, KIND_ART, LOOK_COLORS, PIECES, THEMES, GIFT_ART, GROUP_ART, MAT_H, MAT_PAINT, MAT_W, PAINT_POT, SHOP, SHOP_GROUPS, TEST_COINS, VIEW_H, VIEW_W, WALL_PAINT, WORLD_H, WORLD_W, buyItem, coinsOf, dressed, giftOf, hidesLook, inUse, isComplete, itemsOf, soldOf, paintHero, partArt, partLabel, setLook,
  lightingAt, lightsAt, nextSunEvent, owns, paintClock, paintOutside, paintPiece, paintWorld, placeItem, playerAt, roomBible, roomBooks, roomTodos, skyAt, type HairId, type Look, type LookPart, type RoomStyle, type GroupId, type ShopItem, type ShopPart, type ThemeId,
} from '@homebase/core';
import { useEffect, useMemo, useRef, useState, type CSSProperties, type Ref } from 'react';
import { CoinIcon } from '../CoinIcon';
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
      <CoinIcon />
      {amount.toLocaleString('en')}<span className="sr-only"> coins</span>
    </span>
  );
}

function Preview({ item }: { item: ShopItem }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { room, look } = useData(), { wall, floor } = room;
  const piece = item.kind in PIECES ? PIECES[item.kind as keyof typeof PIECES] : null;
  const [width, height] = piece ? [piece.w, piece.h] : item.kind === 'outside' ? [VIEW_W, VIEW_H] : item.kind === 'clock' ? [48, 36] : item.kind === 'mat' ? [112, 84] : item.kind === 'costume' ? [48, 36] : [64, 48];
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
      paintHero(painter, { look, costume: item.id, dir: 'down', x: width / 2, y: height - 5, frame: 0, now: 0, calm: true });
    } else if (item.kind === 'wall') WALL_PAINT[item.id](rect, width, height);
    else if (item.kind === 'floor') FLOOR_PAINT[item.id](rect, width, height);
    else paintPiece(rect, item.kind, { ...room, [item.kind]: item.id });
  }, [item, width, height, room, wall, floor, look]);
  return <canvas ref={canvas} width={width} height={height} aria-hidden="true" />;
}

// The head and shoulders of the hero with another hair type.
function HairPreview({ hair, look }: { hair: HairId; look: Look }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const g = canvas.current!.getContext('2d')!;
    g.clearRect(0, 0, 20, 21);
    paintHero(canvasPainter(g), { look: { ...look, hair }, costume: 'sweater', dir: 'down', x: 10, y: 22, frame: 0, now: 0, calm: true });
  }, [hair, look]);
  return <canvas ref={canvas} width={20} height={21} aria-hidden="true" />;
}

const SWATCHES = [['hairColor', 'Hair color'], ['skin', 'Skin'], ['top', 'Shirt'], ['pants', 'Pants']] as const;

// What the hero looks like without a costume. All of it is free, so a click changes it at once.
function LookPicker({ onPick }: { onPick: (part: LookPart, id: string) => void }) {
  const { look } = useData();
  return (
    <div className="look">
      <h2 id="look-hair">Hair</h2>
      <div className="hairs" role="group" aria-labelledby="look-hair">
        {(Object.keys(HAIR) as HairId[]).map(hair => (
          <button key={hair} type="button" title={HAIR[hair].name} aria-label={`Hair: ${HAIR[hair].name}`} aria-pressed={look.hair === hair} onClick={() => onPick('hair', hair)}>
            <HairPreview hair={hair} look={look} />
          </button>
        ))}
      </div>
      {SWATCHES.map(([part, label]) => (
        <div key={part} className="swatches">
          <h2 id={`look-${part}`}>{label}</h2>
          <div role="group" aria-labelledby={`look-${part}`}>
            {LOOK_COLORS[part].map(({ id, name, colors }) => {
              const [main, shine] = Object.values(colors);
              return (
                <button key={id} type="button" title={name} aria-label={`${label}: ${name}`} aria-pressed={look[part] === id} onClick={() => onPick(part, id)}
                  style={{ '--color': main, '--shine': shine } as CSSProperties} />
              );
            })}
          </div>
        </div>
      ))}
    </div>
  );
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
const EDGE = 6, FRAME_MS = 200, CLOSE = 3; // how much larger the hero is up close

// The room as it is now, or with what is being tried on. The room light is on, to see it well at any hour.
// With `close`, it shows the hero up close and from all sides.
function RoomPreview({ room, label, close }: { room: RoomStyle; label: string; close: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { books, todos, bible, prayers, look } = useData();
  useEffect(() => {
    const g = canvas.current!.getContext('2d')!, painter = canvasPainter(g), drawLight = canvasLighting(), shelves = roomBooks(books), notes = roomTodos(todos), scripture = roomBible({ bible, prayers });
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now();
    let visible = true;
    function draw() {
      if (!visible || document.hidden) return;
      const date = new Date(), sky = localSky(date), now = performance.now(), lights = lightsAt(sky, { ceiling: true });
      const player = playerAt(false), hero = { ...HERO, dir: close && !calm ? TURNS[Math.floor((now - start) / TURN_MS) % 4] : HERO.dir };
      if (close) g.setTransform(CLOSE, 0, 0, CLOSE, g.canvas.width / 2 - HERO.x * CLOSE, g.canvas.height * 0.72 - HERO.y * CLOSE);
      else g.setTransform(1, 0, 0, 1, EDGE, EDGE);
      g.imageSmoothingEnabled = false;
      const figures = pets.map(pet => pet.figure(now, Math.round));
      paintWorld(painter, { hero, pets: figures, sky, date, books: shelves, todos: notes, bible: scripture, room, look, player, bedtime: 0, lights, now, calm });
      drawLight(g, lightingAt(sky, HERO, now, calm, 0, lights, room.clock, room), figures);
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
  }, [room, books, todos, bible, prayers, look, close]);
  return <canvas ref={canvas} width={WORLD_W + EDGE * 2} height={WORLD_H + EDGE * 2} role="img" aria-label={label} />;
}

// The sets of things that match, and how far you are with each.
function Themes({ tried, onTry, onOpen }: { tried: ThemeId | null; onTry: (theme: ThemeId | null) => void; onOpen: (item: ShopItem) => void }) {
  const data = useData();
  return (
    <div className="themes">
      {THEMES.map(({ id, name, about }) => {
        const items = itemsOf(id), sold = soldOf(id), missing = sold.filter(i => !owns(data, i)), own = sold.length - missing.length;
        const isWhole = items.every(i => inUse(data, i));
        return (
          <section key={id} className={`theme ${id}`} aria-label={`${name} theme`}>
            <h2>{name}</h2>
            <p>{about}</p>
            <div className="tally" role="img" aria-label={`You have ${own} of ${sold.length}`}>{sold.map(i => <i key={i.kind} className={owns(data, i) ? 'have' : ''} />)}</div>
            <p className="left">{own} of {sold.length}{missing.length ? <> · <Coins amount={missing.reduce((sum, i) => sum + i.price, 0)} /> to go</> : ' · Complete!'}</p>
            <p className="gift"><Pixels art={GIFT_ART} size={1} />{missing.length ? 'Gift for the whole set' : 'Your gift'}: {giftOf(id).name}</p>
            <ul>
              {items.map(item => (
                <li key={item.kind}>
                  <button type="button" className={owns(data, item) ? 'have' : ''} title={item.name} onClick={() => onOpen(item)}
                    aria-label={`${item.name}, ${owns(data, item) ? 'yours' : item.gift ? 'a gift for the whole set' : `${item.price} coins`}`}><Pixels art={KIND_ART[item.kind]} size={2} /></button>
                </li>
              ))}
            </ul>
            <div className="acts">
              <button type="button" aria-pressed={tried === id} onClick={() => onTry(tried === id ? null : id)}>{tried === id ? 'Take off' : 'Try it all on'}</button>
              {items.some(i => owns(data, i)) && <button type="button" disabled={isWhole || items.every(i => !owns(data, i) || inUse(data, i))} onClick={() => {
                onTry(null);
                store.update(d => items.reduce(placeItem, d));
              }}>{isWhole ? 'In use' : 'Use what I have'}</button>}
            </div>
          </section>
        );
      })}
    </div>
  );
}

const nameOf = (theme: ThemeId) => THEMES.find(t => t.id === theme)!.name;

// Below the room: coins, and what they buy for it. A click tries something on, or uses it if it is already yours.
export function Customize({ ref }: { ref: Ref<HTMLElement> }) {
  const data = useData();
  const { room } = data, coins = coinsOf(data);
  const [group, setGroup] = useState<GroupId>('you');
  const [parts, setParts] = useState<Partial<Record<GroupId, ShopPart>>>({}); // the one last open in each tab
  const partIn = (id: GroupId) => parts[id] ?? SHOP_GROUPS.find(g => g.id === id)!.parts[0];
  const part = group === 'themes' ? null : partIn(group);
  const [theme, setTheme] = useState<ThemeId | null>(null); // of which all is tried on
  const [tried, setTried] = useState<ShopItem | null>(null);
  const [bought, setBought] = useState<ShopItem | null>(null);
  const [completed, setCompleted] = useState<ThemeId | null>(null); // with what was just bought
  const trying = tried && !owns(data, tried) ? tried : null;
  const shown = useMemo(() => (trying ? { ...room, [trying.kind]: trying.id } as RoomStyle : theme ? dressed(room, itemsOf(theme)) : room), [room, trying, theme]);
  const isYou = group === 'you';
  const short = trying ? trying.price - coins : 0;

  function open(tab: GroupId, inside?: ShopPart, item: ShopItem | null = null) {
    setGroup(tab);
    if (inside) setParts(p => ({ ...p, [tab]: inside }));
    setTheme(null);
    setBought(null);
    setCompleted(null);
    setTried(item);
  }

  function buy(item: ShopItem) {
    const wasComplete = !!item.theme && isComplete(store.get(), item.theme);
    store.update(d => buyItem(d, item));
    setBought(item);
    if (item.theme && !wasComplete && isComplete(store.get(), item.theme)) setCompleted(item.theme);
  }

  function wear(gift: ShopItem) {
    store.update(d => placeItem(d, gift));
    open('you', 'costume');
    setBought(gift);
  }

  function choose(item: ShopItem) {
    setBought(null);
    setCompleted(null);
    setTried(item);
    if (owns(data, item)) store.update(d => placeItem(d, item));
  }

  function pickLook(what: LookPart, id: string) {
    setBought(null);
    setCompleted(null);
    if (trying?.kind === 'costume' && hidesLook(trying.id, what)) setTried(null);
    store.update(d => setLook(d, what, id));
  }

  return (
    <section className="customize" aria-label="Customize" ref={ref}>
      <div className="awning" aria-hidden="true" />
      <header>
        <Pixels art={PAINT_POT} size={4} />
        <div>
          <h1>CUSTOMIZE</h1>
          <p>Your room, your look.</p>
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
        <div className={trying || theme ? 'easel trying' : 'easel'}>
          <div className="picture">
            <RoomPreview room={shown} close={isYou} label={trying ? `${isYou ? 'You' : 'Your room'} with ${trying.name}` : isYou ? 'You' : 'Your room'} />
            {bought && <span key={bought.id} className="sparks" aria-hidden="true">{Array.from({ length: completed ? 40 : 10 }, (_, i) => <i key={i} style={{ '--i': i, '--x': i * 3 % 10 } as CSSProperties} />)}</span>}
          </div>
          <div className="deal" role="status">
            {trying ? (
              <>
                <span><b>{trying.name}</b><small>{trying.gift ? `Complete the ${nameOf(trying.theme!)} theme to unlock: ${soldOf(trying.theme!).filter(i => owns(data, i)).length} of ${soldOf(trying.theme!).length}`
                  : short > 0 ? `${short.toLocaleString('en')} more coins to go` : 'Trying it on'}</small></span>
                <button type="button" onClick={() => setTried(null)}>Take off</button>
                {!trying.gift && <button type="button" className="buy" disabled={short > 0} aria-label={`Buy ${trying.name} for ${trying.price} coins`} onClick={() => buy(trying)}>Buy <Coins amount={trying.price} /></button>}
              </>
            ) : completed ? (
              <>
                <Pixels art={GIFT_ART} size={3} />
                <span><b>{nameOf(completed)} complete!</b><small>Your gift: {giftOf(completed).name}</small></span>
                <button type="button" className="buy" onClick={() => wear(giftOf(completed))}>Wear it</button>
              </>
            ) : theme ? (
              <>
                <span><b>{nameOf(theme)} room</b><small>Trying it all on</small></span>
                <button type="button" onClick={() => setTheme(null)}>Take off</button>
              </>
            ) : <span><b>{bought ? `${bought.name} is yours!` : isYou ? 'You' : 'Your room'}</b><small>{bought ? bought.kind === 'costume' ? 'You are wearing it now.' : 'It is in your room now.' : isYou ? part === 'look' ? 'Hair and colors are free.' : 'Pick a costume to try it on first.' : group === 'themes' ? 'Collect a whole theme for a room that matches.' : 'Pick anything to try it on first.'}</small></span>}
          </div>
        </div>
        <div className={`stall group-${group}`}>
          <div className="tabs" role="group" aria-label="What to change">
            {SHOP_GROUPS.map(({ id, label }) => (
              <button key={id} type="button" className={`group-${id}`} aria-pressed={id === group} onClick={() => open(id)}><Pixels art={GROUP_ART[id]} size={2} />{label}</button>
            ))}
          </div>
          <div className="goods">
            {part && (
              <div className="parts" role="group" aria-label={SHOP_GROUPS.find(g => g.id === group)!.label}>
                {SHOP_GROUPS.find(g => g.id === group)!.parts.map(p => (
                  <button key={p} type="button" className={`part-${p}`} aria-label={partLabel(p)} aria-pressed={p === part} onClick={() => open(group, p)}>
                    <Pixels art={partArt(p)} size={2} /><span>{partLabel(p)}</span>
                  </button>
                ))}
              </div>
            )}
            {group === 'themes' && <Themes tried={theme} onTry={setTheme} onOpen={item => open(SHOP_GROUPS.find(g => g.parts.includes(item.kind))!.id, item.kind, item)} />}
            {part === 'outside' && <WeatherSwitch />}
            {part === 'look' && <LookPicker onPick={pickLook} />}
            {part && part !== 'look' && <ul>
              {SHOP.filter(i => i.kind === part).map(item => {
                const owned = owns(data, item), used = inUse(data, item);
                return (
                  <li key={item.id}>
                    <button type="button" className={used ? 'good used' : 'good'} aria-pressed={trying ? trying === item : used} onClick={() => choose(item)}
                      aria-label={`${item.name}, ${used ? 'in use' : owned ? 'yours' : item.gift ? `a gift for the whole ${nameOf(item.theme!)} theme` : `${item.price} coins`}`}>
                      <Preview item={item} />
                      <b>{item.name}</b>
                      <span className="tag">{used ? 'In use' : owned ? 'Yours' : item.gift ? <span className="locked"><Pixels art={GIFT_ART} size={1} />Gift</span> : <Coins amount={item.price} />}</span>
                    </button>
                  </li>
                );
              })}
            </ul>}
          </div>
        </div>
      </div>
    </section>
  );
}
