import {
  FLOOR_PAINT, MAT_H, MAT_PAINT, MAT_W, SHOP, SHOP_KINDS, WALL_PAINT, buyItem, inUse, nextSunEvent, owns, paintClock, paintOutside, placeItem, skyAt, TEST_COINS, VIEW_H, VIEW_W, type ShopItem,
} from '@homebase/core';
import { useEffect, useRef, useState } from 'react';
import { store, useData } from '../store';
import { localWeather, turnWeatherOff, turnWeatherOn, useWeather } from '../weather';
import { canvasPainter } from './canvas';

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
  const [width, height] = item.kind === 'outside' ? [VIEW_W, VIEW_H] : item.kind === 'clock' ? [48, 36] : item.kind === 'mat' ? [112, 84] : [64, 48];
  useEffect(() => {
    const { rect } = canvasPainter(canvas.current!.getContext('2d')!);
    if (item.kind === 'outside') paintOutside(rect, item.id, skyAt(NOON), 0);
    else if (item.kind === 'clock') {
      WALL_PAINT[wall](rect, width, height);
      paintClock(rect, item.id, width / 2, height / 2 - 1, TEN_TEN, 0);
    } else if (item.kind === 'mat') {
      FLOOR_PAINT[floor](rect, width, height);
      MAT_PAINT[item.id]((color, x, y, w, h) => rect(color, (width - MAT_W) / 2 + x, (height - MAT_H) / 2 + y, w, h));
    } else (item.kind === 'wall' ? WALL_PAINT[item.id] : FLOOR_PAINT[item.id])(rect, width, height);
  }, [item, width, height, wall, floor]);
  return <canvas ref={canvas} width={width} height={height} aria-hidden="true" />;
}

function Item({ item }: { item: ShopItem }) {
  const data = useData();
  const owned = owns(data, item), used = inUse(data, item);
  const short = item.price - data.coins;
  return (
    <li>
      <Preview item={item} />
      <span>{item.name}</span>
      {owned ? (
        <button type="button" aria-pressed={used} aria-label={`${used ? 'Using' : 'Use'} ${item.name}`}
          onClick={() => store.update(d => placeItem(d, item))}>{used ? 'In use' : 'Use'}</button>
      ) : (
        <button type="button" disabled={short > 0} title={short > 0 ? `You need ${short} more coins` : undefined}
          aria-label={`Buy ${item.name} for ${item.price} coins`}
          onClick={() => store.update(d => buyItem(d, item))}><Coins amount={item.price} /></button>
      )}
    </li>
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

// The coins and what they buy, below the room.
export function Shop() {
  const { coins } = useData();
  const [shown, setShown] = useState(SHOP_KINDS[0].kind);
  return (
    <section className="shop" aria-label="Shop">
      <header>
        <Coins amount={coins} />
        {import.meta.env.DEV && (
          <button type="button" className="test-coins" title="Only shown while developing"
            onClick={() => store.update(d => ({ ...d, coins: d.coins + TEST_COINS }))}>+{TEST_COINS.toLocaleString('en')}</button>
        )}
        <div className="tabs">
          {SHOP_KINDS.map(({ kind, label }) => (
            <button key={kind} type="button" aria-pressed={kind === shown} onClick={() => setShown(kind)}>{label}</button>
          ))}
        </div>
      </header>
      {shown === 'outside' && <WeatherSwitch />}
      <ul>{SHOP.filter(i => i.kind === shown).map(i => <Item key={i.id} item={i} />)}</ul>
    </section>
  );
}
