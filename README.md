<h1 align="center">Drum Lab</h1>

<p align="center">
  <b>Learn how drum beats are built, one step at a time.</b><br>
  23 lessons, 58 beats and studies, 14 practice activities, a polyrhythm playground and a step sequencer.
</p>

<p align="center">
  <a href="https://bereciartua.github.io/drum-lab/"><b>▶ Open Drum Lab</b></a>
  &nbsp;·&nbsp;
  <a href="https://bereciartua.github.io/drum-lab/#/learn">Lessons</a>
  &nbsp;·&nbsp;
  <a href="https://bereciartua.github.io/drum-lab/#/library">Beat library</a>
  &nbsp;·&nbsp;
  <a href="https://bereciartua.github.io/drum-lab/#/practice">Practice</a>
  &nbsp;·&nbsp;
  <a href="https://bereciartua.github.io/drum-lab/#/progress">Progress</a>
  &nbsp;·&nbsp;
  <a href="https://bereciartua.github.io/drum-lab/#/sandbox">Sandbox</a>
  &nbsp;·&nbsp;
  <a href="https://bereciartua.github.io/drum-lab/#/about">About &amp; visual guide</a>
</p>

<p align="center">
  <a href="https://bereciartua.github.io/drum-lab/">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/img/home-dark.png">
      <img src="docs/img/home-light.png" alt="Classic house on a labeled rhythm wheel and the matching four-row, 16-step drum grid" width="100%">
    </picture>
  </a>
</p>

Press play on the wheel, then mute the kick by clicking its name in the grid.
Listen for the open hat between beats. Bring the kick back and notice how the
two sounds fit together. Choose another pattern from the beat name menu to
try the same experiment with a different rhythm.

Use the **sun** in the header for Light mode or the **moon** for Dark mode.
The **monitor** in the middle follows your system settings by default.
Drum Lab remembers your choice in this browser.

- **No music background needed.** The course starts at "what is a beat" and
  explains every term as it comes up.
- **Nothing to install, no account.** The built-in kits synthesize every hit
  in the browser. You can also use your own samples or transcribe a drum loop locally.
- **Play and edit every example.** Reset a lesson or library beat, or open
  your version in the sandbox to keep working on it.
- **Made for real machines.** The grid is the same one a hardware step
  sequencer uses, and beats export as MIDI.

See the [feature and verification checklist](docs/implementation.md) for entry points, test coverage and device limitations.

## Seeing a rhythm

