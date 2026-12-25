import {
  FLOOR_PAINT, SHOP, SHOP_KINDS, WALL_PAINT, buyItem, inUse, owns, placeItem, type ShopItem,
} from '@homebase/core';
import { useEffect, useRef } from 'react';
import { Dialog } from '../pages/Dialog';
import { store, useData } from '../store';
import { canvasPainter } from './canvas';

const PREVIEW_W = 64, PREVIEW_H = 48;

export function Coins({ amount }: { amount: number }) {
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
  useEffect(() => {
    const paint = item.kind === 'wall' ? WALL_PAINT[item.id] : FLOOR_PAINT[item.id];
    paint(canvasPainter(canvas.current!.getContext('2d')!).rect, PREVIEW_W, PREVIEW_H);
  }, [item]);
  return <canvas ref={canvas} width={PREVIEW_W} height={PREVIEW_H} aria-hidden="true" />;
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

export function Shop({ onClose }: { onClose: () => void }) {
  const { coins } = useData();
  return (
    <Dialog title="Shop" className="shop" actions={<Coins amount={coins} />} onClose={onClose}>
      {SHOP_KINDS.map(({ kind, label }) => (
        <section key={kind}>
          <h2>{label}</h2>
          <ul>{SHOP.filter(i => i.kind === kind).map(i => <Item key={i.id} item={i} />)}</ul>
        </section>
      ))}
    </Dialog>
  );
}
