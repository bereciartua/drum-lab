(function (DL) {
  const { h } = DL;
  const spanish = [
    [
      'Pulso, compases y tempo',
      'Cuenta uno, dos, tres, cuatro. Cada número es un pulso. Los cuatro forman un compás. A 60 BPM pasa un pulso por segundo. Mueve el tempo mientras escuchas.',
    ],
    [
      'La cuadrícula',
      'Divide cada pulso en cuatro pasos. El bombo marca 1, 5, 9 y 13. Coloca el charles justo entre los golpes del bombo, en 3, 7, 11 y 15.',
    ],
    [
      'Bombo, caja y charles',
      'El bombo es el golpe grave y la caja le responde en el segundo y el cuarto pulso. El charles mantiene el movimiento. Silencia una fila y escucha qué cambia.',
    ],
    [
      'Mover el bombo',
      'Conserva la caja y el charles. Añade un bombo en el paso 11. Muévelo al 7 y compara cómo cambia la llegada al tercer pulso.',
    ],
    [
      'El charles',
      'Las corcheas dejan espacio. Las semicorcheas dan energía. Cambia el último charles cerrado por uno abierto para alargar el sonido.',
    ],
    [
      'Acentos y notas fantasma',
      'Acentúa los golpes fuertes de la caja en 2 y 4. Baja los golpes intermedios hasta que se sientan más de lo que se oyen.',
    ],
    [
      'Swing',
      'El swing retrasa la segunda semicorchea de cada pareja. Prueba a pasar del 50 % al 67 %. Una cuadrícula de tresillos divide cada pulso en tres partes iguales.',
    ],
    [
      'Síncopa',
      'Anticipa una nota fuerte un paso. Para practicar el tresillo cubano, cuenta grupos de 3 + 3 + 2 pasos y repite en la otra mitad del compás.',
    ],
    [
      'Rock y pop',
      'Comienza con la caja en 2 y 4. Después deja un solo golpe en 3. El tempo se mantiene, pero el ritmo parece ir a la mitad de velocidad.',
    ],
    [
      'Funk y breaks',
      'Las notas fantasma de la caja y las variaciones de intensidad del charles dan movimiento al funk. Compara los compases tercero y cuarto del break Amen.',
    ],
    [
      'Disco, house y techno',
      'Pon el bombo en cada pulso, la palmada en 2 y 4 y el charles abierto a contratiempo. Añade una percusión sincopada.',
    ],
    [
      'Electro y ritmos rotos',
      'Pon el bombo en los pasos 1 y 11 y la caja en 5 y 13. Prueba el mismo patrón a 90 y a 172 BPM.',
    ],
    [
      'Hip-hop',
      'Escucha el bombo retrasado por el swing en el boom bap. Para el trap usa una caja en el tercer pulso y redobles cortos de charles.',
    ],
    [
      'Ritmos latinos y caribeños',
      'La clave de son 3-2 agrupa tres golpes y después dos. Retrasa el tercer golpe un paso para escuchar la clave de rumba.',
    ],
    [
      'Tresillos y compases de tres',
      'Doce pasos pueden ser cuatro pulsos de tres o tres pulsos de cuatro. Compara el shuffle y el vals contando en voz alta.',
    ],
    [
      'Crea tu ritmo',
      'Elige un tempo. Coloca la caja, añade el bombo y luego el charles. Prueba un acento y elimina una nota antes de añadir otra voz.',
    ],
    [
      'Variaciones y rellenos',
      'Duplica el compás y cambia solo el final del segundo. Sustituye el charles por dos cajas y dos toms. Escucha cómo vuelves al primer golpe.',
    ],
    [
      'Del navegador a la máquina',
      'Cada fila corresponde a un sonido. Copia primero el bombo y después la caja y el charles. En el FM1 activa el modo especial para ver las teclas de Sloop.',
    ],
  ];
  const goals = [
    'Coloca el bombo una vez en cada pulso.',
    'Añade el charles cerrado entre los golpes de bombo, en los pasos 3, 7, 11 y 15.',
    'Pon el bombo en los pulsos 1 y 3, la caja en 2 y 4 y el charles cerrado en todos los pasos impares.',
    'Coloca el bombo en los pasos 1, 7 y 11.',
    'Cambia el charles cerrado del paso 15 por un charles abierto.',
    'Acentúa la caja en los pulsos 2 y 4. Convierte los otros tres golpes en notas fantasma.',
    'Pon el charles en la primera y la última subdivisión de cada pulso.',
    'Toca el aro en los pasos 1, 4 y 7. Repite el grupo a partir del paso 9.',
    'Prueba el medio tiempo con un solo golpe de caja en el tercer pulso.',
    'Acentúa la caja en los pasos 5 y 13 y añade notas fantasma en 8, 10 y 16.',
    'Añade un charles abierto entre cada par de bombos.',
    'Pon el bombo en el primer pulso y justo después del tercero, en el paso 11.',
    'Coloca una palmada en el tercer pulso de la cuadrícula de 32 pasos.',
    'Toca la clave de rumba en 1, 4, 8, 11 y 13.',
    'Programa la campana en 1, 3, 5, 6, 8, 10 y 12.',
    'Coloca la caja en los pasos 4, 7, 12 y 15.',
    'Mantén la caja en los pulsos 2 y 4 de ambos compases. Añade dos golpes de caja en 15 y 16 del segundo compás.',
    'Pon el bombo en 1 y 9. Activa FM1 para copiar los pasos en el instrumento.',
  ];
  let language = DL.store.get('language', 'en') === 'es' ? 'es' : 'en';
  function selector() {
    return DL.ui.label(
      'Language / Idioma',
      DL.ui.select(
        'Language / Idioma',
        [
          ['en', 'English'],
          ['es', 'Español'],
        ],
        language,
        (v) => {
          language = v;
          DL.store.set('language', v);
          DL.route();
        },
      ),
    );
  }
  function title(l) {
    return language === 'es' ? spanish[l.index][0] : l.title;
  }
  function part(l) {
    return language === 'es'
      ? {
          foundations: 'Fundamentos',
          classics: 'Ritmos clásicos',
          build: 'Crea tu ritmo',
          sound: 'Diseño de sonido',
        }[l.id]
      : l.name;
  }
  const tasks = {
    pulse: ['house', 'kick', 'Place the kick once on each beat.'],
    swing: ['shuffle', 'chh', 'Place a hat on the first and last triplet of every beat.'],
    rock: ['half-time', 'snare', 'Change the backbeat to half-time. Put a single snare on beat 3.'],
    'funk-breaks': ['funk-16', 'snare', 'Accent the backbeats and add ghost strokes on steps 8, 10 and 16.'],
    'four-floor': ['house', 'ohh', 'Add open hats exactly halfway between kicks.'],
    broken: ['dnb', 'kick', 'Add two kicks, on beat 1 and the “and” of 3.'],
    hiphop: ['trap', 'clap', 'Place the half-time clap on beat 3 of this 32-step grid.'],
    latin: ['rumba-clave', 'clave', 'Enter rumba clave on steps 1, 4, 8, 11 and 13.'],
    triplets: ['bell-12-8', 'cowbell', 'Follow the bell timeline on steps 1, 3, 5, 6, 8, 10 and 12.'],
    recipe: ['dembow', 'snare', 'Choose the rolling feel. Add the missing snares on 4, 7, 12 and 15.'],
    fills: ['rock-push', 'snare', 'Keep the backbeat in bar 1. In bar 2 add two extra snares on steps 15 and 16.'],
    device: ['basic-rock', 'kick', 'Rebuild the kick with keys 1 and 9. Try guided entry with FM1 mode on.'],
  };
  function exercise(lesson, render) {
    const t = tasks[lesson.id];
    if (!t) return null;
    const [id, voice, goal] = t,
      base = DL.PATTERN_MAP[id];
    const target = lesson.id === 'fills' ? base.tracks.snare + ' | .... x... .... x.xx' : base.tracks[voice];
    const def = {
      ...base,
      bars: lesson.id === 'fills' ? 2 : 1,
      name: 'Try it · ' + base.name,
      tracks: { ...base.tracks, [voice]: '' },
    };
    return h(
      'section',
      null,
      render({
        t: 'beat',
        def,
        opts: { stepNumbers: true },
        challenge: {
          target: { [voice]: target },
          goal,
          success: 'Listen to the whole thing and try a variation.',
        },
      }),
    );
  }
  DL.course = {
    selector,
    exercise,
    goals,
    spanish,
    title,
    part,
    get es() {
      return language === 'es';
    },
  };
})(window.DL);
