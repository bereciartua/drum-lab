/* Drum Lab: the library of classic beats.
 *
 * Notation, one string per instrument, grouped by beat:
 *   '.' rest   'o' ghost (soft)   'x' normal hit   'X' accent
 * spb = steps per beat (4 = sixteenth notes, 3 = triplets, 8 = 32nd notes).
 *
 * Patterns named after a famous recording are simplified study versions of the
 * widely published transcriptions, not note-perfect copies.
 */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const DL = (root.DL = root.DL || {});

  DL.GENRES = [
    { id: 'rock', name: 'Rock & pop' },
    { id: 'funk', name: 'Funk & breaks' },
    { id: 'dance', name: 'Disco, house & techno' },
    { id: 'bass', name: 'Electro & bass music' },
    { id: 'hiphop', name: 'Hip-hop' },
    { id: 'latin', name: 'Latin & Caribbean' },
    { id: 'world', name: 'Afro, triplets & three-time' },
  ];

  const HATS_8 = 'x.x. x.x. x.x. x.x.';
  const BACKBEAT = '.... x... .... x...';
  const FOUR_FLOOR = 'x... x... x... x...';
  const OFFBEAT = '..x. ..x. ..x. ..x.';

  DL.PATTERNS = [
    /* ---------- Rock & pop ---------- */
    {
      id: 'basic-rock', name: 'Basic rock beat', genre: 'rock', bpm: 110, kit: 'live',
      tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... .... x... ....' },
      blurb: 'The most played drum beat in history: kick on 1 and 3, snare on 2 and 4, hats on every eighth note.',
      notes: [
        'Kick on beats 1 and 3 (steps 1 and 9).',
        'Snare on beats 2 and 4 (steps 5 and 13). This is the backbeat.',
        'Closed hat on every eighth note: all the numbers and all the "&"s.',
      ],
    },
    {
      id: 'rock-push', name: 'Rock beat with a double kick', genre: 'rock', bpm: 112, kit: 'live',
      tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... .... x.x. ....' },
      blurb: 'The basic rock beat plus one extra kick on the "& of 3". Boom, bap, boom-boom, bap.',
      notes: [
        'Start from the basic rock beat.',
        'Add a kick on the "& of 3" (step 11). It pushes the bar toward the last snare.',
      ],
    },
    {
      id: 'pop-rock', name: 'Pop-rock pickup', genre: 'rock', bpm: 120, kit: 'live',
      tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... ..x. x... ....' },
      blurb: 'A kick on the "& of 2" leads into beat 3. You have heard this under thousands of pop choruses.',
      notes: [
        'Kick on 1, the "& of 2" (step 7) and 3.',
        'The extra kick lands just after the snare and pulls you into the second half of the bar.',
      ],
    },
    {
      id: 'half-time', name: 'Half-time rock', genre: 'rock', bpm: 120, kit: 'live',
      tracks: { chh: HATS_8, snare: '.... .... x... ....', kick: 'x... ..x. .... ....' },
      blurb: 'One snare per bar, on beat 3. The tempo has not changed, but the beat feels half as fast and twice as heavy.',
      notes: [
        'Move the snare from 2 and 4 to beat 3 only (step 9).',
        'Kick on 1 and the "& of 2".',
        'Hats keep the original speed, which is why it still feels like the same song.',
      ],
    },
    {
      id: 'motown', name: 'Four-on-the-snare (Motown)', genre: 'rock', bpm: 128, kit: 'live',
      tracks: { chh: HATS_8, snare: 'x... x... x... x...', kick: 'x... ..x. x... ....' },
      blurb: 'The snare hits every beat instead of only 2 and 4. Relentless and joyful, the sound of 60s soul stompers.',
      notes: [
        'Snare on all four beats.',
        'Kick underneath on 1, the "& of 2" and 3.',
        'Because the snare never rests, the kick is what gives the bar its shape.',
      ],
    },
    {
      id: 'stomp-clap', name: 'Stomp, stomp, clap', genre: 'rock', bpm: 81, kit: 'live',
      tracks: { clap: BACKBEAT, kick: 'x.x. .... x.x. ....' },
      blurb: 'Two kicks and a clap, the stadium chant. Proof that a beat needs no hi-hats to work.',
      notes: [
        'Two kicks as eighth notes: on the beat and the "&" (steps 1 and 3, then 9 and 11).',
        'Clap on beats 2 and 4.',
        'The silence after each clap is part of the pattern.',
      ],
    },
    {
      id: 'heavy-stomp', name: 'Heavy stomp (Levee style)', genre: 'rock', bpm: 72, kit: 'live',
      tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'xx.. ...x ..xx ....' },
      blurb: 'A slow, huge rock groove with double kicks, in the style of Led Zeppelin\'s "When the Levee Breaks".',
      notes: [
        'Two fast kicks open the bar (steps 1 and 2).',
        'A kick on the "a of 2" (step 8) and two more on the "& of 3" and "a of 3" (steps 11 and 12).',
        'Slow tempo plus busy kick: heavy but still moving.',
      ],
    },
    {
      id: 'bo-diddley', name: 'Bo Diddley beat', genre: 'rock', bpm: 104, kit: 'live',
      tracks: { shaker: 'xxxx xxxx xxxx xxxx', toml: 'x..x ..x. ..x. x...', kick: 'x... .... x... ....' },
      blurb: 'The 3-2 son clave played on the toms. An Afro-Cuban rhythm that became a rock and roll signature.',
      notes: [
        'Low tom plays the 3-2 clave: steps 1, 4, 7, then 11 and 13.',
        'Shaker (maracas) fills every sixteenth note.',
        'Compare it with the son clave in the Latin section: same rhythm, different instrument.',
      ],
    },

    /* ---------- Funk & breaks ---------- */
    {
      id: 'funk-16', name: 'Sixteenth-note funk', genre: 'funk', bpm: 100, kit: 'live',
      tracks: { chh: 'XoxoXoxoXoxoXoxo', snare: '.... X..o .o.. X..o', kick: 'x..x ..x. ..x. ....' },
      blurb: 'Hats on every sixteenth, a syncopated kick and quiet ghost notes on the snare between the backbeats.',
      notes: [
        'Hats on all 16 steps, loud on the beat and soft in between.',
        'Snare accents on 2 and 4, plus ghost notes (soft taps) on steps 8, 10 and 16.',
        'Kick on 1, then off the beat: steps 4, 7 and 11.',
      ],
    },
    {
      id: 'funky-drummer', name: 'Funky Drummer style', genre: 'funk', bpm: 100, kit: 'live',
      tracks: {
        ohh: '.... ...x .... .x..',
        chh: 'xxxx xxx. xxxx x.xx',
        snare: '.... X..o .o.o X..o',
        kick: 'x.x. ..x. ..x. .x..',
      },
      blurb: 'Based on Clyde Stubblefield\'s break for James Brown, one of the most sampled drum beats ever recorded.',
      notes: [
        'Sixteenth-note hats with two open hats (steps 8 and 14) that let the groove breathe.',
        'Snare accents on 2 and 4, surrounded by ghost notes.',
        'Kick on 1, the "& of 1", the "& of 2", the "& of 3" and the "e of 4".',
      ],
    },
    {
      id: 'impeach', name: 'Impeach the President style', genre: 'funk', bpm: 96, kit: 'live',
      tracks: {
        ohh: '.... .... ..x. ....',
        chh: 'x.x. x.xx x... x.x.',
        snare: BACKBEAT,
        kick: 'x... ...x x... ..x.',
      },
      blurb: 'Based on the Honey Drippers break that hip-hop producers sampled for decades. Sparse, lazy, perfect.',
      notes: [
        'Kick on 1, then the "a of 2" and 3 back to back (steps 8 and 9), then the "& of 4".',
        'One open hat on the "& of 3" (step 11).',
        'Plain snare on 2 and 4. The character is all in the kick and that open hat.',
      ],
    },
    {
      id: 'amen', name: 'Amen break', genre: 'funk', bpm: 136, kit: 'live', bars: 4,
      tracks: {
        ohh: '.... .... .... .... | .... .... .... .... | .... .... .... .... | .... .... ..x. ....',
        chh: 'x.x. x.x. x.x. x.x. | x.x. x.x. x.x. x.x. | x.x. x.x. x.x. x.x. | x.x. x.x. x... x.x.',
        snare: '.... X..o .o.. X..x | .... X..o .o.. X..x | .... X..o .o.. ..X. | .o.. X..o .o.. ..X.',
        kick: 'x.x. .... ..xx .... | x.x. .... ..xx .... | x.x. .... ..x. .... | ..xx .... ..x. ....',
      },
      blurb: 'Four bars from The Winstons\' "Amen, Brother". Sped up and chopped, it became the backbone of jungle and drum and bass.',
      notes: [
        'Bars 1 and 2 are the same: kick on 1 and the "& of 1", then two kicks on steps 11 and 12.',
        'In bar 3 the last snare arrives late, on the "& of 4" instead of beat 4.',
        'Bar 4 delays the kick and adds a crash (the open hat here). That stumble is the famous part.',
        'Push the tempo to 165 or more to hear it turn into jungle.',
      ],
    },

    /* ---------- Disco, house & techno ---------- */
    {
      id: 'disco', name: 'Disco', genre: 'dance', bpm: 118, kit: 'live',
      tracks: { ohh: OFFBEAT, chh: 'xx.x xx.x xx.x xx.x', snare: BACKBEAT, kick: FOUR_FLOOR },
      blurb: 'Kick on every beat, snare on 2 and 4, and an open hat barking on every off-beat.',
      notes: [
        'Kick on all four beats: four-on-the-floor.',
        'Snare on 2 and 4.',
        'Open hat on every "&". Closed hats fill the other sixteenths.',
      ],
    },
    {
      id: 'house', name: 'Classic house', genre: 'dance', bpm: 124, kit: 'electro',
      tracks: { clap: BACKBEAT, ohh: OFFBEAT, chh: 'oo.o oo.o oo.o oo.o', kick: FOUR_FLOOR },
      blurb: 'Disco rebuilt on a drum machine: four-on-the-floor kick, clap on 2 and 4, open hat on the off-beats.',
      notes: [
        'Kick on every beat.',
        'Clap on 2 and 4, right on top of the kick.',
        'Open hat on every "&": the un-TSS, un-TSS.',
        'Soft closed hats on the remaining sixteenths add shimmer.',
      ],
    },
    {
      id: 'deep-house', name: 'Deep house', genre: 'dance', bpm: 120, swing: 56, kit: 'electro',
      tracks: {
        shaker: 'oooo oooo oooo oooo',
        rim: '...x ..x. .... ..x.',
        clap: BACKBEAT,
        chh: OFFBEAT,
        kick: FOUR_FLOOR,
      },
      blurb: 'Slower, softer and slightly swung. A syncopated rim click does the talking over a steady kick.',
      notes: [
        'Same four-on-the-floor skeleton as classic house.',
        'A closed hat on the off-beats instead of an open one keeps it gentle.',
        'Rim clicks off the beat (steps 4, 7 and 15) add the conversation.',
        'A touch of swing (56%) makes the shaker shuffle.',
      ],
    },
    {
      id: 'techno', name: 'Techno', genre: 'dance', bpm: 132, kit: 'electro',
      tracks: {
        toml: '...x ..x. .x.. x..x',
        clap: BACKBEAT,
        ohh: OFFBEAT,
        chh: 'o..o o..o o..o o..o',
        kick: FOUR_FLOOR,
      },
      blurb: 'Faster and harder than house. A low tom repeating every three steps creates a rolling loop against the kick.',
      notes: [
        'Four-on-the-floor kick with open hats on the off-beats.',
        'Low tom every third step (steps 4, 7, 10, 13, 16): a group of 3 against the kick\'s group of 4.',
        'Mute the clap to hear how hypnotic it gets with less.',
      ],
    },

    /* ---------- Electro & bass music ---------- */
    {
      id: 'electro', name: 'Electro (808 style)', genre: 'bass', bpm: 126, kit: 'boom808',
      tracks: {
        cowbell: 'x.x. ..x. .x.x ..x.',
        clap: BACKBEAT,
        chh: 'x.xx x.xx x.xx x.xx',
        snare: BACKBEAT,
        kick: 'x... ..x. ..x. ....',
      },
      blurb: 'The early-80s drum machine funk behind electro and breakdance records: syncopated kick, stiff hats, cowbell.',
      notes: [
        'Kick on 1, the "& of 2" and the "& of 3": it dodges beat 3 completely.',
        'Snare and clap together on 2 and 4.',
        'Machine-tight hats and a syncopated cowbell. No swing at all, the stiffness is the style.',
      ],
    },
    {
      id: 'dnb', name: 'Drum & bass two-step', genre: 'bass', bpm: 172, kit: 'electro',
      tracks: { chh: 'X.x. X.x. X.x. X.x.', snare: BACKBEAT, kick: 'x... .... ..x. ....' },
      blurb: 'The standard drum and bass skeleton. Just two kicks and two snares per bar, at very high speed.',
      notes: [
        'Kick on 1 and on the "& of 3" (step 11).',
        'Snare on 2 and 4.',
        'At 172 BPM this simple pattern feels fast and urgent. Slow it to 90 and it becomes a hip-hop beat.',
      ],
    },
    {
      id: 'uk-garage', name: 'UK garage 2-step', genre: 'bass', bpm: 132, swing: 62, kit: 'electro',
      tracks: {
        rim: '.... ...x .x.. ....',
        clap: BACKBEAT,
        chh: '..xo ..xo ..xo ..xo',
        kick: 'x... .... ..x. ....',
      },
      blurb: 'House tempo, but the kick skips beats 2, 3 and 4. Heavy swing on the hats gives the skippy shuffle.',
      notes: [
        'Kick on 1 and the "& of 3" only. No four-on-the-floor.',
        'Clap on 2 and 4.',
        'Off-beat hats with a swung ghost note after each one.',
        'Set swing back to 50% to hear how much of the style lives in that one slider.',
      ],
    },
    {
      id: 'dubstep', name: 'Dubstep half-time', genre: 'bass', bpm: 140, kit: 'boom808',
      tracks: { chh: 'o.x. o.x. o.x. o.xx', snare: '.... .... x... ....', kick: 'x... .... ..x. ....' },
      blurb: 'Counted at 140 BPM but the snare only lands on beat 3, so it feels like a slow, heavy 70.',
      notes: [
        'Kick on 1, snare on 3. That is the whole skeleton.',
        'A second kick right after the snare (the "& of 3").',
        'Lots of empty space: the bass line is supposed to fill it.',
      ],
    },

    /* ---------- Hip-hop ---------- */
    {
      id: 'boom-bap', name: 'Boom bap', genre: 'hiphop', bpm: 90, swing: 60, kit: 'live',
      tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... ...x ..x. ....' },
      blurb: 'The 90s hip-hop beat: hard kick (boom), hard snare (bap) and swung, slightly lazy timing.',
      notes: [
        'Snare on 2 and 4.',
        'Kick on 1, the "a of 2" (step 8) and the "& of 3" (step 11).',
        'Swing at 60% delays that step-8 kick so it leans back. Try 50% to hear it stiffen up.',
      ],
    },
    {
      id: 'lofi', name: 'Lo-fi hip-hop', genre: 'hiphop', bpm: 78, swing: 64, kit: 'live',
      tracks: {
        shaker: 'o.oo o.oo o.oo o.oo',
        rim: BACKBEAT,
        chh: 'x.x. x.x. x.x. x.xo',
        kick: 'x.x. .... ..x. ....',
      },
      blurb: 'Slow, soft and heavily swung. A rim click replaces the snare and everything sits a little behind the beat.',
      notes: [
        'Rim click on 2 and 4 instead of a full snare.',
        'Kick on 1 and the "& of 1", then again on the "& of 3".',
        'Swing at 64%, almost a full shuffle.',
      ],
    },
    {
      id: 'trap', name: 'Trap', genre: 'hiphop', bpm: 140, kit: 'boom808', spb: 8,
      tracks: {
        clap: '........ ........ x....... ........',
        chh: 'x...x... x...x.x. x...x... x.x.xxxx',
        kick: 'x.....x. ........ ....x... ........',
      },
      blurb: 'Half-time clap on beat 3, booming 808 kick and hi-hats that break into fast rolls.',
      notes: [
        'This grid has 32 steps per bar so the hi-hat rolls fit.',
        'Hats play steady eighth notes, then double and quadruple speed at the end of the bar.',
        'Clap on beat 3 only, so 140 BPM feels like a slow 70.',
        'On a 16-step machine: use a ratchet or roll function for the fast hats, or program it across two bars.',
      ],
    },

    /* ---------- Latin & Caribbean ---------- */
    {
      id: 'son-clave-32', name: 'Son clave 3-2', genre: 'latin', bpm: 100, kit: 'live',
      tracks: { clave: 'x..x ..x. ..x. x...', chh: 'o... o... o... o...' },
      blurb: 'Five strokes that organise Afro-Cuban music: three in the first half of the bar, two in the second.',
      notes: [
        'First half (the "3 side"): steps 1, 4 and 7.',
        'Second half (the "2 side"): steps 11 and 13.',
        'The soft hat marks the four beats so you can hear how the clave pulls against them.',
      ],
    },
    {
      id: 'son-clave-23', name: 'Son clave 2-3', genre: 'latin', bpm: 100, kit: 'live',
      tracks: { clave: '..x. x... x..x ..x.', chh: 'o... o... o... o...' },
      blurb: 'The same clave started from the other half: two strokes first, then three.',
      notes: [
        'The "2 side" comes first: steps 3 and 5.',
        'Then the "3 side": steps 9, 12 and 15.',
        'Which side comes first depends on the melody of the song.',
      ],
    },
    {
      id: 'rumba-clave', name: 'Rumba clave 3-2', genre: 'latin', bpm: 100, kit: 'live',
      tracks: { clave: 'x..x ...x ..x. x...', chh: 'o... o... o... o...' },
      blurb: 'Son clave with one stroke pushed a step later. A tiny change that makes it feel much more off-balance.',
      notes: [
        'Same as son clave 3-2, except the third stroke moves from step 7 to step 8.',
        'Toggle that one square back and forth while it plays to hear the difference.',
      ],
    },
    {
      id: 'tresillo', name: 'Tresillo', genre: 'latin', bpm: 100, kit: 'electro',
      tracks: { rim: 'x..x ..x. x..x ..x.', kick: FOUR_FLOOR },
      blurb: 'Three hits spread over eight steps as 3 + 3 + 2. The most widely borrowed rhythm in popular music.',
      notes: [
        'Count the gaps: 3 steps, 3 steps, 2 steps. Then again.',
        'It is the first half of the son clave, repeated.',
        'Over a steady kick it gives the instant feel of reggaeton, dancehall and a lot of modern pop.',
      ],
    },
    {
      id: 'dembow', name: 'Dembow (reggaeton)', genre: 'latin', bpm: 94, kit: 'electro',
      tracks: { chh: HATS_8, snare: '...x ..x. ...x ..x.', kick: FOUR_FLOOR },
      blurb: 'The reggaeton engine: four-on-the-floor kick with the snare filling in the rest of the tresillo.',
      notes: [
        'Kick on every beat.',
        'Snare on steps 4 and 7, then 12 and 15: never on a beat.',
        'Kick plus snare together spell out 3 + 3 + 2. Boom-ch-boom-chick.',
      ],
    },
    {
      id: 'bossa-nova', name: 'Bossa nova', genre: 'latin', bpm: 72, kit: 'live',
      tracks: { rim: 'x..x ..x. ..x. .x..', chh: 'xxxx xxxx xxxx xxxx', kick: 'x..x x..x x..x x..x' },
      blurb: 'A soft Brazilian groove: steady hats, a heartbeat kick and a five-stroke rim pattern floating on top.',
      notes: [
        'Kick: a long-short heartbeat, steps 1 and 4 of every beat.',
        'Rim click on steps 1, 4, 7, 11 and 14, the "bossa clave".',
        'Hats play every step, quietly.',
      ],
    },
    {
      id: 'samba', name: 'Samba (simplified)', genre: 'latin', bpm: 100, kit: 'live',
      tracks: {
        shaker: 'XooX XooX XooX XooX',
        toml: '.... X... .... X...',
        rim: 'x.x. xx.x .x.x x.x.',
        kick: 'x..x x..x x..x x..x',
      },
      blurb: 'The bossa kick at carnival speed, with a low drum on beats 2 and 4 and a chattering high part on top.',
      notes: [
        'Same heartbeat kick as bossa nova.',
        'Low tom stands in for the surdo, the big bass drum that answers on beats 2 and 4.',
        'Shaker accents the first and last sixteenth of each beat.',
        'The rim plays a tamborim-style line. A real samba school layers a dozen parts like this.',
      ],
    },
    {
      id: 'one-drop', name: 'Reggae one drop', genre: 'latin', bpm: 146, kit: 'live',
      tracks: { rim: '.... .... x... ....', chh: 'x.x. X.x. x.x. X.x.', kick: '.... .... x... ....' },
      blurb: 'No kick or rim on beat 1. Kick and rim land together on beat 3, turning the usual rock logic upside down.',
      notes: [
        'The kick skips beat 1. That is the "drop".',
        'Kick and rim click together on beat 3.',
        'Hats play eighth notes with accents on 2 and 4, where the guitar skank would be.',
        'Feel it at half speed: it sways rather than drives.',
      ],
    },
    {
      id: 'steppers', name: 'Reggae steppers', genre: 'latin', bpm: 140, kit: 'live',
      tracks: { rim: '.... .... x... ....', chh: 'x.x. X.x. x.x. X.x.', kick: FOUR_FLOOR },
      blurb: 'One drop with the kick filled in on every beat. A marching, militant reggae and dub groove.',
      notes: [
        'Kick on all four beats.',
        'Rim click still on beat 3.',
        'It is four-on-the-floor, but the tempo feel and the beat-3 rim keep it reggae rather than house.',
      ],
    },
    {
      id: 'cumbia', name: 'Cumbia', genre: 'latin', bpm: 92, kit: 'live',
      tracks: { shaker: 'X.xx X.xx X.xx X.xx', tomh: OFFBEAT, kick: FOUR_FLOOR },
      blurb: 'A steady kick, a scraper playing long-short-short, and a drum answering on every off-beat.',
      notes: [
        'Shaker (standing in for the guiro): long, short-short, on every beat.',
        'High tom on every "&", like the open conga tone.',
        'Kick on every beat.',
      ],
    },

    /* ---------- Afro, triplets & three-time ---------- */
    {
      id: 'afrobeats', name: 'Afrobeats style', genre: 'world', bpm: 104, kit: 'electro',
      tracks: {
        shaker: 'XoxoXoxoXoxoXoxo',
        rim: '.... x... .... x..x',
        kick: 'x..x ..x. x..x ..x.',
      },
      blurb: 'One common recipe for modern West African pop: a tresillo kick, a light rim on 2 and 4 and a busy shaker.',
      notes: [
        'Kick plays the tresillo (3 + 3 + 2) instead of four-on-the-floor.',
        'Rim click on 2 and 4, with a pickup on the last step.',
        'Shaker on every sixteenth, accented on the beats.',
      ],
    },
    {
      id: 'bell-12-8', name: 'Standard bell pattern (12/8)', genre: 'world', bpm: 110, kit: 'live', spb: 3,
      tracks: { cowbell: 'x.x .xx .x. x.x', shaker: 'x.. x.. x.. x..', kick: 'x.. ... x.. ...' },
      blurb: 'The seven-stroke bell that guides a huge family of West African and Afro-Cuban rhythms. Three steps per beat.',
      notes: [
        'This grid has 12 steps: four beats of three.',
        'Bell on steps 1, 3, 5, 6, 8, 10 and 12.',
        'The shaker marks the four beats. Notice how few bell strokes actually land on them.',
      ],
    },
    {
      id: 'shuffle', name: 'Shuffle', genre: 'world', bpm: 118, kit: 'live', spb: 3,
      tracks: { chh: 'x.x x.x x.x x.x', snare: '... x.. ... x..', kick: 'x.. ..x x.. ...' },
      blurb: 'The basic rock beat on a triplet grid: every beat is split long-short. Blues, swing and glam rock live here.',
      notes: [
        'Each beat has three steps. Hats play the first and third: long, short.',
        'Snare on 2 and 4, kick on 1 and 3, exactly like the basic rock beat.',
        'One pickup kick on the last triplet before beat 3.',
      ],
    },
    {
      id: 'ballad-12-8', name: '12/8 slow ballad', genre: 'world', bpm: 66, kit: 'live', spb: 3,
      tracks: { chh: 'xxx xxx xxx xxx', snare: '... x.. ... x..', kick: 'x.. ... x.x ...' },
      blurb: 'Hats play all three steps of every beat. The swaying feel of doo-wop, soul ballads and slow blues.',
      notes: [
        'Hats on all 12 steps: 1-trip-let, 2-trip-let...',
        'Snare on 2 and 4.',
        'Kick on 1 and 3, with one extra on the last triplet of beat 3.',
      ],
    },
    {
      id: 'waltz', name: 'Waltz (3/4)', genre: 'world', bpm: 150, kit: 'live', beats: 3,
      tracks: { chh: '.... x... x...', kick: 'x... .... ....' },
      blurb: 'Three beats per bar instead of four: oom-pah-pah. Count 1-2-3, 1-2-3.',
      notes: [
        'This bar has only three beats, so the grid has 12 steps.',
        'Kick on 1 (oom), hats on 2 and 3 (pah-pah).',
        'Almost everything else on this site is in four. This is here so you know other shapes exist.',
      ],
    },
  ];

  DL.PATTERN_MAP = {};
  DL.PATTERNS.forEach((p) => (DL.PATTERN_MAP[p.id] = p));
})();
