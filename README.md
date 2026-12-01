# Drum Lab

An interactive site for learning how drum beats are built: what the classic
patterns are, why they work, and how to program your own on a step sequencer.

- **Learn**: 18 short lessons, from "what is a beat" to fills and phrasing,
  each with playable step grids and small "your turn" challenges.
- **Library**: 38 classic beats (rock, funk breaks, disco, house, techno,
  electro, drum and bass, garage, boom bap, trap, clave, reggaeton, bossa nova,
  reggae and more), each with a step-by-step "how it is built".
- **Sandbox**: a free grid with 11 drum sounds, swing, triplet and 32nd-note
  grids, up to 4 bars, saving, and shareable links.

## Running it

There is nothing to install or build. Either:

- open `index.html` in a browser, or
- serve the folder and visit http://localhost:4173

```bash
python3 -m http.server 4173
```

All sound is synthesized in the browser with the Web Audio API, so it works
offline. Progress and saved beats are stored in the browser's local storage.

## How it is organised

| File | What it does |
| --- | --- |
| `index.html` | Page shell |
| `css/style.css` | All styling |
| `js/model.js` | Pattern format, encoding, small helpers |
| `js/audio.js` | The drum synthesizer (three kits) |
| `js/transport.js` | The clock: schedules steps, applies swing |
| `js/patterns.js` | The beat library |
| `js/lessons.js` | The course text and examples |
| `js/player.js` | The playable step grid |
| `js/app.js` | Pages and navigation |

## Pattern notation

Beats are written as text, one line per drum, grouped by beat:

```
CH  x.x. x.x. x.x. x.x.
SD  .... x... .... x...
BD  x... .... x... ....
```

`.` rest, `o` ghost (soft), `x` normal hit, `X` accent. To add a beat to the
library, add an entry to `js/patterns.js` in this notation.

## Planned

- Device notes for the M-Vave FM1 with the Sloop firmware, once the hardware
  arrives (the last lesson is a placeholder for this).
