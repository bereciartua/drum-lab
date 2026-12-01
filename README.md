# Drum Lab

An interactive site for learning how drum beats are built: what the classic
patterns are, why they work, and how to program your own on a step sequencer.

- **Learn**: 18 short lessons, from "what is a beat" to fills and phrasing,
  each with playable step grids and small "your turn" challenges.
- **Library**: 38 classic beats (rock, funk breaks, disco, house, techno,
  electro, drum and bass, garage, boom bap, trap, clave, reggaeton, bossa nova,
  reggae and more), each with a step-by-step "how it is built".
- **Sandbox**: a free grid with 11 drum sounds, swing, triplet and 32nd-note
  grids, up to 4 bars, saving, shareable links and MIDI export.
- **FM1 mode**: a switch in the header for the M-VAVE FM-1 running the
  [Sloop firmware](https://github.com/isod89/sloop-fm1). See below.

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
| `js/midi.js` | Saves a pattern as a MIDI drum file |
| `js/patterns.js` | The beat library |
| `js/lessons.js` | The course text and examples |
| `js/devices.js` | The device layer: FM1 mode (key maps, panel, lesson notes) |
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

## FM1 mode

The site is generic: a 16-step grid that maps onto any step sequencer. The
**FM1** switch in the header adds a layer for one specific machine, the
M-VAVE FM-1 with the Sloop firmware, without changing anything else:

- Under every grid, a panel with the track setup (kit, tempo, swing on
  Sloop's 0 to 100 scale, DIV and LENGTH) and, for each drum, a picture of the
  FM-1's keys: the black key that picks the sound and the white keys that are
  its steps.
- **Download MIDI** in that panel saves a file for *Import MIDI* in the Sloop
  web editor, so a beat does not have to be entered by hand.
- "On the FM1" notes at the end of the lessons, and a full guide in the last
  lesson.

The device facts come from the Sloop 2.8.5 guide and have not been checked on
hardware yet. The MIDI export was tested against the Sloop web editor's mock
device. Everything specific to the device lives in `js/devices.js`; another
machine would be a second entry in `DL.DEVICES`.
