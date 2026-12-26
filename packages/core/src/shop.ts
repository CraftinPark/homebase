import { coinsOf } from './rewards';
import type { Data } from './data';
import type { ClockId } from './room/clocks';
import type { CostumeId } from './room/costumes';
import type { FloorId, RoomStyle, WallId } from './room/decoration';
import type { MatId } from './room/mats';
import type { FurnitureKind } from './room/pieces';
import type { ViewId } from './room/scenery';
import type { SuiteId, ThemeId } from './room/suites';

interface ItemOf<K extends keyof RoomStyle, I> { kind: K; id: I; name: string; price: number; theme?: ThemeId; gift?: boolean } // price 0: everyone has it, unless it is the gift for a whole theme
export type ShopItem = ItemOf<'wall', WallId> | ItemOf<'floor', FloorId> | ItemOf<'outside', ViewId> | ItemOf<'clock', ClockId> | ItemOf<'mat', MatId>
  | ItemOf<FurnitureKind, SuiteId> | ItemOf<'costume', CostumeId>;

export const SHOP: ShopItem[] = [
  { kind: 'wall', id: 'lavender', name: 'Lavender stripes', price: 0 },
  { kind: 'wall', id: 'sage', name: 'Sage stripes', price: 100 },
  { kind: 'wall', id: 'panels', name: 'Wood panels', price: 200 },
  { kind: 'wall', id: 'brick', name: 'Brick', price: 250 },
  { kind: 'wall', id: 'stars', name: 'Starry night', price: 350 },
  { kind: 'wall', id: 'forest', name: 'Misty woods', price: 100, theme: 'forest' },
  { kind: 'wall', id: 'medieval', name: 'Castle stone', price: 250, theme: 'medieval' },
  { kind: 'wall', id: 'space', name: 'Hull panels', price: 500, theme: 'space' },
  { kind: 'floor', id: 'oak', name: 'Oak planks', price: 0 },
  { kind: 'floor', id: 'walnut', name: 'Walnut planks', price: 100 },
  { kind: 'floor', id: 'carpet', name: 'Soft carpet', price: 150 },
  { kind: 'floor', id: 'tatami', name: 'Tatami', price: 250 },
  { kind: 'floor', id: 'tiles', name: 'Checkered tiles', price: 300 },
  { kind: 'floor', id: 'forest', name: 'Mossy ground', price: 100, theme: 'forest' },
  { kind: 'floor', id: 'medieval', name: 'Flagstones', price: 250, theme: 'medieval' },
  { kind: 'floor', id: 'space', name: 'Metal deck', price: 500, theme: 'space' },
  { kind: 'mat', id: 'classic', name: 'Classic red', price: 0 },
  { kind: 'mat', id: 'striped', name: 'Striped', price: 100 },
  { kind: 'mat', id: 'braided', name: 'Braided oval', price: 150 },
  { kind: 'mat', id: 'meadow', name: 'Daisy meadow', price: 200 },
  { kind: 'mat', id: 'paws', name: 'Paw prints', price: 250 },
  { kind: 'mat', id: 'moon', name: 'Round moon', price: 300 },
  { kind: 'mat', id: 'forest', name: 'Big leaf', price: 100, theme: 'forest' },
  { kind: 'mat', id: 'medieval', name: 'Coat of arms', price: 200, theme: 'medieval' },
  { kind: 'mat', id: 'space', name: 'Landing pad', price: 450, theme: 'space' },
  { kind: 'outside', id: 'rural', name: 'Rural', price: 0 },
  { kind: 'outside', id: 'suburban', name: 'Suburban', price: 150 },
  { kind: 'outside', id: 'farm', name: 'Farm', price: 200 },
  { kind: 'outside', id: 'mountains', name: 'Mountains', price: 250 },
  { kind: 'outside', id: 'city', name: 'City', price: 300 },
  { kind: 'outside', id: 'forest', name: 'Deep forest', price: 150, theme: 'forest' },
  { kind: 'outside', id: 'medieval', name: 'Castle hill', price: 300, theme: 'medieval' },
  { kind: 'outside', id: 'space', name: 'Outer space', price: 700, theme: 'space' },
  { kind: 'clock', id: 'digital', name: 'Digital clock', price: 0 },
  { kind: 'clock', id: 'round', name: 'Wall clock', price: 100 },
  { kind: 'clock', id: 'flip', name: 'Flip clock', price: 150 },
  { kind: 'clock', id: 'cuckoo', name: 'Cuckoo clock', price: 250 },
  { kind: 'clock', id: 'cat', name: 'Cat clock', price: 300 },
  { kind: 'clock', id: 'neon', name: 'Neon clock', price: 350 },
  { kind: 'clock', id: 'forest', name: 'Tree slice', price: 100, theme: 'forest' },
  { kind: 'clock', id: 'medieval', name: 'Shield clock', price: 200, theme: 'medieval' },
  { kind: 'clock', id: 'space', name: 'Hologram clock', price: 500, theme: 'space' },
  { kind: 'bed', id: 'classic', name: 'Wooden bed', price: 0 },
  { kind: 'bed', id: 'forest', name: 'Log bed', price: 200, theme: 'forest' },
  { kind: 'bed', id: 'medieval', name: 'Royal bed', price: 450, theme: 'medieval' },
  { kind: 'bed', id: 'space', name: 'Sleeping pod', price: 900, theme: 'space' },
  { kind: 'books', id: 'classic', name: 'Wooden shelves', price: 0 },
  { kind: 'books', id: 'forest', name: 'Hollow tree', price: 200, theme: 'forest' },
  { kind: 'books', id: 'medieval', name: 'Oak library', price: 450, theme: 'medieval' },
  { kind: 'books', id: 'space', name: 'Floating library', price: 900, theme: 'space' },
  { kind: 'board', id: 'classic', name: 'Cork board', price: 0 },
  { kind: 'board', id: 'forest', name: 'Moss board', price: 100, theme: 'forest' },
  { kind: 'board', id: 'medieval', name: 'Notice board', price: 200, theme: 'medieval' },
  { kind: 'board', id: 'space', name: 'Mission screen', price: 450, theme: 'space' },
  { kind: 'desk', id: 'classic', name: 'Wooden desk', price: 0 },
  { kind: 'desk', id: 'forest', name: 'Stump desk', price: 150, theme: 'forest' },
  { kind: 'desk', id: 'medieval', name: 'Scribe’s desk', price: 350, theme: 'medieval' },
  { kind: 'desk', id: 'space', name: 'Control desk', price: 700, theme: 'space' },
  { kind: 'fridge', id: 'classic', name: 'Retro fridge', price: 0 },
  { kind: 'fridge', id: 'forest', name: 'Tree larder', price: 150, theme: 'forest' },
  { kind: 'fridge', id: 'medieval', name: 'Iron larder', price: 350, theme: 'medieval' },
  { kind: 'fridge', id: 'space', name: 'Food machine', price: 700, theme: 'space' },
  { kind: 'music', id: 'classic', name: 'Record player', price: 0 },
  { kind: 'music', id: 'forest', name: 'Flower horn', price: 150, theme: 'forest' },
  { kind: 'music', id: 'medieval', name: 'Brass gramophone', price: 350, theme: 'medieval' },
  { kind: 'music', id: 'space', name: 'Hologram player', price: 700, theme: 'space' },
  { kind: 'costume', id: 'sweater', name: 'Your clothes', price: 0 },
  { kind: 'costume', id: 'raincoat', name: 'Raincoat', price: 100 },
  { kind: 'costume', id: 'ranger', name: 'Forest ranger', price: 0, theme: 'forest', gift: true },
  { kind: 'costume', id: 'chef', name: 'Chef', price: 150 },
  { kind: 'costume', id: 'santa', name: 'Santa', price: 200 },
  { kind: 'costume', id: 'cat', name: 'Cat onesie', price: 250 },
  { kind: 'costume', id: 'dino', name: 'Dino onesie', price: 250 },
  { kind: 'costume', id: 'wizard', name: 'Wizard', price: 300 },
  { kind: 'costume', id: 'astronaut', name: 'Astronaut', price: 0, theme: 'space', gift: true },
  { kind: 'costume', id: 'royal', name: 'Royal', price: 0, theme: 'medieval', gift: true },
];

