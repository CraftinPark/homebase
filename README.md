# Homebase

A small app for personal growth. The home page is a cozy pixel-art room, and objects in it open the other pages.

- **Books** (the bookshelf and the table next to it): books you have read, are reading or want to read. Rate them, tick off
  their chapters, and take notes on both. A book can be read without finishing it; its spine then shows how far you got. The icon on a cover fits the title when a word in it is known (`packages/core/src/bookIcons.ts`,
  English and Korean), and is random otherwise; you can also pick one. In the room, the shelf holds the books you have read,
  and the table those you are reading, with those you want to read in stacks beside them.
- **Faith** (the low bookcase beyond the bed): the 66 books of the Bible, which fill with color as you tick off their chapters, on
  the page and in the room, and where to read on. Below them are your prayers, which can be marked as answered; the candle in the
  room burns while there are open ones. Prayer has no counts, streaks or rewards on purpose. The rules are in `packages/core/src/faith.ts`.
- **Health** (the fridge, which is open on its page): what you ate, each food with a picture picked by its name (`packages/core/src/pantry.ts`) and on the shelf of its meal, with calories and macros against your daily targets; weigh in, your weekly average weight as a graph.
  Foods come from a built-in list of estimates (`packages/core/src/foodDatabase.ts`) and from what you ate before.
  Packaged products come from [Open Food Facts](https://world.openfoodfacts.org), only when you choose to search there;
  it then gets what you typed.
- **Routines** (the desk): how you want your days to go, as steps with a start, an end and details, shown as a timeline. There is nothing to
  tick off; the step for the time of day is marked. The rules are in `packages/core/src/routines.ts`, which also reads
  the text that routines were kept as at first.
- **To-do** (the cork board on the wall): notes on a board, each a to-do with its own steps and notes. The board in the room
  shows them too (`room/board.ts`), and finished ones go on a pile. Paste a list to add
  a to-do for each line; lines with a dash are steps of the line above them. The rules are in `packages/core/src/todos.ts`.
- Beside the room, on wide windows: today's routine with the step of the moment, and the next step of each to-do
  (`apps/web/src/world/Sides.tsx`).
- **Sleep** (the bed): the lights go out, a battery appears in the middle of the screen, and later the screen turns black. The
  battery (`apps/web/src/world/Asleep.tsx`) fills in 6 hours, also with the app closed. It drains while you are up. The rules are in `packages/core/src/rest.ts`.
- **Data** (only in the menu): sign in to have the same data on all your devices, and save and restore backups.

Under Customize, the hero's hair, skin and clothes can be changed for free (`packages/core/src/room/look.ts`). Coins buy costumes for the hero, and new walls, floors, mats, clocks and views from the window under Customize, which is below the room when you scroll down. You can try things on there before you buy them. For now everyone starts with 1,000 to try it. Each day a gift on the floor
has 25 coins.

Coins are for showing up: meals, weigh-ins, chapters, steps of to-dos and a full night's sleep earn them. XP is for growing: finished to-dos and books and a reached goal weight. It is never spent: it raises your level, and levels earn titles. The amounts are in `packages/core/src/earning.ts`. Routines and faith earn nothing, on purpose.

 `npm run dev` shows a button that adds 1,000. New items go in `packages/core/src/shop.ts`, and their art in `room/decoration.ts`, `room/mats.ts`, `room/scenery.ts`, `room/clocks.ts`, `room/costumes.ts` and, for furniture, `room/suites/`. Things with a `theme` form a set: each theme needs exactly one of every kind. The one with `gift` can't be bought; it comes with the last of the others.

The sun and the moon rise and set as they really do on that day, so winter evenings are dark early. The place is a guess
from your time zone, until you turn on the local weather and sun under Outside in Customize. The weather comes from
[Open-Meteo](https://open-meteo.com), which gets only your rough location. Backups don't contain it.

The record player plays music, which the app composes itself: an endless lofi track, and Quiet Hours, an ambient album. Click it, or the label
over it, from anywhere in the room. While it plays, every page shows the track; click its name to choose another track or album. The tracks are in
`packages/core/src/tracks.ts`, and `apps/web/src/music.ts` turns them into sound.
It goes on after a reload; if the browser blocks sound at first, it starts with your first click or key press.

Click a lamp or the switch on the wall to turn a light on or off, from anywhere in the room. The room light makes the room bright at any
hour; without it, the room is darker and the other lights glow. A light stays as you left it, also after a reload
and on your other devices. Those you never touched follow the time of day: the room light is on by day, the lamps in the evening.

The light, the window and the clock follow the time of day, and life goes on outside. Walk in any direction with the arrow keys or WASD, two at once for diagonals, click a spot to go there,
or hold the mouse button or a finger to keep walking that way. Point at an object to see what it
opens (lights get a soft tint instead), and click it, or press Space in
front of it, to open its page. All names show for a few seconds when the website opens, and while you hold the ? below the room; Back to room, at the top of every page, or Escape goes back. The menu at the top opens pages without walking.

A cat lives in the room. It eats, drinks and sleeps, and has a character of its own: no two cats are alike, and yours stays the
same one. What it is like, needs and feels is in `packages/core/src/room/pets/mind`, which has its own README.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:8000. Your data stays in that browser; use Data in the menu to back it up or move it. Accounts
only work on the website.

`npm test` tests the core, `npm run typecheck` checks all types, and `npm run build` makes the website in
`apps/web/dist`.

## The website, accounts and syncing

The website, the accounts and the data in them are on [Firebase](https://firebase.google.com). Every push to
main is tested, built and published by GitHub (`.github/workflows`); the Data page shows when the version you see was built.
The database rules are only published by `npm run deploy`. The first time, on your computer:

```bash
npx firebase-tools@16 login
npx firebase-tools@16 use --add
```

The Firebase project needs a web app linked to its Hosting site, Authentication with Email/Password, and a Firestore database.
On an iPhone, open the website in Safari and choose Share, then Add to Home Screen.

- Without an account everything works as before, and the data stays in the browser.
- Each book, food, weight and so on is a record of its own, so changes to different things on two devices both survive. Of two
  changes to the same thing, the one that reaches the server last wins. The rules are in `packages/core/src/sync.ts`.
- Each device has all the data and works offline. `apps/web/src/cloud/firebase.ts` is the only file that knows Firebase.
- `firestore.rules` lets everyone reach only their own records.
- New kinds of data must be added to the lists at the top of `sync.ts`, or they are not synced.

## How it is organized

```
packages/core    what every app shares: data, rules, room map, walking, pixel art, light
apps/web         the web app (React, Vite): layouts, mouse and keyboard, drawing on a canvas
```

- **Core never touches a screen or a device.** It has no browser or phone APIs, and its `tsconfig.json` enforces that.
- **Each app owns its look and feel.** Layouts, controls and navigation are not shared, so each can suit its device.
- An app gives core two things: a `Storage` to keep the data, and a `Painter` to draw rectangles and sprites. Core
  describes the light as plain lists (`lightingAt`), which the app draws.
- New rules, data and art go in core, with a test. New screens go in each app.

The pixel font is [Galmuri](https://github.com/quiple/galmuri), under the SIL Open Font License
(`apps/web/src/fonts/Galmuri-LICENSE.txt`).
