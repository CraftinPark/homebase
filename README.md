# Homebase

A small app for personal growth. Walk around a pixel-art room; the furniture opens the other pages.

- **Home**: tap the floor or use the arrow keys (or WASD). The bookshelf opens Books, and the scale and dumbbell
  open Health. The shelf fills up as you finish books. The light, the window and the wall clock follow the time of day.
- **Books**: books you have read, are reading or want to read.
- **Health**: your weight over time, a goal weight, and fitness goals.

## Run it

You need [Node.js](https://nodejs.org) 22.12 or later.

```bash
npm install
npm run dev
```

Then open http://localhost:8000. Your data stays in that browser; use *Save backup* and *Restore* to move it.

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