export const SHOP_KINDS: { kind: ShopItem['kind']; label: string }[] = [
  { kind: 'wall', label: 'Walls' },
  { kind: 'floor', label: 'Floors' },
  { kind: 'mat', label: 'Mats' },
  { kind: 'outside', label: 'Outside' },
  { kind: 'clock', label: 'Clocks' },
  { kind: 'bed', label: 'Bed' },
  { kind: 'books', label: 'Shelves' },
  { kind: 'board', label: 'Board' },
  { kind: 'desk', label: 'Desk' },
  { kind: 'fridge', label: 'Fridge' },
  { kind: 'music', label: 'Music' },
  { kind: 'costume', label: 'Costumes' },
];

// The tabs of Customize, and what is in each. The look isn't sold, so it isn't a kind.
export type ShopPart = ShopItem['kind'] | 'look';
export type GroupId = 'you' | 'room' | 'furniture' | 'themes';
export const SHOP_GROUPS: { id: GroupId; label: string; parts: ShopPart[] }[] = [
  { id: 'you', label: 'You', parts: ['look', 'costume'] },
  { id: 'room', label: 'Room', parts: ['wall', 'floor', 'mat', 'outside'] },
  { id: 'furniture', label: 'Furniture', parts: ['bed', 'books', 'desk', 'board', 'fridge', 'clock', 'music'] },
  { id: 'themes', label: 'Themes', parts: [] },
];
export const partLabel = (part: ShopPart) => (part === 'look' ? 'Look' : SHOP_KINDS.find(k => k.kind === part)!.label);

