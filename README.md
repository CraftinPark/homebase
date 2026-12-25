# Homebase

A small app for personal growth, as a pixel-art home. Rooms are the topics, and the objects in them are the interface.

- **Home**, in the middle: the computer on the desk saves and restores backups. Light, windows and the clock follow
  the time of day.
- **Books**, the library on the left: the shelves open your bookshelf. They fill up as you finish books.
- **Health**, the gym on the right: the scale is for weighing in, the wall chart shows your weekly average weight and
  opens the full graph, and the dumbbell rack holds your fitness goals.

Walk with the arrow keys or WASD, click a spot to go there, or hold the mouse button or a finger to keep walking that
way. Click an object with an arrow over it, or press Space in front of it, to use it; Escape or Back closes it. The
links at the top walk you to a room.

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
packages/core    what every app shares: data, rules, world map, walking, pixel art, light
apps/web         the web app (React, Vite): layouts, mouse and keyboard, drawing on a canvas
apps/mobile      later: the iPhone app (React Native, Expo), with its own layouts and gestures
```

- **Core never touches a screen or a device.** It has no browser or phone APIs, and its `tsconfig.json` enforces that.
- **Each app owns its look and feel.** Layouts, controls and navigation are not shared, so each can suit its device.
- An app gives core two things: a `Storage` to keep the data, and a `Painter` to draw rectangles and sprites. Core
  describes the light as plain lists (`lightingAt`), which the app draws.
- New rules, data and art go in core, with a test. New screens go in each app.
