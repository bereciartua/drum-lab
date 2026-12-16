# Drum Lab feature and verification checklist

For the full app, including installation, offline caching and Web MIDI, use HTTPS or serve the folder locally with `python3 -m http.server 4173 --bind 127.0.0.1` and open [Drum Lab locally](http://127.0.0.1:4173/). The app has no runtime dependencies, accounts, telemetry or server-side storage.

## Learn and listen

| Feature | Where to try it | How to check it |
| --- | --- | --- |
| Color theme | Header → sun, monitor or moon | Select Light or Dark while playing a beat. Playback should continue and the theme should survive a reload. Select System (the monitor) and change the system appearance to check that the page follows it. |
| Home demo and visual guide | Home → beat name, About → How to read the wheel | Change the pattern during playback. Follow the wheel clockwise from beat 1, then try the rock example and mute the closed hat. Check the GitHub links in the header, About and footer. |
| Rhythm wheel and hit chart | Library → Amen break → Visuals | Stop and select a bar. Edit a step, mute a row or solo a drum. Check that its ring and the stacked hits update. Focus a column, then use the arrow keys and Enter to hear a step. The chart shows programmed hits before timing, probability and repeats. |
| English and Spanish course | Learn → Language / Idioma | Switch languages on a lesson. Both versions share the same grids, exercises and progress. The rest of the site and some shared controls are in English. |
| Guided learning | Learn → any of 23 lessons | Ask for a hint three times to narrow a mistake from half a bar to one step. Check missing notes, extra hits and dynamics. Revealing the answer requires a reset and independent solution for credit. |
| Course milestones | Progress → Course progress | Choose Next without solving, then expand the part to see Read. Solve the exercise for Completed. After Reset or a revisit, solve again on the first check without hints or the answer for Mastered. Repeated checks of one solution count once. Earlier Next clicks and successful checks still count. |
| Learning dashboard | Progress → Needs practice, Practice | Miss a check or skip an exercise. Return through Needs practice and solve it to clear the reminder. Verify the next lesson, the four course bars and the list of activities after reloading. |
| Favorites | Library → star → Favorites | Combine the filter with search and style. Remove the last favorite, clear all filters, and star a beat from its detail page. Confirm the dashboard links to it. |
| Library practice | Library → Practice or Practice → Practice a library beat | Choose a part or Full beat. Rebuild the exact hit levels. Check the original remains unchanged and the target follows the selected speed and range when restarted. Solved drums and full beats appear under Progress → Beat practice, separate from the 14 activities. |
| Mistake review | Learn → Syncopation → Your turn | Move the hit at step 4 to 5 and play step 15 as a ghost. Check for +, × and ↕. Use the arrows to review each location and select the instruction to focus the square. Edit and check again. |
| Bar and step loops | Library → Amen break → Loop & speed | Loop bar 4, then repeat steps 49–56 at 75%. The player should show 102 BPM and leave the original tempo at 136 BPM. Return to Full pattern and 100% to reset playback. |
| Rhythm groups | Player → Groups | Compare the step counts on Tresillo with the strike counts on Son clave. Choose 3 against 2 on the 12-step bell pattern. Try Hit spacing, edit a hit and check the new bracket lengths. |
| Sound design | Learn → Part 4 | Sweep the kick pitch, change snare tone versus noise, interrupt a sustained hat, shorten decay and hear a kick mask a bass line. Each lab has a playable challenge. |
| Teaching corrections | Learn → Swing, Latin and Caribbean, Afro and triplets, Recipe | Compare swung sixteenths with triplet shuffle, hear the missing first kick in one drop, check the bell and pulse coincidences and try the extra percussion voices. Sloop maps 67% swing to 68. |
| Layered builds | Library → any of 58 beats → Build this beat | Start with one voice, add layers, go back or jump to the full pattern. Newly introduced hits are highlighted. |
| A/B comparisons | Library → Basic rock → Compare | Keep the tempo and kit fixed. Choose another compatible pattern, switch on the next loop, alternate after one or two loops, highlight differences, take a blind test or morph. Grids without another match use a one-hit variation. |
| Timing and counting | Listen & explore → Timing | Watch swing move eligible subdivisions and see when no active hit moves. Count the grid or choose another subdivision. Listen to the accented click and follow the moving count. |
| Circular and staff views | Listen & explore → Circle or Notation | Follow the rotating hand, then read the same grid as percussion notation with rests, beams, tuplets, ghosts and accents. The staff shows the written grid before timing effects. |
| Rhythm DNA | Listen & explore → Rhythm DNA | Edit a row to change density, offbeat and dynamic counts, and agreement between halves. The syncopation estimate counts offbeat attacks followed by a silent beat on that row. |

## Discover and practise

| Feature | Where to try it | How to check it |
| --- | --- | --- |
| Card previews | Library → play a card | Watch the cursor move through every bar. Stop to clear the cursor, then select the miniature grid to open the beat. |
| Search and filtering | Library → Filters | Combine text, genre, tempo, difficulty, instrument count, grid and feel. Feel includes straight, swung, half-time, four-on-the-floor, syncopated kick and FM1 compatibility. |
| Musical connections | Library → Rhythm family tree and Related beats | Follow shared rhythmic ideas, read the historical listening prompts and compare the named changes on compatible grids. The Amen, Funky Drummer, Impeach and Heavy stomp pages point to moments in recordings. |
| Twenty additional studies | Library → More rhythms | Try jazz ride, second line, blues, gospel, punk, hardcore, double bass, ska, dancehall, amapiano, Brazilian funk, footwork, jungle, acid house, industrial, 5/4, 7/4, 7/8, Tintal and Dadra. These are teaching arrangements. |
| Eight ear-training levels | Practice → activities 1–8 | Identify a drum, place the pulse, copy the kick, find a missing drum, distinguish swing, rebuild a groove, hear accents and identify a changed note. The last exercise can alternate A and B. |
| Beat detective and daily challenge | Practice → activity 9 or Daily challenge | Identify style, tempo and a rhythmic clue. The daily challenge uses the UTC date and records completion separately. |
| Tap it back | Practice → activity 10 | Listen to one bar and repeat the snare with Space, a screen tap or a MIDI pad. Compare targets and taps, then read early and late offsets around the center line. Miss a note and add an extra tap. The warm-up shows the latest tap against the pulse. |
| Polyrhythm playground | Practice → Polyrhythm playground | Compare 3 against 2, 4 against 3 and 5 against 4. In 6 against 4 the two rings meet twice. Change either sound, mute one ring and adjust Inner BPM. Start the exercise and tap the outer part on the second turn. Check the signed timing errors and matched ratios in Progress. |
| Playground and labs | Practice → activities 11–13 | Add sounds to a simplified player, try synthesis controls, rehearse Sloop repeats, fill conditions and a two-bar variation, and answer hardware questions. |
| Final project | Practice → activity 14 | Choose a starting style or use the active draft. Include three voices, dynamics, a second-bar variation and a final fill. Review the loop and export WAV or MIDI for credit. |
| Teacher tools | Sandbox → Export & share → Teacher tools | Print a blank grid, missing part or completed answer key. Copy a reconstruction exercise link. Its target is encoded in the URL, so use it for practice rather than confidential assessment. |

## Create, play and keep work

| Feature | Where to try it | How to check it |
| --- | --- | --- |
| First beat | Sandbox → Guide me | Follow the outlined hits on a blank grid. On a phone, the page advances to the next steps. Press Play beat. Reopen the walkthrough from How to play. |
| Editing | Sandbox → Edit beat | Solo a drum, copy, paste, clear or shift a track, duplicate a bar, distribute Euclidean hits or generate an explained variation. Try undo and redo. |
| Detailed sequencing | Sandbox → Edit beat → One hit | Select a square without toggling it. Adjust velocity, nudge, probability, repeats and fill or alternating-loop conditions. Press Fill to audition a condition. |
| Velocity bars | Sandbox → Edit beat → Velocity | Pick a drum and a bar, drag a velocity or use the arrow keys. Compare the value with One hit. Zero clears the hit. Reset velocities clears overrides on this bar only. Check Undo, Redo, playback and MIDI. |
| Kits and mixer | Sandbox → Mixer | Choose among nine synthesized kits above the grid. Use Timing & bass for humanisation and accompaniment. Adjust level, pan, mute, solo, pitch, decay, reverb send, kick sweep and snare noise. Listen & explore contains master volume and tap tempo. |
| Samples | Sandbox → Mixer → Samples | Preview a trimmed recording and assign it to a drum. Reload and compare playback, pads and a WAV stem. Reuse a sound from the library. Use kit sound unassigns that row. Deleting the recording makes its assignments fall back to the kit. |
| Transcription | Sandbox → My beats → Transcribe audio | Choose Try demo loop or open a recording. Trim the downbeat, confirm the bar count and tempo, then compare the suggestion with the original. Correct steps before importing the section. Undo should restore the previous beat. |
| Sections and song | Sandbox → Arrange a song | Select an unused A–D letter to copy the current section. Edit the copy. Type AAAB or use Song builder to label sections and add or remove loops. Reorder by dragging or with arrows. Play song and follow the cursor through repeated blocks. The sequence is limited to 32 letters. |
| Live performance | Sandbox → Play live → Pads → Performance mode | Play large pads with touch or number keys, mute, call a fill, change stage tempo, queue a section and record on the selected section. Escape closes the stage. |
| Mobile and keyboard | Player → Zoom or Expand, Sandbox → Edit beat → Drum rows | On phones, library visuals start closed. Page through up to eight whole-beat-aligned steps. Try the skip link, Tab between rows, arrows, Home, End, Space and Enter. In expanded view, background controls stay out of the tab order and Escape restores focus to Expand. |
| Display options | Press ? or open How to play → Keyboard & display | Turn on one beat per page and alternate colors. Check the grid after reload and try the Spanish course guide. Close the dialog with Escape. |
| History and recovery | Sandbox → My beats → Saved beats or Backups | An autosaved project includes all sections. Recovery retains previous drafts when loading links and projects. Duplicate names and lossy resizing prompt first. A storage failure leaves an in-memory draft and a backup option. |
| Links, text and backups | Sandbox → Export & share → Link or text, My beats → Backups | Versioned links retain the active section, beat identity and detailed settings, excluding local sample assignments. Text preserves the grid and hit levels. JSON backup and restore covers projects, section labels, the entire sample library, recovery copies, course milestones, favorites, activities and beat results. Older backups without audio remain readable. Mute and solo are temporary. |
| Exchange files | Sandbox → My beats → Import or Export & share → Download | Import text or up to four bars of type 0/1 MIDI with supported drum notes. Export a section as MIDI or a stereo WAV loop, repeated song or individual stem. Select dry or wet, and whether to respect mutes and solos. WAV includes optional bass and uses the master volume. |
| Offline use | Install from a supporting browser | Load once over localhost or HTTPS and allow the service worker to install. Reopen the same address offline. External reference sites still need a connection. |

## Hardware and verification

| Feature | Where to try it | How to check it |
| --- | --- | --- |
| FM1 with Sloop | Hardware → FM1 → panel below a player | Read kit, key, page, length, division and swing. Solo one drum, hide its keys and check a reconstruction. The profile flags unsupported divisions and lengths above 64 steps. |
| Other profiles | Hardware → TR-8S, volca or Cycles | Select parts and pages, practise steps, check memory and download mapped MIDI. The guides use 11 parts and eight variations for TR-8S, 10 parts and a 16-step pattern for volca beats, and six tracks and 64 steps for Model:Cycles. Extra pages can be copied manually. |
| Live MIDI | Sandbox → Play live → MIDI devices | Request access, select ports and channel, then choose General MIDI, a device map or a locally saved custom layout. Record input, send notes and clock, or follow incoming tempo and transport. Tap it back also accepts pad input. |

### Audio limits

- Both importers decode locally with Web Audio. Browser codec support varies. Choose a file up to 12 MB and 30 seconds. Imports are mixed down to mono at 44.1 kHz.
- Samples use 16-bit PCM in IndexedDB with a five-second limit per selection and a 16 MB library cap. The sample player uses mixer level, pan, pitch, send and shorter decay. Kick sweep and snare noise shape synthesized voices only. JSON backups embed sample data. Links, MIDI and text omit it.
- Transcription assumes one to four whole bars of 4/4 at 40–220 BPM. It compares short-term energy in three bands, estimates the bar count and tempo from the selection and attacks, then quantizes to sixteenth notes. A layered hat and snare can register as a single hit. Meters, swing and other instruments need manual editing. The source file stays out of the saved pattern.

### Automated checks

- `node tests/core.test.cjs` checks definitions, links, timing, sequencer effects, MIDI events and round trips, meter, hardware limits, scheduler recovery, translation structure and rhythm scoring.
- `node tests/browser.cjs` uses Playwright and Chromium. It checks startup over localhost, 159 pages at 320, 390 and 1280 pixels, the first-beat walkthrough, single-hit editing, tool navigation, interactive exercises, Spanish grading, comparisons, recovery, offline reload, print content, audio rendering, MIDI simulation, device guides, stage switching and final project export.
- Core tests cover all 49 ring combinations, sample reference handling and clean synthetic loops at four tempos. The browser suite runs `tests/studio.cjs` with isolated storage to check velocity changes, mouse and keyboard reordering, the timeline cursor, sample trim, reload, WAV, backup restore, transcription corrections and a timed polyrhythm exercise.
- Progress tests cover older records, missed checks, hints, repeated submissions, independent mastery, favorite filters, separate beat results and restoring a backup alongside local favorites. The browser suite compares the starting exercise for all 58 beats with the original tracks.
- The browser suite compares wheel segments and hit stacks against every bar of all 58 library patterns. It also exercises playback, keyboard navigation, editing, mute, solo, library cursors, blind comparisons and offline loading of the visuals and font.
- Practice checks cover swung loop boundaries, tempo scaling, individual bars and step ranges, grouping across meters, correcting mistakes across phone pages, and tap charts for matched and missed notes.
- `git diff --check` checks tracked changes for whitespace errors.

Direct `file://` startup is optional in the suite with `DRUM_TEST_FILE=1`. The managed Chromium environment blocked local file navigation, so the verified path uses localhost.

### Physical checks still open

The browser tests use simulated MIDI ports. They verify the messages and application behavior. Real firmware, device-specific note assignments, acoustic balance, touch feel and end-to-end audio latency need physical equipment. For each machine, verify its receiving channel and note layout, audition the kick and hats, and compare one pattern with the grid before trying a longer sequence. Mapped files are standard MIDI. The app makes no native machine-memory writes. Incoming clock estimates tempo and follows transport with browser latency. Continue after Stop restarts the pattern.
