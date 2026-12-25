# Homebase

A small app for personal growth. The home page is a cozy pixel-art room, and objects in it open the other pages.

- **Books** (the bookshelf and the table next to it): books you have read, are reading or want to read. Rate them, tick off
  their chapters, and take notes on both. In the room, the shelf holds the books you have read
  and the table those you are reading.
- **Health** (the fridge, whose light is off until you log food that day, then green, and orange over your calorie target): what you ate, with calories and macros against your daily targets; weigh in, your weekly average weight as a graph.
  Foods come from a built-in list of estimates (`packages/core/src/foodDatabase.ts`) and from what you ate before.
- **Data** (the computer): save and restore backups.

The record player plays lofi music, which the app composes itself.

The lamps and the two switches on the wall turn the lights on and off. The room light makes the room bright at any
hour; without it, the room is darker and the other lights glow. Until you choose, the room light is on by day and the
lamps in the evening.

The light, the window and the clock follow the time of day. Walk with the arrow keys or WASD, click a spot to go there,
or hold the mouse button or a finger to keep walking that way. Click an object with an arrow over it, or press Space in
front of it, to open its page; Escape goes back to the room. The menu at the top opens pages without walking.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:8000. Your data stays in that browser; use the computer in your room to back it up or move it.

`npm test` tests the core, `npm run typecheck` checks all types, and `npm run build` makes the website in
`apps/web/dist`.

## How it is organized

```
packages/core    what every app shares: data, rules, room map, walking, pixel art, light
apps/web         the web app (React, Vite): layouts, mouse and keyboard, drawing on a canvas
apps/mobile      later: the iPhone app (React Native, Expo), with its own layouts and gestures
```

- **Core never touches a screen or a device.** It has no browser or phone APIs, and its `tsconfig.json` enforces that.
- **Each app owns its look and feel.** Layouts, controls and navigation are not shared, so each can suit its device.
- An app gives core two things: a `Storage` to keep the data, and a `Painter` to draw rectangles and sprites. Core
  describes the light as plain lists (`lightingAt`), which the app draws.
- New rules, data and art go in core, with a test. New screens go in each app.

The pixel font is [Galmuri](https://github.com/quiple/galmuri), under the SIL Open Font License
(`apps/web/src/fonts/Galmuri-LICENSE.txt`).