The [About page](https://bereciartua.github.io/drum-lab/#/about) walks through
a basic rock beat. Select **Visuals** on a player to explore the same beat
in two ways. Library beats open with both views visible on larger screens.
On phones, **Visuals** starts closed to leave more room for the grid.

- **Rhythm wheel** — Start at the top and follow one bar clockwise. The
  outer ring matches the top row of the grid. Each ring inward is the next
  drum. The four beat colors are red, orange, yellow and white. A dot is a
  soft ghost note, a filled segment is a normal hit and an arrow marks an accent.
- **Hits by step** — Each column stacks the drums that play together.
  Taller blocks are stronger hits. Select a column to stop the loop and hear
  just that step. With the chart focused, use the left and right arrow keys
  to inspect neighboring steps and Enter to hear one.

Both views follow playback, edits and mutes. To practise the ending of the
four-bar [Amen break](https://bereciartua.github.io/drum-lab/#/beat/amen),
stop playback, select **Bar 4** in the chart and press **Loop this bar**.
Press play to hear that bar repeat. The dimmed steps are outside the loop.

The wheel and chart show the written grid. The chart respects solo, mute
and per-hit velocity, before probability, repeats and timing changes.
To see where swing puts the hits across the **whole loop**, open
**Listen & explore → Circle**. Try **Timing** for a closer look at one beat.

### Slow down and count the rhythm

Open **Loop & speed** below the grid. Switch between **50%**, **75%** and
**100%** as you play. For a shorter phrase, choose **Step range** and set
the first and last steps, counting from 1 across the entire pattern. Both
endpoints play. For example, steps 49–56 repeat the first half of bar 4
in the Amen break. Choose **Full pattern** to hear all the bars again.

<details>
  <summary>See bar 4 of the Amen break at 75% speed (102 BPM)</summary>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/loop-dark.png">
    <img src="docs/img/loop-light.png" alt="The Amen break with bar 4 highlighted and Loop and speed set to 75 percent, leaving the original tempo at 136 BPM" width="100%">
  </picture>
</details>

Loop and speed choices are temporary. They leave the saved tempo, shared
links and exports unchanged. A selected range repeats the active sandbox
section until you return to **Full pattern**. Performance mode uses its
own tempo and full sections. Incoming MIDI clock takes precedence over speed.

**Groups** draws brackets above the steps. Try the following examples.

- [Tresillo](https://bereciartua.github.io/drum-lab/#/beat/tresillo) groups eight steps into **3 + 3 + 2**. Tap at the start of each bracket.
- [Son clave](https://bereciartua.github.io/drum-lab/#/beat/son-clave-32) counts **three strikes** in the first half and **two** in the second. [Seven eighths](https://bereciartua.github.io/drum-lab/#/beat/seven-eight) counts **2 + 2 + 3** pulses.
- On the [12-step bell pattern](https://bereciartua.github.io/drum-lab/#/beat/bell-12-8), choose **3 against 2**. Follow the top row with one hand and the bottom row with the other.
- On any editable grid, choose **Hit spacing** for a drum. Each bracket counts steps up to the next hit or the bar line. Change a hit to see the spacing update. Choose **Off** to hide the brackets.

## Your learning dashboard

Open [Progress](https://bereciartua.github.io/drum-lab/#/progress) to pick up
the next lesson or revisit a missed exercise under **Needs practice**. Each
segment in a course bar represents one lesson. Expand a part to see the
lesson titles and their individual milestones.

| Milestone | How to earn it |
| --- | --- |
| **Read** | Choose **Next** at the end of the lesson, start the final project from the last lesson, or solve the exercise. |
| **Completed** | Solve the exercise without **Show answer**. You can use hints and fix mistakes. |
| **Mastered** | Reset or revisit a completed exercise. Solve it on the first check without hints or the answer. |

The totals build on one another. A mastered lesson counts as completed
and read. Pressing **Check my beat** twice on the same solution earns
credit once. Earlier Next clicks count as read, and earlier successful
exercise checks count as completed.

Progress also lists the 14 activities, favorite beats and the drum parts
you’ve rebuilt. It stays in this browser. Use **Sandbox → My beats → Backups**
to move your work to another device.

<a href="https://bereciartua.github.io/drum-lab/#/progress">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/progress-dark.png">
    <img src="docs/img/progress-light.png" alt="Example dashboard with eight lessons read, seven completed, three mastered and two exercises to revisit" width="100%">
  </picture>
</a>

## Four ways in

### 1. Learn · a course in 23 short lessons

<a href="https://bereciartua.github.io/drum-lab/#/learn/syncopation">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/lesson-dark.png">
    <img src="docs/img/lesson-light.png" alt="The syncopation lesson compares two playable grids, On the beat and Tresillo, alongside the 23-lesson course" width="100%">
  </picture>
</a>

Each lesson is a few paragraphs, a few playable examples and a small "your
turn" challenge. Use **Hint** for progressively more specific feedback. Showing an answer helps
you study it. Reset and solve it yourself to record progress. Use **Language / Idioma** to switch the course between English and Spanish. Both versions use the same examples, challenge targets and progress. The rest of the site and some player controls are in English.

Press **Check my beat** to review your attempt on the grid. **+** marks a
missing hit, **×** marks an extra hit and **↕** means the hit needs a
different strength. Use the arrows below the feedback to visit each
mistake, even on another page. Select the instruction to focus that square.
Correct the beat, then check again to earn credit.

<a href="https://bereciartua.github.io/drum-lab/#/learn/syncopation">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/feedback-dark.png">
    <img src="docs/img/feedback-light.png" alt="Tresillo exercise with 3 + 3 + 2 brackets, a missing hit at step 4, an extra hit at step 5 and a wrong level at step 15" width="100%">
  </picture>
</a>

Choose **How to play** below the grid for a quick guide to playback, drawing, swing and zoom. Select the same button again or press Escape to close the guide.

Open **Listen & explore** under a grid to hear the click, tap in a tempo or
see the rhythm as a circle, a five-line drum staff or a timing diagram. Choose a counting subdivision to practise against the grid. **Rhythm DNA** describes density, offbeats, repetition, dynamics and possible syncopations.

#### Phone and keyboard controls

On small screens, page through up to eight steps at a time. **Full grid**
shows the whole pattern. Use **Expand** to fill the screen with one player.
Press **?** outside a form field or open **How to play → Keyboard & display**
to try the alternate beat colors or show one beat per page for larger
editing targets. Both choices persist in this browser.

| Key | Action |
| --- | --- |
| Tab | Move between controls and drum rows |
| Arrow keys | Move between steps and drums, including across pages |
| Home / End | Jump to the first or last step |
| Space / Enter | Edit the focused step |
| Space outside controls | Start or stop playback |
| Escape | Close a panel or return from expanded view |

<details>
  <summary>See the phone layout and display options</summary>
  <p align="center">
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/img/mobile-dark.png">
      <img src="docs/img/mobile-light.png" alt="Amen break on a phone with the wheel collapsed and the first eight steps ready to edit" width="42%">
    </picture>
    <picture>
      <source media="(prefers-color-scheme: dark)" srcset="docs/img/display-dark.png">
      <img src="docs/img/display-light.png" alt="Keyboard shortcuts with one beat per page and alternate beat colors selected" width="42%">
    </picture>
  </p>
</details>

| Part | Lessons |
| --- | --- |
| **1. Foundations** | Pulse, bars and tempo · The grid: 16 steps · Kick, snare and hi-hat · Moving the kick · Hi-hats: the engine · Loud and soft: accents and ghost notes · Swing and shuffle · Syncopation: playing off the beat |
| **2. Classic beats** | Rock and pop · Funk and the famous breaks · Disco, house and techno · Electro, garage, drum and bass, dubstep · Hip-hop: boom bap, lo-fi and trap · Latin and Caribbean rhythms · Afro, triplet and three-time feels |
| **3. Make your own** | A recipe for building a beat · Variation, fills and phrases · From this grid to your hardware |
| **4. Sound design** | Kick pitch sweeps · Snare tone and noise · Open and closed hats · Decay · Low-frequency masking |

[Start with lesson 1 →](https://bereciartua.github.io/drum-lab/#/learn/pulse)

### 2. Library · 58 beats and studies, taken apart

<a href="https://bereciartua.github.io/drum-lab/#/library">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/library-dark.png">
    <img src="docs/img/library-light.png" alt="Beat library with search, style filters, the rhythm family tree and playable pattern cards" width="100%">
  </picture>
</a>

Search by name or choose a style, or choose **Filters** to narrow the list by level, feel, speed, grid and number of instruments. **Clear all** restores the full library.

Star a beat on its card, detail page or practice page to add it to
**Favorites**. Combine the Favorites filter with search, style and other
filters. Select the star again to remove the beat.

Press play on a card to follow the cursor through every bar. Select its
miniature grid or title to open the beat with the wheel, hit chart and
editable grid together. The beat name menu on the home page includes
all 58 patterns too.

| Style | Beats |
| --- | --- |
| **Rock & pop** | Basic rock beat · Rock beat with a double kick · Pop-rock pickup · Half-time rock · Four-on-the-snare (Motown) · Stomp, stomp, clap · Heavy stomp · Bo Diddley beat |
| **Funk & breaks** | Sixteenth-note funk · Funky Drummer style · Impeach the President style · Amen break |
| **Disco, house & techno** | Disco · Classic house · Deep house · Techno |
| **Electro & bass music** | Electro (808 style) · Drum & bass two-step · UK garage 2-step · Dubstep half-time |
| **Hip-hop** | Boom bap · Lo-fi hip-hop · Trap |
| **Latin & Caribbean** | Son clave 3-2 and 2-3 · Rumba clave · Tresillo · Dembow (reggaeton) · Bossa nova · Samba · Reggae one drop · Reggae steppers · Cumbia |
| **Afro, triplets & three-time** | Afrobeats style · Standard bell pattern (12/8) · Shuffle · 12/8 slow ballad · Waltz (3/4) |
| **More rhythms** | Jazz ride · Second line · Blues · Gospel · Punk · Hardcore · Double bass · Ska · Dancehall · Amapiano · Baile funk · Footwork · Jungle · Acid house · Industrial · 5/4 · 7/4 · 7/8 · Tintal and Dadra counting |

<a href="https://bereciartua.github.io/drum-lab/#/beat/funky-drummer">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/beat-dark.png">
    <img src="docs/img/beat-light.png" alt="Funky Drummer style with a four-ring wheel, stacked hits, editable grid and notes on the snare accents and ghost notes" width="100%">
  </picture>
</a>

Start with **Build this beat** to add one part at a time. Use **Compare** to switch at the next loop boundary. Choose a second beat with the same grid or try the suggested variation.
Alternate or morph between two versions, highlight changes, or test your
ear blind. The family tree links related rhythms for listening comparisons.

### 3. Sandbox · build your own

<a href="https://bereciartua.github.io/drum-lab/#/sandbox">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/sandbox-dark.png">
    <img src="docs/img/sandbox-light.png" alt="Techno in the sandbox with six drum rows, undo, redo, Save beat and the six Beat tools" width="100%">
  </picture>
</a>

On an empty grid, try **Guide me**. Follow the outlines for kick, snare and closed hat, then press **Play beat**. You can start the walkthrough again under **How to play**. To draw freely, dismiss the prompt or ignore it.

Choose a tool below the grid. **All tools** returns to the menu. Orange buttons above the grid indicate active settings such as Fill or Solo. Press one to turn it off.

- **Edit beat → Drum rows** lets you add any of 11 drums, copy a row or shift every hit. **Make a rhythm** changes the track length, generates a variation or distributes hits evenly.
- **Edit beat → One hit** lets you select a square without erasing it. Adjust timing, volume, probability, roll or playback conditions. Leave this panel to draw again.
- **Edit beat → Beat settings** changes the length and spacing of the grid. Choose two to seven beats per bar, one to four bars and five subdivisions, including triplets and 32nds. In 7/8 the grid counts eighths and MIDI uses the equivalent quarter-note tempo.
- **Mixer** adjusts one drum at a time. Try changing its pitch and pressing the drum’s preview button. **Timing & bass** adds timing variation or bass accompaniment.
- **Play live → Pads** supports keys 1–9, 0 and minus. **Record** writes incoming hits to the nearest step as you play. **Fill** activates hits marked Fill only.
- **Arrange a song** chains sections A–D. Select an unused letter to copy your loop, edit the copy and try AAAB with **Play sequence** checked. **Song builder** adds and reorders repeated sections.
- Open **Play live → Pads → Performance mode** for large pads, mutes, recording, fills, a temporary tempo and queued section changes. Recording is restricted to the section selected in the editor.

#### Draw dynamics

In [Sandbox](https://bereciartua.github.io/drum-lab/#/sandbox), start from
**Sixteenth-note funk** and open **Edit beat → Velocity**. Select **Closed hat**
and try a high bar on every fourth step with softer hits in between.
The numbers are MIDI velocities from 1 to 127. Raising an empty step adds
a hit. Zero removes it. Use ↑ and ↓ to adjust a value or ← and → to change
steps. **Reset velocities** clears loudness overrides for the selected drum
and bar. Use **Undo** to recover deleted hits.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/velocity-dark.png">
  <img src="docs/img/velocity-light.png" alt="Sixteen draggable closed-hat velocity bars with louder downbeats and quieter steps between them" width="100%">
</picture>

#### Arrange a song

Open **Arrange a song → Sections**. Create A, then select B to copy it and
change the ending. In **Song builder**, choose a section, give it a label
and set how often it repeats. **Start sequence** replaces the order.
**Append** adds more loops, up to 32. Drag a block, use its buttons or
focus its heading and press ← or → to reorder.

Each block spans the number of bars in that section. Repeated letters share
the same pattern and label. Unused letters play A. Choose **Full pattern**
under **Loop & speed** before pressing **Play song**. The cursor follows
the current step in the timeline and overview.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/timeline-dark.png">
  <img src="docs/img/timeline-light.png" alt="A six-bar arrangement with an intro, two verses, two choruses and a fill" width="100%">
</picture>

#### Bring your own sounds

Open **Mixer → Samples**, choose a drum and import a short recording.
Adjust the start and end of the waveform, preview the selection, then
**Save and assign**. A sample can last up to five seconds. Reuse it from
the sample library on another row or section. **Use kit sound** removes
one assignment. **Delete sample** removes the audio from the library,
so every project using it falls back to its kit.

<details>
  <summary>See a snare trimmed to 370 milliseconds</summary>
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/samples-dark.png">
    <img src="docs/img/samples-light.png" alt="The snare waveform with trim boundaries at 495 and 865 milliseconds, preview and assignment controls" width="100%">
  </picture>
</details>

#### Turn a drum recording into an editable grid

Open **My beats → Transcribe audio** and choose **Try demo loop** or import
one to four complete bars of a 4/4 drum loop. Both audio importers accept
browser-decodable files such as WAV or MP3 up to 12 MB and 30 seconds.

1. Trim from the first downbeat to the end of the final bar.
2. Check the estimated bar count and tempo. If the pulse sounds twice as
   fast or slow, change the bar count. Adjust sensitivity to find quieter hits.
3. Compare **Preview selection** with **Play detected beat**. Toggle steps
   to correct the suggested kick, snare and closed hat parts.
4. Choose **Use in this section** to replace the current grid. Undo restores
   the previous section.

The detector looks for sudden changes in three frequency bands and snaps
hits to sixteenth notes. It works best on isolated, steady drum loops.
Overlapping sounds can hide a hit or trigger the wrong drum. Swing, vocals
and long reverbs can reduce accuracy. Set the trim, sensitivity, bars and
tempo before correcting steps, because each adjustment rebuilds the grid.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/img/transcription-dark.png">
  <img src="docs/img/transcription-light.png" alt="A two-second loop with detected attacks marked above an editable 120 BPM drum grid" width="100%">
</picture>

#### Keep your work

Edits save a local draft. Undo and redo cover up to 100 changes while the
sandbox stays open. Use Ctrl/Cmd+Z or Ctrl/Cmd+Shift+Z. Save named projects
for later and use **My beats → Saved beats → Save as** for independent copies. A project includes its
four sections and sequence. **My beats → Backups** keeps recovery copies
from before opening shared links or saved projects. Download a JSON backup
before clearing browser storage. Restoring adds the backed-up projects and
merges course progress, mastery, favorites, activities and beat practice results.
Backups include the entire local sample library. Consider which recordings
they contain before sharing a backup. Transcription saves the edited pattern
and leaves the source recording out of the project.

#### Exchange files

- **Export & share → Link or text → Copy link** shares the selected section with its mix and per-hit settings. Links can get long on dense patterns. **Copy as text** preserves the grid and three hit levels. Both include muted rows. Links and MIDI omit custom audio. Render WAV to share how the samples sound.
- Under **My beats → Import**, paste a text grid or import up to four bars of a type 0 or 1 MIDI drum clip. Channel 10 takes priority. The importer quantises supported notes to a fixed grid and reads a single tempo and meter.
- Under **Export & share → Download**, General MIDI export can include swing. MIDI exports one section. Mapped device files leave swing to the device. Choose whether to respect temporary mute and solo settings.
- WAV renders stereo 16-bit audio at 44.1 kHz, including the sequence when enabled. Pick one track for a stem and select Dry to omit reverb. Renders are limited to three minutes and 12,000 drum triggers. Randomised settings can vary between renders.
- **Export & share → Teacher tools** turns a pattern into a printable worksheet, answer key or a link with a missing track to reconstruct. The answer travels with the link.

### 4. Practice · train your ear

<a href="https://bereciartua.github.io/drum-lab/#/practice/10">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/practice-dark.png">
    <img src="docs/img/practice-light.png" alt="The Practice playground starts with four kick hits and buttons to add a snare, closed hat or clap" width="100%">
  </picture>
</a>

[Open Practice](https://bereciartua.github.io/drum-lab/#/practice) for 14
activities, including listening quizzes, drum reconstruction, tap timing,
a simplified playground, sound design, hardware practice and a final
project based on your sandbox draft. A daily exercise changes at midnight UTC.
**Beat detective** asks for style, tempo and a musical clue. The final project checks the active draft and offers WAV and MIDI export.

#### Play two rhythms at once

In the [Polyrhythm playground](https://bereciartua.github.io/drum-lab/#/practice/poly),
start with **3 against 2**. Each ring makes one turn in the same time.
Count six equal steps. The outer drum plays on **1, 3, 5** and the inner
drum on **1, 4**. The white line connects the two hits on step 1.

Mute either ring to learn it alone. Choose **4 against 3**, **5 against 4**
or set each ring to two through eight pulses. **Inner BPM** sets the speed
of the inner drum. **Start exercise** plays both parts once, then gives
you a turn to tap the outer part over the inner one. Use Space or the pad.
Check the timing of each tap and find matched ratios under **Progress**.

<a href="https://bereciartua.github.io/drum-lab/#/practice/poly">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/polyrhythm-dark.png">
    <img src="docs/img/polyrhythm-light.png" alt="Three rim hits against two kick hits on concentric rings, with a six-step comparison below" width="100%">
  </picture>
</a>

#### Practice any library beat

Choose **Practice** on any of the 58 beats or use **Practice a library beat**
on the Practice page. Try the [Funky Drummer snare](https://bereciartua.github.io/drum-lab/#/practice/beat/funky-drummer/snare).

1. Choose a drum under **Rebuild**, or choose **Full beat** to start with an empty grid.
2. Select **Hear the target**. For a tricky passage, set **Loop & speed** and play the target again.
3. Fill in the missing hits, including accents and ghost notes. Play your version and choose **Check my beat**.
4. Use the mistake markers to correct your version. After **Show answer**, reset and rebuild to earn credit.

Solved parts get checkmarks in **Rebuild**. The dashboard suggests another
part to try. These results are tracked separately from course mastery and
the 14 activities. The original library beat stays intact.

<a href="https://bereciartua.github.io/drum-lab/#/practice/beat/funky-drummer/snare">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/rebuild-dark.png">
    <img src="docs/img/rebuild-light.png" alt="Funky Drummer practice with a blank snare row between the programmed hi-hat and kick rows" width="100%">
  </picture>
</a>

#### Tap timing

In [Tap it back](https://bereciartua.github.io/drum-lab/#/practice/9), listen to
one bar of snare, then repeat it with Space, a screen tap or a MIDI pad.
Compare the target squares with your taps below them. Each row magnifies
one strike. Left of center is early and right is late. A hit can match
one target within 115 ms. The chart lists missed notes and marks extra
taps with ×. Scores include your device’s latency.

<a href="https://bereciartua.github.io/drum-lab/#/practice/9">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/timing-dark.png">
    <img src="docs/img/timing-light.png" alt="Target and played snare hits with early and late offsets, a missed note on step 9 and an extra tap" width="100%">
  </picture>
</a>

## Playing on hardware

Select **Hardware → FM1** in the header to follow a beat on the M-VAVE FM-1
running the community [Sloop firmware](https://github.com/isod89/sloop-fm1).
For the example below, open [Classic house](https://bereciartua.github.io/drum-lab/#/beat/house)
and collapse **Visuals**.

<a href="https://bereciartua.github.io/drum-lab/#/beat/house">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/img/fm1-dark.png">
    <img src="docs/img/fm1-light.png" alt="Classic house with FM1 setup, a keyboard diagram for each drum and the step keys lit up" width="100%">
  </picture>
</a>

- The **setup panel** shows the track, a kit to try, tempo, swing on Sloop’s
  0 to 100 scale, DIV and LENGTH.
- Each **keyboard diagram** shows the black key that selects the drum
  and the white keys to press. Hard and ghost hits are marked.
- **Download MIDI** creates a file for *Import MIDI* in the
  [Sloop web editor](https://isod89.github.io/sloop-fm1/webapp/editor/).
  The FM1 profile flags unsupported subdivisions and patterns over 64 steps.
- Look for **On the FM1** notes in the course and the
  [full guide](https://bereciartua.github.io/drum-lab/#/learn/device) in Part 3.

> [!NOTE]
> The device facts come from the Sloop 2.8.5 guide and have not been checked
> on hardware yet. The MIDI export was tested against the Sloop web editor's
> mock device. Drum Lab is not affiliated with M-VAVE or the Sloop project.

**Guided entry** steps through a sound and page at a time. Solo each sound or check your recall with **Memory test**. In Practice, **Hardware quiz** includes a playable ratchet, fill and variation exercise.

The **Hardware** menu also has Roland TR-8S, Korg volca beats and Elektron Model:Cycles profiles. Each offers a part selector, step pads, memory checks and MIDI mapping with capacity checks. Some sounds need substitutions. These profiles supply standard MIDI files and instructions for manual entry. They do not write native machine patterns.
In the sandbox, **Play live → Step sheets** offers manual step sheets for a
16-pad Roland TR layout, Korg volca beats and Elektron Model:Cycles.
These are study aids. Check the division, page controls and sound choices
against the manual for your model.

**Play live → MIDI devices** requests browser permission only when you press Find MIDI
devices. Choose an input to play and record, or an output for notes and
optional transport and clock. The alternative **Follow MIDI tempo and transport** estimates incoming tempo from 24 ticks per quarter note and responds to Start and Stop. It has browser latency and restarts at the beginning on Continue after Stop. Check the receiving channel and note mapping before playback. Live layouts include General MIDI, the four machine profiles and custom mappings you can save. Live MIDI has been checked with simulated ports only.

## How to read a beat

The default bar has 16 steps, four beats each cut in four. Count them "1 e & a, 2 e & a,
3 e & a, 4 e & a". Each drum gets a row, and a filled square is a hit.

Use **Export & share → Link or text → Copy as text** in the sandbox to
get a pattern like this one from the Funky Drummer example above.

```text
Funky Drummer style | 100 BPM | grid 4x4x1
OH  .... ...x .... .x..
CH  xxxx xxx. xxxx x.xx
SD  .... X..o .o.o X..o
BD  x.x. ..x. ..x. .x..
```

`.` rest · `o` ghost (soft) · `x` normal hit · `X` accent

The grid numbers give steps per beat, beats per bar and number of bars, in that order.

## Run it yourself

There is nothing to build. From the project folder, run the local server.

```bash
python3 -m http.server 4173 --bind 127.0.0.1
```

Visit [Drum Lab locally](http://127.0.0.1:4173/). Progress and saved beats are stored in the
browser's local storage. Samples use IndexedDB with a 16 MB library limit
and are stored as mono 16-bit PCM at 44.1 kHz. The app serves static files
and has no analytics or account system.
Use localhost or HTTPS for offline caching, installation and Web MIDI in
supported browsers. After the first successful load, reopen the same address offline.

## Verification

Run `node tests/core.test.cjs` with a current Node.js version. The optional
browser suite uses Playwright and Chromium. Install Playwright in your test
environment, then run `node tests/browser.cjs`. Set `CHROMIUM_PATH` if the
browser executable lives outside `/usr/bin/chromium`. Tests use a temporary
loopback server and isolated browser storage.

### Refresh the README screenshots

With the local server running, run `node docs/screenshots.cjs` using
Playwright’s Chromium. For a system installation, use
`CHROMIUM_PATH=/usr/bin/chromium node docs/screenshots.cjs`. The script
captures 19 views in light and dark mode in `docs/img/`. Each uses a fresh
browser context. The dashboard and timeline use example data. The audio
screenshots use WAV files rendered by Drum Lab. Append one or more view
names such as `velocity timeline` to refresh only those images.

## Under the hood

The app uses plain HTML, CSS and JavaScript with no build step or runtime
libraries. It serves [Inter](fonts/Inter-LICENSE.txt) locally and caches it for offline use.

| File | What it does |
| --- | --- |
| `index.html` | Page shell |
| `css/style.css`, `css/studio.css` | Responsive styling, light and dark |
| `js/model.js` | Pattern format, encoding, small helpers |
| `js/theme.js` | Restores the theme before first paint and follows system changes in System mode |
| `js/audio.js` | Nine synthesized kits and sample playback with Web Audio |
| `js/samples.js`, `js/clips.js` | IndexedDB sample library, waveform trimming, preview and assignment |
| `js/transcribe.js` | Local onset detection, tempo estimation and drum grid suggestions |
| `js/composer.js` | Velocity bars and the arrangement timeline |
| `js/poly.js` | Polyrhythm cycles, animated rings and tap exercise |
| `js/transport.js` | Playback clock and section changes |
| `js/midi.js` | Saves a pattern as a MIDI drum file |
| `js/patterns.js` | The beat library |
| `js/lessons.js` | The course text and examples |
| `js/guide.js` | Player help, keyboard and display options, guided first beat and tool navigation |
| `js/devices.js` | The device layer: FM1 mode (key maps, panel, lesson notes) |
| `js/player.js` | The playable step grid |
| `js/visuals.js` | Labeled rhythm wheel, hit stacks and step auditioning |
| `js/rehearsal.js` | Loop and speed controls, rhythm brackets and exercise feedback |
| `js/app.js` | Pages, challenges and navigation |
| `js/learning.js` | Local progress, course milestones, favorites and the learning dashboard |
| `js/timing.js`, `js/io.js` | Shared event timing, MIDI and text import, WAV rendering |
| `js/catalogue.js`, `js/course.js` | Extra studies, discovery, exercises and language selection |
| `js/ui.js`, `js/views.js` | Controls, visualisations, comparisons and guided builds |
| `js/workspace.js`, `js/studio.js` | History, projects, arrangement, editing, mixer and performance |
| `js/practice.js`, `js/hardware.js` | Practice, worksheets, device guides and Web MIDI |
| `js/es.js`, `js/sound.js` | Spanish lessons and bilingual sound labs |
| `js/notation.js`, `js/rhythm.js` | Drum staff, tap scoring and timing charts, listening and hardware exercises |
| `js/profiles.js`, `js/performance.js` | Device layouts and live performance controls |
| `sw.js`, `manifest.webmanifest` | Offline cache and installation |
| `docs/screenshots.cjs` | Captures README screenshots with Playwright |

### Add a beat

Add an entry to `js/patterns.js`. One string per drum, grouped by beat, in the
notation above:

```js
{
  id: 'basic-rock', name: 'Basic rock beat', genre: 'rock', bpm: 110, kit: 'live',
  tracks: {
    chh:   'x.x. x.x. x.x. x.x.',
    snare: '.... x... .... x...',
    kick:  'x... .... x... ....',
  },
  blurb: 'The most played drum beat in history.',
  notes: ['Kick on beats 1 and 3.', 'Snare on beats 2 and 4.', 'Closed hat on every eighth note.'],
},
```

### Add a device

For an interactive profile, see `js/profiles.js` and the Sloop mapping in `js/devices.js`. Update the live layout chooser and step sheets in `js/hardware.js`, then test the note map and capacity in `tests/core.test.cjs`.
