import type { Data } from './data';
import type { ClockId } from './room/clocks';
import type { CostumeId } from './room/costumes';
import type { FloorId, RoomStyle, WallId } from './room/decoration';
import type { MatId } from './room/mats';
import type { ViewId } from './room/scenery';

interface ItemOf<K extends keyof RoomStyle, I> { kind: K; id: I; name: string; price: number } // price 0: everyone has it
export type ShopItem = ItemOf<'wall', WallId> | ItemOf<'floor', FloorId> | ItemOf<'outside', ViewId> | ItemOf<'clock', ClockId> | ItemOf<'mat', MatId>
  | ItemOf<'costume', CostumeId>;

export const SHOP: ShopItem[] = [
  { kind: 'wall', id: 'lavender', name: 'Lavender stripes', price: 0 },
  { kind: 'wall', id: 'sage', name: 'Sage stripes', price: 100 },
  { kind: 'wall', id: 'panels', name: 'Wood panels', price: 200 },
  { kind: 'wall', id: 'brick', name: 'Brick', price: 250 },
  { kind: 'wall', id: 'stars', name: 'Starry night', price: 350 },
  { kind: 'floor', id: 'oak', name: 'Oak planks', price: 0 },
  { kind: 'floor', id: 'walnut', name: 'Walnut planks', price: 100 },
  { kind: 'floor', id: 'carpet', name: 'Soft carpet', price: 150 },
  { kind: 'floor', id: 'tatami', name: 'Tatami', price: 250 },
  { kind: 'floor', id: 'tiles', name: 'Checkered tiles', price: 300 },
  { kind: 'mat', id: 'classic', name: 'Classic red', price: 0 },
  { kind: 'mat', id: 'striped', name: 'Striped', price: 100 },
  { kind: 'mat', id: 'braided', name: 'Braided oval', price: 150 },
  { kind: 'mat', id: 'meadow', name: 'Daisy meadow', price: 200 },
  { kind: 'mat', id: 'paws', name: 'Paw prints', price: 250 },
  { kind: 'mat', id: 'moon', name: 'Round moon', price: 300 },
  { kind: 'outside', id: 'rural', name: 'Rural', price: 0 },
  { kind: 'outside', id: 'suburban', name: 'Suburban', price: 150 },
  { kind: 'outside', id: 'farm', name: 'Farm', price: 200 },
  { kind: 'outside', id: 'mountains', name: 'Mountains', price: 250 },
  { kind: 'outside', id: 'city', name: 'City', price: 300 },
  { kind: 'clock', id: 'digital', name: 'Digital clock', price: 0 },
  { kind: 'clock', id: 'round', name: 'Wall clock', price: 100 },
  { kind: 'clock', id: 'flip', name: 'Flip clock', price: 150 },
  { kind: 'clock', id: 'cuckoo', name: 'Cuckoo clock', price: 250 },
  { kind: 'clock', id: 'cat', name: 'Cat clock', price: 300 },
  { kind: 'clock', id: 'neon', name: 'Neon clock', price: 350 },
  { kind: 'costume', id: 'sweater', name: 'Gray sweater', price: 0 },
  { kind: 'costume', id: 'raincoat', name: 'Raincoat', price: 100 },
  { kind: 'costume', id: 'chef', name: 'Chef', price: 150 },
  { kind: 'costume', id: 'santa', name: 'Santa', price: 200 },
  { kind: 'costume', id: 'cat', name: 'Cat onesie', price: 250 },
  { kind: 'costume', id: 'dino', name: 'Dino onesie', price: 250 },
  { kind: 'costume', id: 'wizard', name: 'Wizard', price: 300 },
  { kind: 'costume', id: 'astronaut', name: 'Astronaut', price: 350 },
  { kind: 'costume', id: 'royal', name: 'Royal', price: 400 },
];

export const SHOP_KINDS: { kind: ShopItem['kind']; label: string }[] = [
  { kind: 'wall', label: 'Walls' },
  { kind: 'floor', label: 'Floors' },
  { kind: 'mat', label: 'Mats' },
  { kind: 'outside', label: 'Outside' },
  { kind: 'clock', label: 'Clocks' },
  { kind: 'costume', label: 'Costumes' },
];

const keyOf = ({ kind, id }: ShopItem) => `${kind}:${id}`;

export const owns = (data: Data, item: ShopItem) => item.price === 0 || data.owned.includes(keyOf(item));
export const inUse = (data: Data, item: ShopItem) => data.room[item.kind] === item.id;

// Puts something you own in the room, or on.
export const placeItem = (data: Data, item: ShopItem): Data =>
  (owns(data, item) ? { ...data, room: { ...data.room, [item.kind]: item.id } } : data);

// Pays for an item and puts it in the room. Changes nothing if it is already yours or costs too much.
export function buyItem(data: Data, item: ShopItem): Data {
  if (owns(data, item) || data.coins < item.price) return data;
  return placeItem({ ...data, coins: data.coins - item.price, owned: [...data.owned, keyOf(item)] }, item);
}
