/* Drum Lab: the course.
 *
 * Each lesson is a list of blocks:
 *   P(html)            paragraph
 *   H(text)            sub-heading
 *   UL([html, ...])    bullet list
 *   NOTE(html)         highlighted aside
 *   TABLE(head, rows)  small table
 *   BEAT(def, extra)   playable grid. def is a pattern definition or the id of
 *                      a library pattern. extra: { caption, opts, challenge }
 *   LINKS([ids])       cards linking to library patterns
 */
(function () {
  'use strict';
  const root = typeof window !== 'undefined' ? window : globalThis;
  const DL = (root.DL = root.DL || {});

  const P = (html) => ({ t: 'p', html });
  const H = (text) => ({ t: 'h', text });
  const UL = (items) => ({ t: 'ul', items });
  const NOTE = (html) => ({ t: 'note', html });
  const TABLE = (head, rows) => ({ t: 'table', head, rows });
  const BEAT = (def, extra) => Object.assign({ t: 'beat', def }, extra || {});

  const HATS_8 = 'x.x. x.x. x.x. x.x.';
  const BACKBEAT = '.... x... .... x...';
  const FOUR_FLOOR = 'x... x... x... x...';

  DL.PARTS = [
    { id: 'foundations', name: 'Foundations' },
    { id: 'classics', name: 'Classic beats' },
    { id: 'build', name: 'Make your own' },
  ];

  DL.LESSONS = [
    /* =================== PART 1: FOUNDATIONS =================== */
    {
      id: 'pulse', part: 'foundations', title: 'Pulse, bars and tempo',
      summary: 'What a beat is, how beats group into bars, and what BPM means.',
      blocks: [
        P('Almost all the music you know has a steady pulse underneath it: the thing your foot taps along to without being asked. Each tap is a <b>beat</b>.'),
        P('Beats come in groups. In most pop, rock, hip-hop and dance music the group is four: <b>1, 2, 3, 4</b>, 1, 2, 3, 4. One group of four is a <b>bar</b>. A drum pattern is usually one or two bars long, played round and round.'),
        BEAT({ name: 'A plain pulse', bpm: 90, kit: 'live', tracks: { clave: 'X... x... x... x...' } }, {
          caption: 'Press play and count out loud: 1, 2, 3, 4. Beat 1 is louder so you can hear where each bar starts.',
        }),
        NOTE('The coloured blocks are the four beats of the bar: <b>red</b> is beat 1, <b>orange</b> beat 2, <b>yellow</b> beat 3 and <b>white</b> beat 4. That colour code is the same everywhere on this site.'),
        H('Tempo'),
        P('<b>Tempo</b> is how fast the beats go by, measured in beats per minute (BPM). 60 BPM is one beat per second, 120 BPM is two. Drag the tempo slider above while it plays: the pattern stays the same, only the speed changes.'),
        TABLE(['Style', 'Typical tempo'], [
          ['Hip-hop, lo-fi', '75 to 100 BPM'],
          ['Reggaeton', '90 to 100 BPM'],
          ['Pop and rock', '100 to 130 BPM'],
          ['House', '118 to 128 BPM'],
          ['Techno', '125 to 140 BPM'],
          ['Trap, dubstep', '130 to 150 BPM (felt at half speed)'],
          ['Drum and bass', '165 to 175 BPM'],
        ]),
        H('Your first beat'),
        P('Now swap the click for a kick drum on every beat. This has a name, <b>four-on-the-floor</b>, and it is the entire foundation of disco, house and techno.'),
        BEAT({ name: 'Four-on-the-floor', bpm: 120, kit: 'electro', tracks: { kick: FOUR_FLOOR } }, {
          caption: 'Four kicks, one per beat. Click any square to add or remove a hit and hear what happens.',
        }),
      ],
    },
    {
      id: 'grid', part: 'foundations', title: 'The grid: 16 steps',
      summary: 'How a bar is sliced into sixteen steps, and how to count them.',
      blocks: [
        P('A kick on every beat is a start, but most of the interesting things in a drum pattern happen <i>between</i> the beats. So drum machines slice each beat into four equal <b>steps</b>. Four beats times four steps gives the famous <b>16 steps</b> per bar.'),
        P('Musicians count those steps like this: <b>1 e &amp; a, 2 e &amp; a, 3 e &amp; a, 4 e &amp; a</b> (say "one-ee-and-uh").'),
        UL([
          'The <b>numbers</b> are the beats themselves: steps 1, 5, 9 and 13.',
          'The <b>&amp;</b> ("and") sits exactly halfway between two beats: steps 3, 7, 11 and 15. These are the <b>off-beats</b>.',
          'The <b>e</b> and <b>a</b> are the in-between steps: all the even-numbered ones.',
        ]),
        P('The same closed hi-hat, played at three different densities:'),
        BEAT({ name: 'Quarter notes', bpm: 100, kit: 'electro', tracks: { chh: FOUR_FLOOR, kick: 'x... .... .... ....' } }, {
          caption: 'One hit per beat: only the numbers.', opts: { stepNumbers: true },
        }),
        BEAT({ name: 'Eighth notes', bpm: 100, kit: 'electro', tracks: { chh: HATS_8, kick: 'x... .... .... ....' } }, {
          caption: 'Two hits per beat: the numbers and the "&"s. Count 1 &amp; 2 &amp; 3 &amp; 4 &amp;.', opts: { stepNumbers: true },
        }),
        BEAT({ name: 'Sixteenth notes', bpm: 100, kit: 'electro', tracks: { chh: 'xxxx xxxx xxxx xxxx', kick: 'x... .... .... ....' } }, {
          caption: 'Four hits per beat: every single step.', opts: { stepNumbers: true },
        }),
        NOTE('The names are fractions of a bar. A <b>quarter note</b> lasts a quarter of the bar (one beat), an <b>eighth note</b> half a beat, a <b>sixteenth note</b> one step. When someone says "put the hats on eighths", they mean every other step.'),
        P('On hardware with 16 step buttons, the buttons are these same 16 steps. Beats live on buttons 1, 5, 9 and 13, which is why those are often marked or coloured differently.'),
        BEAT({ name: 'Off-beat hats', bpm: 122, kit: 'electro', tracks: { chh: '', kick: FOUR_FLOOR } }, {
          opts: { stepNumbers: true },
          challenge: {
            goal: 'The kick is already on every beat. Add a <b>closed hat on every "&amp;"</b>: the step exactly halfway between two kicks.',
            target: { chh: '..x. ..x. ..x. ..x.' },
            success: 'That is the classic "un-tss, un-tss" of house music. Two instruments, eight hits, and it already makes people nod.',
          },
        }),
      ],
    },
    {
      id: 'three-voices', part: 'foundations', title: 'Kick, snare and hi-hat',
      summary: 'The three core drum sounds and the job each one does.',
      blocks: [
        P('Nearly every drum beat, on a real kit or a machine, is built from three sounds. Each has a job.'),
        UL([
          '<b>Kick</b> (bass drum): the low thump. It is the anchor, and it almost always marks beat 1.',
          '<b>Snare</b> (or a clap): the sharp crack. It answers the kick, usually on beats 2 and 4. That answer has a name: the <b>backbeat</b>.',
          '<b>Hi-hat</b>: the short metallic tick. It fills in the grid between the other two, keeps time and sets the energy.',
        ]),
        P('Low, high, low, high: <i>boom, bap, boom, bap</i>, with the hats ticking through it. Here it is as the most played beat in history.'),
        BEAT('basic-rock', {
          caption: 'Click a track name on the left to mute it. Listen to the kick and snare alone, then bring the hats back.',
        }),
        P('Why does it work? The kick and snare take turns, like a question and an answer, and they never land together. The hats run at twice their speed and glue the two together. Everything you will learn from here on is a variation on this idea.'),
        BEAT({ name: 'Build the basic beat', bpm: 110, kit: 'live', tracks: { chh: '', snare: '', kick: '' } }, {
          challenge: {
            goal: 'Rebuild it from memory. <b>Kick</b> on beats 1 and 3, <b>snare</b> on beats 2 and 4, <b>closed hat</b> on every eighth note (all the numbers and all the "&amp;"s).',
            target: { chh: HATS_8, snare: BACKBEAT, kick: 'x... .... x... ....' },
            success: 'You just programmed the beat behind half the songs on the radio.',
          },
        }),
      ],
    },
    {
      id: 'kick', part: 'foundations', title: 'Moving the kick',
      summary: 'Keep everything else fixed and hear how much the kick placement changes a beat.',
      blocks: [
        P('Keep the snare on 2 and 4, keep the hats on eighths, and change <i>only</i> where the kick falls. This one decision is where most of a beat\'s personality comes from.'),
        BEAT({ name: 'Kick on 1 and 3', bpm: 108, kit: 'live', tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... .... x... ....' } }, {
          caption: 'The plain version. Solid, square, predictable.',
        }),
        BEAT({ name: 'Add the "& of 3"', bpm: 108, kit: 'live', tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... .... x.x. ....' } }, {
          caption: 'One extra kick after beat 3. Two kicks in a row push the bar toward the last snare.',
        }),
        BEAT({ name: 'Pickup into 3', bpm: 108, kit: 'live', tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... ..x. x... ....' } }, {
          caption: 'Now the extra kick comes <i>before</i> beat 3, on the "& of 2". It leans forward.',
        }),
        BEAT({ name: 'Off the beat', bpm: 108, kit: 'live', tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x..x ..x. ..x. ....' } }, {
          caption: 'After beat 1, every kick avoids the beats. The snare is now the only thing holding the bar steady. This is the road to funk.',
        }),
        H('Things to notice'),
        UL([
          '<b>Beat 1 nearly always gets a kick.</b> It tells the listener where the bar starts.',
          '<b>A kick just before a snare</b> pushes into it. A kick just after a snare answers it.',
          '<b>Kick and snare rarely hit the same step</b> in rock, funk and hip-hop. Dance music is the exception: there the kick plays straight through.',
          '<b>Fewer kicks sound heavier.</b> More kicks sound busier and lighter on their feet.',
        ]),
        BEAT({ name: 'Place the kick', bpm: 96, kit: 'live', tracks: { chh: HATS_8, snare: BACKBEAT, kick: '' } }, {
          challenge: {
            goal: 'Hats and snare are done. Put the <b>kick</b> on beat 1, on the "&amp; of 2" and on the "&amp; of 3".',
            target: { kick: 'x... ..x. ..x. ....' },
            success: 'Notice there is no kick on beat 3 at all. Leaving a strong beat empty is one of the oldest tricks for making a beat groove.',
          },
        }),
      ],
    },
    {
      id: 'hats', part: 'foundations', title: 'Hi-hats: the engine',
      summary: 'How hat density changes the energy, and what open hats are for.',
      blocks: [
        P('The hats decide how busy and how fast a beat <i>feels</i>, without the tempo changing at all. Same kick, same snare, same BPM:'),
        BEAT({ name: 'Hats on eighths', bpm: 100, kit: 'live', tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... .... x.x. ....' } }, {
          caption: 'Relaxed and roomy.',
        }),
        BEAT({ name: 'Hats on sixteenths', bpm: 100, kit: 'live', tracks: { chh: 'xxxx xxxx xxxx xxxx', snare: BACKBEAT, kick: 'x... .... x.x. ....' } }, {
          caption: 'Twice as many hats: more urgent, more driving. It also sounds a bit like a machine gun, which the next lesson fixes.',
        }),
        H('Open and closed'),
        P('A hi-hat is two cymbals on a pedal. Pressed together they give a short <b>closed</b> "ts". Let apart they ring: an <b>open</b> "tsss". Because it is one instrument, closing the hat cuts the ring off. Drum machines copy this: a closed hat step silences an open hat that is still sounding.'),
        P('Open hats are loud and attention-grabbing, so they are used sparingly, mostly in two places: on the <b>off-beats</b> (the disco and house move), or once at the <b>end of the bar</b>, like a breath before beat 1 comes round again.'),
        BEAT('disco', { caption: 'Open hat on every "&". Mute the open hat track to hear how much energy leaves with it.' }),
        BEAT({ name: 'A breath at the end', bpm: 110, kit: 'live', tracks: { ohh: '', chh: HATS_8, snare: BACKBEAT, kick: 'x... .... x... ....' } }, {
          challenge: {
            goal: 'Swap the very last closed hat (the "&amp; of 4", step 15) for an <b>open hat</b>: remove the closed one and add an open one in the same place.',
            target: { ohh: '.... .... .... ..x.', chh: 'x.x. x.x. x.x. x...' },
            success: 'The open hat rings across the bar line and gets cut off by the closed hat on beat 1. Drummers do this constantly.',
          },
        }),
      ],
    },
    {
      id: 'dynamics', part: 'foundations', title: 'Loud and soft: accents and ghost notes',
      summary: 'Why hitting every note equally hard sounds robotic, and how to fix it.',
      blocks: [
        P('A drummer never hits every note with the same force. Some hits are pushed, some are barely touched, and that pattern of loud and soft is as much a part of the beat as the pattern of notes.'),
        P('This site has three levels. Most drum machines have something similar, as an accent button or a velocity setting per step.'),
        UL([
          '<b>Accent</b>: a loud hit, shown with a <b>&gt;</b> mark. That is the accent sign from sheet music.',
          '<b>Normal</b>: a filled square.',
          '<b>Ghost</b>: a very soft hit, shown as a small dot. You feel it more than hear it.',
        ]),
        BEAT({ name: 'Flat sixteenths', bpm: 96, kit: 'live', tracks: { chh: 'xxxx xxxx xxxx xxxx', snare: BACKBEAT, kick: 'x... .... x.x. ....' } }, {
          caption: 'Every hat at the same level. Stiff.',
        }),
        BEAT({ name: 'Shaped sixteenths', bpm: 96, kit: 'live', tracks: { chh: 'XoxoXoxoXoxoXoxo', snare: BACKBEAT, kick: 'x... .... x.x. ....' } }, {
          caption: 'Same notes: accent on the beat, ghost on the "e" and "a". Suddenly it sounds like a hand playing.',
        }),
        H('Ghost notes on the snare'),
        P('Funk drummers fill the gaps between the backbeats with tiny, quiet snare taps. They add motion without adding weight: the loud snares on 2 and 4 are still clearly the boss.'),
        BEAT('funk-16', { caption: 'Mute the snare, then bring it back and listen for the soft taps around the two loud hits.' }),
        P('To draw accents and ghosts yourself, pick <b>Accent</b> or <b>Ghost</b> under a grid, then click squares. Clicking a square that already has that level removes it.'),
        BEAT({ name: 'Shape the snare', bpm: 96, kit: 'live', tracks: { chh: HATS_8, snare: '.... x..x .x.. x..x', kick: 'x... ..x. ..x. ....' } }, {
          challenge: {
            goal: 'All five snare hits are the same level, and it sounds cluttered. Make the snares on <b>beats 2 and 4 accents</b>, and turn the <b>other three into ghost notes</b>.',
            target: { snare: '.... X..o .o.. X..o' },
            success: 'Same five hits, completely different result. Dynamics are the cheapest way to make a programmed beat feel played.',
          },
        }),
      ],
    },
    {
      id: 'swing', part: 'foundations', title: 'Swing and shuffle',
      summary: 'One slider that turns a stiff beat into a bouncing one.',
      blocks: [
        P('So far all 16 steps have been evenly spaced. That is called <b>straight</b> timing. <b>Swing</b> delays every second step (the "e"s and "a"s) by a little, so pairs of steps go long-short, long-short. The beats and the "&amp;"s stay exactly where they were.'),
        BEAT({ name: 'Swing test', bpm: 88, kit: 'live', tracks: { chh: 'XoxoXoxoXoxoXoxo', snare: BACKBEAT, kick: 'x... ...x ..x. ....' } }, {
          caption: 'Press play, then drag the <b>Swing</b> slider slowly from 50% up to 66% and back.',
        }),
        TABLE(['Swing', 'What it sounds like'], [
          ['50%', 'Straight. Rock, techno, electro, most pop.'],
          ['54 to 58%', 'A subtle lean. House, garage, a lot of modern pop.'],
          ['58 to 64%', 'The hip-hop bounce. Boom bap and lo-fi live here.'],
          ['66%', 'Full shuffle. The delayed step lands two thirds of the way through: a triplet.'],
        ]),
        P('The percentage says how much of each pair the first step takes. At 50% the two steps share the time equally. At 66% the first step takes two thirds and the second gets what is left.'),
        H('Triplet grids'),
        P('At 66% swing each beat is really being split into <b>three</b> parts rather than four. Some music is simply thought of that way from the start: three steps per beat, twelve per bar, counted "1-trip-let, 2-trip-let". Blues shuffles, swing jazz and slow soul ballads all work like this.'),
        BEAT('shuffle', { caption: 'The basic rock beat on a 12-step triplet grid. Hats play the first and last step of each beat.' }),
        NOTE('Swing is a standard setting on nearly every drum machine and groovebox, sometimes for the whole pattern and sometimes per track. It is usually the first thing to try when a beat is correct but lifeless.'),
      ],
    },
    {
      id: 'syncopation', part: 'foundations', title: 'Syncopation: playing off the beat',
      summary: 'Why hits in unexpected places make a rhythm groove, and the 3+3+2 pattern behind half of pop.',
      blocks: [
        P('Some steps are <b>strong</b>: the beats, and to a lesser degree the "&amp;"s. The others are <b>weak</b>. Your ear expects important things to happen on strong steps. <b>Syncopation</b> means going against that: putting a hit on a weak step, or leaving a strong step empty.'),
        BEAT({ name: 'On the beat', bpm: 100, kit: 'electro', tracks: { rim: FOUR_FLOOR, kick: FOUR_FLOOR } }, {
          caption: 'Rim click right on top of the kick. Correct, and completely flat.',
        }),
        BEAT('tresillo', { caption: 'The same kick, with the rim spread over the bar as 3 + 3 + 2 steps. Only one rim hit in three lands with a kick.' }),
        H('3 + 3 + 2'),
        P('That second rhythm is the <b>tresillo</b>. Half a bar has eight steps. Divide them evenly and you get 4 + 4, which is just the beat. Divide them as <b>3 + 3 + 2</b> and you get three hits that start together with the beat, drift away from it, and snap back. It arrived in the Americas from Africa via Cuba, and it now sits under reggaeton, dancehall, afrobeats, trap hi-hats and a huge share of chart pop.'),
        H('Anticipation'),
        P('The simplest syncopation of all: take a hit that sits on a beat and move it one step earlier. It arrives before you expect it, and the beat it left behind stays silent.'),
        BEAT({ name: 'Square', bpm: 100, kit: 'live', tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... .... x... ....' } }, {
          caption: 'Kick on beat 3, as expected.',
        }),
        BEAT({ name: 'Anticipated', bpm: 100, kit: 'live', tracks: { chh: HATS_8, snare: BACKBEAT, kick: 'x... ...x .... ....' } }, {
          caption: 'The same kick moved one step early, to the "a of 2". Beat 3 is now empty and the whole bar tilts forward.',
        }),
        BEAT({ name: 'Program the tresillo', bpm: 100, kit: 'electro', tracks: { rim: '', kick: FOUR_FLOOR } }, {
          opts: { stepNumbers: true },
          challenge: {
            goal: 'Program the tresillo on the <b>rim</b>, twice across the bar. Start on step 1 and count gaps of 3, 3 and 2 steps, then do the same again from step 9.',
            target: { rim: 'x..x ..x. x..x ..x.' },
            success: 'Steps 1, 4, 7, then 9, 12, 15. You will meet this shape again in almost every style in Part 2.',
          },
        }),
      ],
    },

    /* =================== PART 2: CLASSIC BEATS =================== */
    {
      id: 'rock', part: 'classics', title: 'Rock and pop',
      summary: 'The backbeat family: basic rock, half-time, Motown and the stadium stomp.',
      blocks: [
        P('Rock and pop drumming is built on the <b>backbeat</b>: snare on 2 and 4, no matter what. Almost every beat here is the basic rock beat with one thing changed.'),
        BEAT('basic-rock', { caption: 'The reference point. Everything below is a variation of this.' }),
        BEAT('rock-push', { caption: 'One extra kick on the "& of 3".' }),
        BEAT('pop-rock', { caption: 'The extra kick moves to the "& of 2", pulling into beat 3.' }),
        H('Changing the snare'),
        P('The snare defines how fast a beat feels. Play it half as often and the music seems to slow down, even though the tempo and the hats have not moved. That is <b>half-time</b>: breakdowns, heavy choruses, and later all of trap and dubstep.'),
        BEAT('half-time', { caption: 'Snare on beat 3 only.' }),
        P('Go the other way and put the snare on every beat, and you get the stomping drive of 60s soul.'),
        BEAT('motown', { caption: 'Snare on all four beats. The kick is now what gives the bar its shape.' }),
        H('Less is more'),
        BEAT('stomp-clap', { caption: 'No hats, no snare. Two kicks and a clap, and a lot of silence.' }),
        BEAT('heavy-stomp', { caption: 'Slow tempo, busy kick. Heavy and moving at the same time.' }),
        NOTE('<b>Try this:</b> open any of these and move a single kick one step left or right. Most positions still sound like a usable beat. The backbeat is very forgiving, which is exactly why it took over popular music.'),
      ],
    },
    {
      id: 'funk-breaks', part: 'classics', title: 'Funk and the famous breaks',
      summary: 'Ghost notes, sixteenth-note hats and the handful of drum breaks that built hip-hop and jungle.',
      blocks: [
        P('Funk takes the rock backbeat and fills the space around it: hats move up to sixteenth notes, the kick goes off the beat, and the snare whispers ghost notes between its two loud hits. The snare on 2 and 4 is still there. It is the fixed point that lets everything else move.'),
        BEAT('funk-16', { caption: 'A generic funk groove. Every ingredient from Part 1 is in here: syncopated kick, accents, ghosts.' }),
        H('What is a break?'),
        P('On many soul and funk records the band drops out for a few bars and leaves the drummer alone. That is a <b>break</b>. In the 1970s DJs started looping those few bars on two turntables to keep dancers going, and when samplers arrived producers lifted them straight off the records. A handful of breaks have since been reused on thousands of tracks.'),
        BEAT('funky-drummer', { caption: 'Sixteenth hats, ghost-note snare, and two open hats that make it breathe.' }),
        BEAT('impeach', { caption: 'Much sparser. Listen for the double kick in the middle and the single open hat.' }),
        H('The Amen break'),
        P('Four bars of drums from a 1969 B-side. Played at its original speed it is a loose funk beat. Sped up and chopped into pieces it became the rhythm of jungle and drum and bass. The first two bars are identical, the third delays its last snare, and the fourth stumbles: the kick arrives late and a crash lands in an odd place.'),
        BEAT('amen', { caption: 'Two lines, four bars. Once you know it, raise the tempo to 165 and it turns into jungle.' }),
        NOTE('These are simplified study versions. Real breaks have tiny timing and loudness variations in every hit, which is a big part of why producers sample them rather than reprogram them.'),
      ],
    },
    {
      id: 'four-floor', part: 'classics', title: 'Disco, house and techno',
      summary: 'Four-on-the-floor: the steady kick, the off-beat hat and how small changes separate the styles.',
      blocks: [
        P('Dance music starts from one decision: <b>the kick plays every beat</b> and never stops. With the kick fixed, the style is decided by everything around it.'),
        BEAT('disco', { caption: 'A live drummer\'s version: snare on 2 and 4, open hat on every off-beat.' }),
        P('House is disco rebuilt on a drum machine. The snare becomes a clap, the hats get simpler and more mechanical, and the open hat on the off-beat becomes the signature.'),
        BEAT('house', { caption: 'Mute tracks one at a time. Kick and open hat alone are already house.' }),
        BEAT('deep-house', { caption: 'Softer hats, a little swing and a syncopated rim click.' }),
        P('Techno pushes the tempo, strips out the warmth and often adds a part whose length does not divide evenly into the bar, so the loop seems to roll forward.'),
        BEAT('techno', { caption: 'The low tom hits every three steps while the kick hits every four.' }),
        H('The recipe'),
        UL([
          'Kick on steps 1, 5, 9 and 13. Do not touch it.',
          'Clap or snare on beats 2 and 4 (steps 5 and 13), on top of the kick.',
          'Open or closed hat on the off-beats (steps 3, 7, 11 and 15).',
          'Then add <b>one</b> syncopated element: a rim, a tom, a shaker, a cowbell.',
          'Tempo roughly 118 to 128 for house, 125 to 140 for techno.',
        ]),
      ],
    },
    {
      id: 'broken', part: 'classics', title: 'Electro, garage, drum and bass, dubstep',
      summary: 'Electronic styles that break up the steady kick.',
      blocks: [
        P('Not all electronic music is four-on-the-floor. A whole family of styles, often grouped as <b>breakbeat</b> or <b>bass music</b>, keeps the snare where you expect it and breaks the kick up instead.'),
        BEAT('electro', { caption: 'Early-80s drum machine funk. The kick skips beat 3 entirely. No swing: the stiffness is the point.' }),
        H('Two kicks, two snares'),
        P('Drum and bass has one of the simplest skeletons of any style. It is the speed that makes it sound complicated.'),
        BEAT('dnb', { caption: 'Kick on 1 and the "& of 3", snare on 2 and 4. Drop the tempo to 90 and it becomes a hip-hop beat.' }),
        P('UK garage uses almost the same skeleton at house tempo, then swings it hard. The missing kicks are where the name "2-step" comes from.'),
        BEAT('uk-garage', { caption: 'Set swing to 50% and back to 62% while it plays.' }),
        H('Half-time'),
        P('Dubstep sits at about 140 BPM, but with the snare only on beat 3 it feels like 70. The drums are deliberately sparse, because the bass is meant to fill the gaps.'),
        BEAT('dubstep', { caption: 'Kick on 1, snare on 3, lots of space.' }),
        NOTE('<b>Same skeleton, different tempo.</b> Drum and bass, UK garage and a boom-bap beat share nearly the same kick and snare. Tempo, swing and sound choice do the rest. When a beat is not working, try changing those before changing the notes.'),
      ],
    },
    {
      id: 'hiphop', part: 'classics', title: 'Hip-hop: boom bap, lo-fi and trap',
      summary: 'Swung kicks, lazy timing, half-time claps and hi-hat rolls.',
      blocks: [
        P('Hip-hop grew out of the funk breaks from two lessons ago, so its beats inherit their shape: snare on 2 and 4, syncopated kick. What changed was the <b>feel</b>: slower, heavier, and swung.'),
        H('Boom bap'),
        P('Named after its own sound: <i>boom</i> for the kick, <i>bap</i> for the snare. Tempo around 85 to 95, hats on eighths, and enough swing that the off-beat kicks arrive a little late.'),
        BEAT('boom-bap', { caption: 'Drag swing down to 50% and back up to 60%. The notes are the same. The attitude is not.' }),
        BEAT('lofi', { caption: 'Slower and softer, with a rim click instead of a snare and even more swing.' }),
        H('Trap'),
        P('Trap flips the feel to <b>half-time</b>: the tempo is around 140, but the clap or snare lands only on beat 3, so you nod at 70. The kick is a long, booming 808. The hi-hats do the busy work: steady eighth notes that suddenly double or quadruple in speed. Those bursts are called <b>rolls</b>.'),
        BEAT('trap', { caption: 'This grid has 32 steps per bar, so the fast hat rolls fit. Look at the end of beats 2 and 4.' }),
        NOTE('A 16-step machine cannot show a 32nd-note roll directly. Look for a function called <b>ratchet</b>, <b>roll</b>, <b>retrigger</b> or <b>sub-step</b>, which repeats a hit several times inside one step. Failing that, program the beat across two bars at double tempo.'),
        H('The recipe'),
        UL([
          '<b>Boom bap:</b> 85 to 95 BPM, swing 58 to 64%, snare on 2 and 4, kick on 1 plus two or three off-beat hits, hats on eighths.',
          '<b>Trap:</b> 130 to 150 BPM, no swing, clap on beat 3, sparse 808 kicks, eighth-note hats with rolls.',
        ]),
      ],
    },
    {
      id: 'latin', part: 'classics', title: 'Latin and Caribbean rhythms',
      summary: 'Clave, tresillo, dembow, bossa nova, samba, reggae and cumbia.',
      blocks: [
        P('In rock the anchor is the backbeat. In Afro-Cuban music the anchor is the <b>clave</b>: a five-stroke pattern, traditionally played on two wooden sticks, that every other instrument lines up with.'),
        BEAT('son-clave-32', { caption: 'Three strokes in the first half of the bar, two in the second: "3-2". The soft hat marks the beats.' }),
        BEAT('son-clave-23', { caption: 'The same pattern started from its other half: "2-3".' }),
        BEAT('rumba-clave', { caption: 'One stroke moved one step later. Toggle step 7 and step 8 to compare with son clave.' }),
        P('The first half of the son clave is the <b>tresillo</b> from the syncopation lesson. Rock and roll borrowed the whole clave too: played on the toms, it is the "Bo Diddley beat".'),
        BEAT('bo-diddley', { caption: 'The 3-2 son clave on a low tom, with maracas.' }),
        H('Reggaeton'),
        P('The <b>dembow</b> splits the tresillo between two drums. The kick plays every beat, and the snare fills in the two off-beat hits.'),
        BEAT('dembow', { caption: 'Boom-ch-boom-chick. The snare never lands on a beat.' }),
        H('Brazil'),
        BEAT('bossa-nova', { caption: 'A heartbeat kick, constant quiet hats and a five-stroke rim pattern.' }),
        BEAT('samba', { caption: 'The same kick, faster, with a low drum answering on 2 and 4.' }),
        H('Jamaica'),
        P('Reggae turns rock upside down. Beat 1, the strongest beat in the bar, is left <b>empty</b>, and the kick and rim land together on beat 3.'),
        BEAT('one-drop', { caption: 'The "one drop". Feel it at half speed: it sways.' }),
        BEAT('steppers', { caption: 'Fill the kick in on every beat and it becomes "steppers".' }),
        H('Colombia'),
        BEAT('cumbia', { caption: 'Kick on the beat, a drum on every off-beat and a scraper going long-short-short.' }),
      ],
    },
    {
      id: 'triplets', part: 'classics', title: 'Afro, triplet and three-time feels',
      summary: 'Grids that are not 16 steps: twelve-step bars, bell patterns and the waltz.',
      blocks: [
        P('Everything so far has used four beats of four steps. That covers most popular music, but two other shapes are worth knowing: beats split into <b>three</b>, and bars of <b>three beats</b>.'),
        H('Three steps per beat'),
        P('Four beats, three steps each: twelve steps per bar. Musicians call this 12/8, or a triplet feel. You met it briefly in the swing lesson.'),
        BEAT('shuffle', { caption: 'Hats on the first and third step of each beat: long-short, long-short.' }),
        BEAT('ballad-12-8', { caption: 'Hats on all three steps. Count 1-trip-let, 2-trip-let.' }),
        P('The twelve-step bar is also the home of the <b>standard bell pattern</b>, a seven-stroke rhythm that guides a large family of West African and Afro-Cuban music. Like the clave, it is a timeline that everything else refers to.'),
        BEAT('bell-12-8', { caption: 'The shaker marks the four beats. Only three of the seven bell strokes land on them.' }),
        H('Afrobeats'),
        P('Modern West African pop usually sits on a normal 16-step grid, with the tresillo doing a lot of the work.'),
        BEAT('afrobeats', { caption: 'A tresillo kick instead of four-on-the-floor, with a busy shaker.' }),
        H('Three beats per bar'),
        P('A bar does not have to contain four beats. A <b>waltz</b> has three: one strong, two light.'),
        BEAT('waltz', { caption: 'Oom-pah-pah. Count 1-2-3, 1-2-3.' }),
        NOTE('Many drum machines let you shorten a pattern to 12 steps. That one setting gives you both shapes: treat the 12 steps as four beats of three for a shuffle, or as three beats of four for a waltz.'),
      ],
    },

    /* =================== PART 3: MAKE YOUR OWN =================== */
    {
      id: 'recipe', part: 'build', title: 'A recipe for building a beat',
      summary: 'A repeatable order of decisions to get from an empty grid to a groove.',
      blocks: [
        P('Faced with an empty grid, it helps to make decisions in a fixed order. This is one that works for almost any style. Try it in the grid below as you read.'),
        BEAT({ name: 'Your beat', bpm: 100, kit: 'electro', tracks: { rim: '', clap: '', ohh: '', chh: '', snare: '', kick: '' } }, {
          opts: { kitSelect: true, stepNumbers: true, sandboxLink: true },
          caption: 'An empty grid. Leave it playing while you work: you learn fastest by hearing every change straight away.',
        }),
        H('1. Pick a tempo and a feel'),
        P('Tempo narrows the style more than anything else. Roughly: 80 to 95 for hip-hop, 100 to 115 for funk and pop, 120 to 130 for house, 140 for trap at half-time, 170 for drum and bass. Then decide: straight or swung?'),
        H('2. Place the snare'),
        P('The snare (or clap) sets the frame. You have three standard options, and picking one is most of the genre decision.'),
        TABLE(['Snare on', 'Feel', 'Used in'], [
          ['Beats 2 and 4', 'Normal', 'Rock, pop, funk, house, boom bap, drum and bass'],
          ['Beat 3 only', 'Half-time, heavy', 'Trap, dubstep, breakdowns'],
          ['Off the beats (steps 4, 7, 12, 15)', 'Rolling, Latin', 'Reggaeton, dancehall, afrobeats'],
        ]),
        H('3. Write the kick'),
        P('Start with beat 1. For dance music, fill in every beat and you are done. Otherwise add two or three more kicks, mostly on "&"s and "a"s, and avoid the steps where the snare is. Then try <i>removing</i> one. Beats usually improve when you take a kick away.'),
        H('4. Add the hats'),
        P('Eighths for a relaxed feel, sixteenths for a busy one, off-beats only for a dance feel. Add one open hat, on an off-beat or at the end of the bar.'),
        H('5. Shape it'),
        P('Accent the hats on the beat, or on the off-beat for a different lilt. Turn extra snare hits into ghosts. Try a little swing. This step makes the biggest difference for the least effort.'),
        H('6. One piece of ear candy'),
        P('Add a single extra sound with a syncopated pattern: a rim, a clap, a cowbell, a shaker. The tresillo (steps 1, 4, 7) is always a safe start. One is enough. Three is a mess.'),
        NOTE('<b>If it sounds wrong:</b> you probably have too many notes. Mute tracks one at a time by clicking their names, find the one that hurts, and thin it out. Then check that kick and snare are not fighting on the same steps.'),
        P('When you have something you like, use <b>Open in sandbox</b> under the grid to carry on with more instruments, more bars and saving.'),
      ],
    },
    {
      id: 'fills', part: 'build', title: 'Variation, fills and phrases',
      summary: 'How a one-bar loop turns into something that feels like music.',
      blocks: [
        P('A one-bar loop gets tiring fast. Real drum parts are mostly repetition with small, regular changes that tell the listener where they are in the song.'),
        H('Think in two bars'),
        P('The easiest improvement: make the pattern two bars long, keep bar 1 as it is, and change <b>one small thing</b> in bar 2. An extra kick, a missing hat, an open hat at the end.'),
        BEAT({
          name: 'Two-bar house', bpm: 124, kit: 'electro', bars: 2,
          tracks: {
            clap: '.... x... .... x... | .... x... .... x.xx',
            ohh: '..x. ..x. ..x. ..x.',
            chh: 'oo.o oo.o oo.o oo.o',
            kick: 'x... x... x... x... | x... x... x... x.x.',
          },
        }, { caption: 'Bar 2 is bar 1 plus three extra hits at the very end. That is enough to make the loop feel twice as long.' }),
        H('Fills'),
        P('A <b>fill</b> is a short burst, usually in the last beat or two before a new section, that breaks the pattern to announce a change. The classic rock fill runs down the drums: snare, snare, high tom, low tom. While the fill plays, the hats usually stop.'),
        BEAT({
          name: 'Rock beat with a fill', bpm: 112, kit: 'live', bars: 2,
          tracks: {
            tomh: '.... .... .... .... | .... .... .... ..x.',
            toml: '.... .... .... .... | .... .... .... ...x',
            chh: 'x.x. x.x. x.x. x.x. | x.x. x.x. x.x. ....',
            snare: '.... x... .... x... | .... x... .... xx..',
            kick: 'x... .... x.x. ....',
          },
        }, { caption: 'The fill is the last four steps of bar 2: snare, snare, high tom, low tom, landing back on beat 1.' }),
        H('Phrases'),
        P('Songs move in blocks of 4, 8 and 16 bars. A common shape is <b>A A A B</b>: three bars or three repeats the same, the fourth one different. Fills go at the end of the fourth or eighth bar, never at random.'),
        UL([
          '<b>Small change every 2 bars</b>: an extra note or a missing one.',
          '<b>Fill every 4 or 8 bars</b>: a short break in the pattern.',
          '<b>Big change every 16 bars</b>: add or remove a whole instrument.',
        ]),
        H('Taking things away'),
        P('The strongest variation is often silence. Drop the kick for the last beat of a phrase, or mute everything except the hats for a bar, and the return of the full beat hits much harder. On a drum machine this is what the mute buttons are for: build one rich pattern, then perform it by muting and unmuting tracks.'),
        NOTE('<b>Try this:</b> open any beat from the library in the sandbox, set it to 2 bars (bar 1 is copied automatically) and change only the last four steps of bar 2.'),
      ],
    },
    {
      id: 'device', part: 'build', title: 'From this grid to your hardware',
      summary: 'What carries over to a real step sequencer. Device-specific notes come later.',
      blocks: [
        NOTE('<b>Work in progress.</b> This page is general on purpose. Once the M-Vave FM1 arrives, it will be filled in with the exact buttons and menus for that device and its Sloop firmware.'),
        P('Everything on this site was written to transfer to hardware. Whatever step sequencer you use, the ideas map across like this.'),
        TABLE(['On this site', 'On a hardware step sequencer'], [
          ['A row in the grid', 'A track, part or voice. You select one at a time, then enter its steps.'],
          ['A square', 'A step button. Usually 16 of them, lit when the step is on.'],
          ['The four colours', 'Beats on steps 1, 5, 9 and 13. Many machines mark these.'],
          ['Accent and ghost', 'Accent per step, or a velocity value per step.'],
          ['Swing slider', 'Swing or shuffle amount, per pattern or global.'],
          ['Tempo slider', 'BPM or tempo, often with a tap-tempo button.'],
          ['Clicking a track name', 'Mute buttons, for performing with the pattern.'],
          ['2-bar and 4-bar patterns', 'Pattern length or pages, or several patterns chained together.'],
          ['12-step and 32-step grids', 'Pattern length set to 12, and ratchets or a faster step resolution.'],
        ]),
        H('A good first session'),
        UL([
          'Program the <b>basic rock beat</b> from memory: kick 1 and 9, snare 5 and 13, hats on every odd step.',
          'Turn it into <b>house</b>: kick on 1, 5, 9, 13 and an open hat on 3, 7, 11, 15.',
          'Turn that into <b>dembow</b>: keep the kick, move the snare to 4, 7, 12 and 15.',
          'Find the swing control and push a boom-bap beat from 50% to 60%.',
          'Find out how the machine does accents, and shape a row of sixteenth-note hats.',
        ]),
        P('Every beat in the library has a "How it is built" list written in step numbers, so you can program any of them straight onto 16 buttons.'),
      ],
    },
  ];

  DL.LESSON_MAP = {};
  DL.LESSONS.forEach((l, i) => {
    l.index = i;
    DL.LESSON_MAP[l.id] = l;
  });
})();
