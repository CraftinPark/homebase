# Homebase

A small app for personal growth. Walk around a pixel-art room; the furniture opens the other pages.

- **Home**: tap the floor or use the arrow keys (or WASD). The bookshelf opens Books, and the scale and dumbbell
  open Health. The shelf fills up as you finish books.
  The light, the window and the wall clock follow the time of day.
- **Books**: books you have read, are reading or want to read.
- **Health**: your weight over time, a goal weight, and fitness goals.

Plain HTML, CSS and JavaScript: no build step and no dependencies. Data stays in the browser (`localStorage`), so each
device has its own; use *Save backup* and *Restore* to move it.

## Run it

```bash
python3 -m http.server 8000 --bind 127.0.0.1
```

Then open http://localhost:8000. Any static host, such as GitHub Pages, can serve it.

## Where things are

| File | What it does |
|---|---|
| `js/room.js` | The room: layout, walking, taps and keys |
| `js/light.js` | Time of day, lamps and glow |
| `js/sprites.js` | All the pixel art |
| `js/books.js`, `js/health.js` | The two pages |
| `js/store.js` | Saved data and backups |
| `sw.js` | Offline use; add new files to its list |