// Sets of things that match, one of each kind. Who has all of them has a whole room in that style.
export const THEMES: { id: ThemeId; name: string; about: string }[] = [
  { id: 'forest', name: 'Forest', about: 'Moss, mushrooms and a hollow tree.' },
  { id: 'medieval', name: 'Medieval', about: 'Oak, iron and candlelight.' },
  { id: 'space', name: 'Space', about: 'A room aboard your own spaceship.' },
];
export const itemsOf = (theme: ThemeId): ShopItem[] => SHOP_KINDS.map(({ kind }) => SHOP.find(i => i.kind === kind && i.theme === theme)!);
export const dressed = (room: RoomStyle, items: ShopItem[]): RoomStyle => ({ ...room, ...Object.fromEntries(items.map(i => [i.kind, i.id])) });

const keyOf = ({ kind, id }: ShopItem) => `${kind}:${id}`;

// A theme is complete without its gift, which can't be bought: it comes with the last of the others.
export const soldOf = (theme: ThemeId) => itemsOf(theme).filter(i => !i.gift);
export const giftOf = (theme: ThemeId) => itemsOf(theme).find(i => i.gift)!;
export const isComplete = (data: Data, theme: ThemeId) => soldOf(theme).every(i => data.owned.includes(keyOf(i)));

// The gift also counts when the last things of its theme were bought on two devices. Who bought it when it was for sale keeps it.
export const owns = (data: Data, item: ShopItem) =>
  data.owned.includes(keyOf(item)) || (item.gift ? isComplete(data, item.theme!) : item.price === 0);
export const inUse = (data: Data, item: ShopItem) => data.room[item.kind] === item.id;

// Puts something you own in the room, or on.
export const placeItem = (data: Data, item: ShopItem): Data =>
  (owns(data, item) ? { ...data, room: { ...data.room, [item.kind]: item.id } } : data);

// Pays for an item and puts it in the room. Changes nothing if it is already yours, costs too much or is a gift.
export function buyItem(data: Data, item: ShopItem): Data {
  if (item.gift || owns(data, item) || coinsOf(data) < item.price) return data;
  const next = placeItem({ ...data, coins: data.coins - item.price, owned: [...data.owned, keyOf(item)] }, item);
  const gift = item.theme && isComplete(next, item.theme) && keyOf(giftOf(item.theme));
  return gift && !next.owned.includes(gift) ? { ...next, owned: [...next.owned, gift] } : next;
}
