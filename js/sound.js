/* The last five lessons share the same mixer parameters as the studio. */
(function (DL) {
  const labs = [
    [
      'kick-sweep',
      'Why the kick drops',
      'Por qué baja el bombo',
      'A kick starts with a short burst of high pitch. The falling pitch gives the attack its punch. The low, steady tone that follows gives the kick its weight.',
      'Un bombo empieza con una nota breve y aguda. La caída de tono le da pegada al ataque y el sonido grave que sigue le da peso.',
      { kick: 'x... x... x... x...' },
      'kick',
      'sweep',
      5,
      180,
      60,
      'Sweep (ms)',
      'Barrido (ms)',
      'Listen at 10 ms, then 150 ms. At the longer setting you can follow the fall. Find a setting where the pitch settles before you hear a slide.',
      'Compara 10 y 150 ms. El ajuste largo deja oír la caída. Busca un valor que conserve el ataque y haga menos perceptible el deslizamiento.',
      'x... .... x.x. ....',
      'Leave a kick on 1, 3 and the “and” of 3.',
      'Deja el bombo en 1, en 3 y en el «y» de 3.',
    ],
    [
      'snare-noise',
      'Build a snare from noise',
      'Una caja hecha de ruido',
      'A snare has a short pitched body from the head and a longer rattle from the wires. Here a triangle wave plays the body and high-pass filtered noise plays the rattle.',
      'La caja tiene un cuerpo afinado que viene del parche y un sonido más largo de los bordones. Usamos una onda triangular para el cuerpo y ruido filtrado para los bordones.',
      { snare: '.... x... .... x...' },
      'snare',
      'noise',
      0,
      100,
      55,
      'Noise (%)',
      'Ruido (%)',
      'Move from pure tone to pure noise. Add the kick on 1 and 3. Find the blend where the snare still speaks clearly against the kick.',
      'Pasa del tono puro al ruido solo. Añade el bombo en 1 y 3. Busca una mezcla que permita distinguir bien la caja.',
      '.... X..o .... X..o',
      'Accent both snares and add ghosts on steps 8 and 16.',
      'Acentúa las dos cajas y añade notas fantasma en 8 y 16.',
    ],
    [
      'hat-choke',
      'Open and closed cymbals',
      'Platos abiertos y cerrados',
      'An open hat vibrates until the next closing motion. A closed hat has much less time to ring. The synthesizer cuts a ringing open hat when a new hat starts.',
      'El charles abierto vibra hasta el cierre. El charles cerrado apenas resuena. El sintetizador corta el sonido abierto cuando llega el siguiente golpe de charles.',
      { ohh: '..x. ..x. ..x. ..x.', chh: 'x... x... x... x...' },
      'ohh',
      'decay',
      0.2,
      2,
      1,
      'Open tail ×',
      'Cola abierta ×',
      'Lengthen the tail, mute the closed row and bring it back. Try closing immediately after the open hit. Listen for the difference between shortening a tail and interrupting it.',
      'Alarga la cola, silencia la fila del charles cerrado y recupérala. Cierra justo después de abrir. Compara el efecto de acortar la cola y el de interrumpirla.',
      '.... .... .... ..x.',
      'Keep only the last open hat, on step 15.',
      'Deja solo el último charles abierto en el paso 15.',
    ],
    [
      'decay',
      'Length and space',
      'Duración y espacio',
      'Decay is the time a sound takes to die away. Long tails join attacks together. Short ones leave silence between hits, even with identical spacing.',
      'La caída es el tiempo que tarda el sonido en apagarse. Las colas largas unen ataques. Las cortas dejan silencios aunque las posiciones sigan iguales.',
      { chh: 'x.x. x.x. x.x. x.x.', snare: '.... x... .... x...', kick: 'x... .... x... ....' },
      'snare',
      'decay',
      0.2,
      2,
      1,
      'Snare tail ×',
      'Cola de caja ×',
      'Play at 80 BPM and then 160 BPM. Keep the same decay at first. How short must the snare be to leave the same gap at the faster tempo?',
      'Prueba 80 y 160 BPM. Conserva primero la misma caída. ¿Cuánto debes acortarla para dejar un hueco parecido al aumentar la velocidad?',
      '.... x... .... xxxx',
      'Make a four-hit snare fill on the final beat. Keep beat 2.',
      'Añade cuatro cajas en el último tiempo. Conserva el golpe del tiempo 2.',
    ],
    [
      'low-end',
      'Make room for the bass',
      'Espacio para el bajo',
      'Two sounds in the same low register can hide each other. A long kick can mask the pitch of the bass. Use a short kick or move it to a different register.',
      'Dos sonidos graves en un registro parecido pueden taparse. Un bombo largo puede ocultar la nota del bajo. Prueba un bombo más breve o cambia su registro.',
      { kick: 'x... x... x... x...', chh: '..x. ..x. ..x. ..x.' },
      'kick',
      'decay',
      0.2,
      2,
      1,
      'Kick tail ×',
      'Cola de bombo ×',
      'The bass plays four notes. Mute the kick, sing the bass, then bring the kick back. Shorten its tail until you can hear both parts. Try a different kit before changing the rhythm.',
      'El bajo toca cuatro notas. Silencia el bombo, canta el bajo y recupera el bombo. Acorta la cola hasta oír ambas partes. Prueba otro kit antes de cambiar el ritmo.',
      'x... .... ..x. ....',
      'Leave the downbeat and add a kick on step 11. Remove the other kicks.',
      'Deja el bombo inicial y añade otro en 11. Quita los demás.',
    ],
  ];
  DL.PARTS.push({ id: 'sound', name: 'Sound design' });
  for (const [
    id,
    title,
    esTitle,
    intro,
    esIntro,
    tracks,
    voice,
    param,
    min,
    max,
    value,
    label,
    esLabel,
    tip,
    esTip,
    target,
    goal,
    esGoal,
  ] of labs) {
    const index = DL.LESSONS.length;
    const def = {
      name: title,
      bpm: 100,
      kit: id === 'low-end' ? 'boom808' : 'electro',
      bass: id === 'low-end',
      tracks: { kick: '', ...tracks },
      mix: { [voice]: { [param]: value } },
    };
    const lesson = {
      id,
      title,
      index,
      part: 'sound',
      summary: intro,
      blocks: [
        {
          t: 'beat',
          def,
          opts: { kitSelect: true, stepNumbers: true },
          caption: tip,
          sound: { voice, param, min, max, value, label, esLabel },
        },
        {
          t: 'beat',
          def: { ...def, name: 'Try it · ' + title },
          challenge: { goal, target: { [voice]: target }, success: 'Compare the spaces between hits.' },
          opts: { stepNumbers: true },
        },
      ],
    };
    DL.LESSONS.push(lesson);
    DL.LESSON_MAP[id] = lesson;
    DL.es.rows[id] = [esTip, 'Prueba este ritmo y escucha el espacio entre los golpes.'];
    DL.course.spanish.push([esTitle, esIntro]);
    DL.course.goals.push(esGoal);
    DL.DEVICES.sloop.lessonNotes[id] = [
      {
        t: 'p',
        html: 'Select track 4 and compare two kits with the same steps. The browser sound control is a listening exercise. MIDI transfers the rhythm and velocities only.',
      },
    ];
  }
  DL.soundLab = function (pl, config, es) {
    const { voice, param, min, max, value, label, esLabel } = config;
    const control = DL.ui.slider(
      es ? esLabel : label,
      min,
      max,
      value,
      (v) => {
        (pl.pattern.mix[voice] ||= {})[param] = v;
        pl.changed();
        if (!DL.transport.isPlaying(pl)) DL.audio.audition(voice, 2, pl.pattern.kit, pl.pattern.mix[voice]);
      },
      param === 'decay' ? 0.05 : 1,
    );
    pl.el.addEventListener('resetbeat', () => {
      control.querySelector('input').value = value;
      control.querySelector('output').textContent = value;
    });
    pl.el.insertBefore(control, pl.extras.el);
  };
})(globalThis.DL);
