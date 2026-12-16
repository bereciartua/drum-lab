/* Spanish course copy follows the block order in lessons.js.
   Grids and challenge targets stay shared between languages. */
(function (DL) {
  const rows = {
    pulse: [
      'Sigue con el pie una canción que conozcas. Ese latido regular es el <b>pulso</b>. Cada golpe del pie marca un tiempo, aunque en ese instante la batería guarde silencio.',
      'En gran parte del pop, el rock, el hip-hop y la música de baile contamos en grupos de cuatro. Di <b>1, 2, 3, 4</b> y vuelve al 1. Cada grupo es un <b>compás</b>. Un patrón de uno o dos compases puede repetirse durante toda una canción.',
      'Cuenta en voz alta. El primer golpe suena más fuerte para que reconozcas el comienzo del compás.',
      'Los colores señalan los tiempos. El rojo marca el primero, el naranja el segundo, el amarillo el tercero y el blanco el cuarto.',
      'Tempo',
      'El tempo indica cuántos pulsos caben en un minuto (BPM). A 60 BPM oyes un pulso por segundo. A 120 oyes dos. Mueve el control mientras suena el ejemplo. Cambia la velocidad y se conserva el dibujo.',
      [
        ['Estilo', 'Tempo habitual'],
        ['Hip-hop y lo-fi', '75 a 100 BPM'],
        ['Reguetón', '90 a 100 BPM'],
        ['Pop y rock', '100 a 130 BPM'],
        ['House', '118 a 128 BPM'],
        ['Techno', '125 a 140 BPM'],
        ['Trap y dubstep', '130 a 150 BPM, a menudo a medio tiempo'],
        ['Drum and bass', '165 a 175 BPM'],
      ],
      'Tu primer ritmo',
      'Ahora cambia el clic por un bombo en cada tiempo. Este patrón se conoce como <i>four-on-the-floor</i>. Es la base de la música disco, el house y el techno.',
      'Cuatro bombos por compás. Quita uno, escucha el hueco y vuelve a colocarlo.',
    ],
    grid: [
      'Entre los pulsos hay espacio para muchos más sonidos. Divide cada tiempo en cuatro <b>pasos</b> iguales. Cuatro tiempos por cuatro pasos dan dieciséis casillas por compás.',
      'En inglés se cuenta <b>1 e &amp; a, 2 e &amp; a, 3 e &amp; a, 4 e &amp; a</b>. Puedes decir «un-e-y-a, dos-e-y-a» al mismo ritmo.',
      [
        'Los números caen en los pasos 1, 5, 9 y 13.',
        'El signo &amp; representa el «y», justo a mitad de camino entre pulsos. Son los pasos 3, 7, 11 y 15.',
        'Las sílabas e y a ocupan los pasos pares, entre las corcheas.',
      ],
      'Escucha el mismo charles cerrado con tres densidades diferentes.',
      'Negras. Un golpe por tiempo, solo en los números.',
      'Corcheas. Dos golpes por tiempo. Cuenta «uno y dos y tres y cuatro y».',
      'Semicorcheas. Cuatro golpes por tiempo, uno por casilla.',
      'En este compás de 4/4, una negra dura un tiempo, una corchea medio tiempo y una semicorchea un cuarto de tiempo. En la cuadrícula de dieciséis pasos, las corcheas dejan una casilla libre entre golpes.',
      'En una máquina de dieciséis botones cada botón corresponde a un paso. Busca las marcas de los botones 1, 5, 9 y 13 para orientarte.',
      'Escucha cómo encajan los contratiempos con el bombo.',
    ],
    'three-voices': [
      'Con tres timbres puedes construir una gran variedad de ritmos. Aprende a reconocer la función de cada uno.',
      [
        'El <b>bombo</b> es el golpe grave que suele marcar el comienzo del compás.',
        'La <b>caja</b> o la palmada responden con un golpe seco en 2 y 4. Esa respuesta se llama <i>backbeat</i>.',
        'El <b>charles</b> es el sonido metálico corto que mantiene el movimiento entre los otros golpes.',
      ],
      'Canta «bum, pa, bum, pa» y escucha cómo el charles une los dos sonidos.',
      'Pulsa el nombre de una fila para silenciarla. Escucha el diálogo de bombo y caja y después recupera el charles.',
      'En este ejemplo, el bombo y la caja se alternan. El charles toca dos veces por pulso. Prueba a cambiar una sola pieza mientras las otras dos siguen igual.',
      'Intenta reconstruir el patrón de oído.',
    ],
    kick: [
      'Deja la caja en 2 y 4 y el charles en corcheas. Mueve solamente el bombo. Cada posición cambia la sensación de impulso.',
      'El punto de partida. El bombo marca el primer tiempo y el tercero.',
      'Un golpe más en el «y» de 3 empuja el ritmo hacia la última caja.',
      'Adelanta el golpe añadido al «y» de 2. Ahora conduce al tercer tiempo.',
      'Después del primero, todos los bombos evitan el pulso. Sigue contando con la caja y el charles.',
      'Qué escuchar',
      [
        'El primer bombo sirve de referencia al principio del compás.',
        'Un golpe justo antes de la caja la anticipa. Un golpe después le responde.',
        'En el rock y el funk es habitual repartir el espacio entre bombo y caja. En el house suelen coincidir.',
        'Prueba a quitar golpes para dar más peso a los que quedan.',
      ],
      'Deja el tercer tiempo sin bombo. ¿Puedes seguir sintiendo el pulso?',
    ],
    hats: [
      'La densidad del charles cambia la energía aunque se mantengan el tempo, el bombo y la caja.',
      'Corcheas. Queda aire entre los golpes.',
      'Semicorcheas. Suenan más urgentes. En la próxima lección aprenderás a variar la intensidad.',
      'Abierto y cerrado',
      'El charles tiene dos platos que se juntan con un pedal. Cerrado produce un «ts» breve. Abierto deja una cola más larga. Al cerrar los platos se interrumpe esa cola. Aquí el charles cerrado también corta el abierto.',
      'Prueba a abrir el charles en cada contratiempo o una sola vez al final de la frase, como una respiración antes de volver al 1.',
      'Silencia el charles abierto de la base disco y escucha la diferencia.',
      'Sustituye el último golpe y escucha cómo termina al comenzar el siguiente compás.',
    ],
    dynamics: [
      'Un baterista reparte la fuerza de forma desigual. Unos golpes destacan y otros apenas se oyen. Ese contraste también forma parte del ritmo.',
      'Usa los tres niveles de la cuadrícula para dar forma a una fila. En un secuenciador MIDI la intensidad suele llamarse velocidad.',
      [
        '<b>Acento</b> es el golpe fuerte, marcado con &gt;.',
        '<b>Normal</b> es una casilla llena.',
        '<b>Fantasma</b> es un toque muy suave, representado por un punto.',
      ],
      'Escucha las dieciséis notas a la misma intensidad.',
      'Ahora hay acentos en los pulsos y notas fantasma en e y a. Las posiciones son idénticas.',
      'Notas fantasma en la caja',
      'En el funk, la caja añade toques suaves entre los golpes fuertes de 2 y 4. Se percibe más movimiento y los acentos siguen guiando el compás.',
      'Quita y recupera la caja para encontrar los golpes más suaves.',
      'Elige Acento o Fantasma debajo de la cuadrícula y toca una casilla. Si ya tiene ese nivel, el siguiente toque la borra.',
      'Conserva las cinco posiciones y cambia la intensidad.',
    ],
    swing: [
      'Con una subdivisión recta todos los pasos duran lo mismo. El <i>swing</i> retrasa la segunda semicorchea de cada pareja. El pulso y el «y» siguen fijos, mientras e y a se mueven. El resultado alterna un intervalo largo y uno corto.',
      'Mueve Swing del 50 % al 67 % y vuelve. Observa la distancia entre los puntos y escucha el bombo del paso 8.',
      [
        ['Swing', 'Sensación'],
        ['50 %', 'Recto, frecuente en rock, techno y electro.'],
        ['54–58 %', 'Balanceo ligero, habitual en house.'],
        ['58–64 %', 'Rebote marcado de hip-hop y lo-fi.'],
        ['67 %', 'Proporción aproximada de dos a uno.'],
      ],
      'El porcentaje indica cuánto dura la primera nota de cada pareja. Al 50 % las dos duran lo mismo. Cerca del 67 %, la primera ocupa dos tercios del tiempo disponible.',
      'Cuadrículas de tresillos',
      'Al aplicar swing a dos semicorcheas trabajas dentro de medio pulso. En un shuffle de corcheas la pareja abarca un pulso entero. Divide cada pulso en tres partes iguales y toca la primera y la última. Cuenta «un-tri-ple, dos-tri-ple».',
      'Hay doce pasos por compás. Deja libre la subdivisión central de cada grupo de tres.',
      'Algunas máquinas aplican swing a todo el patrón y otras a cada pista. Si el control parece no hacer nada, comprueba que haya notas en las posiciones que desplaza.',
    ],
    syncopation: [
      'El oído espera golpes importantes en los tiempos fuertes. En la <b>síncopa</b> un golpe aparece en una posición débil o deja libre un tiempo fuerte que esperábamos oír.',
      'El aro coincide con el bombo en cada tiempo. Memoriza esa referencia.',
      'El bombo sigue igual. El aro reparte sus golpes en grupos de 3 + 3 + 2. Solo uno de cada tres coincide con el bombo.',
      '3 + 3 + 2',
      'Medio compás contiene ocho pasos. Divide esos pasos en 4 + 4 y tendrás dos pulsos. Si los repartes en 3 + 3 + 2 aparece el tresillo cubano. Esta célula de raíces africanas se oye en el Caribe, el reguetón y muchos ritmos de pop. Aquí «tresillo» designa ese dibujo rítmico y se distingue de la subdivisión ternaria.',
      'Anticipación',
      'Desplaza un golpe fuerte un paso hacia la izquierda. La nota llega antes de lo esperado y su posición anterior queda vacía.',
      'El bombo cae en 3, justo donde lo esperas.',
      'El mismo golpe se anticipa al paso 8, la última semicorchea del segundo tiempo.',
      'Cuenta las distancias desde el comienzo de cada mitad del compás.',
    ],
    rock: [
      'La caja en 2 y 4 es una referencia útil para el rock y el pop. Compara cada variante con la primera base.',
      'Escucha primero el patrón de referencia.',
      'Se añade un bombo en el «y» de 3.',
      'El golpe añadido se desplaza al «y» de 2.',
      'Mover la caja',
      'Toca la caja la mitad de veces. El ritmo parece ir más lento aunque el tempo y la velocidad del charles sigan igual. Esta sensación de medio tiempo aparece también en el trap.',
      'Una sola caja en el tercer pulso.',
      'Prueba el efecto opuesto. Una caja en cada tiempo da el empuje característico de algunas grabaciones de soul.',
      'La caja marca los cuatro tiempos y el bombo dibuja la frase.',
      'El valor del silencio',
      'Dos golpes graves, una palmada y una pausa. Escucha hasta el final de la pausa.',
      'El bombo tiene mucha actividad a un tempo lento. Identifica las parejas de golpes.',
      'Abre un ejemplo y desplaza un bombo un paso a la derecha o a la izquierda. La caja te ayuda a reconocer el pulso durante el cambio.',
    ],
    'funk-breaks': [
      'En el funk el bombo se mueve entre los tiempos, el charles cambia de intensidad y la caja llena los huecos con notas fantasma. Encuentra primero sus acentos en 2 y 4.',
      'Escucha por separado la síncopa del bombo y los acentos del charles.',
      '¿Qué es un break?',
      'Un break es un pasaje en el que la banda deja sola a la batería. En los años setenta los DJ prolongaban esos compases alternando dos copias de un disco. Con los samplers se pudieron reutilizar esos fragmentos en nuevas producciones.',
      'Funky Drummer. Busca las dos aperturas de charles entre las semicorcheas y los toques suaves de caja.',
      'Impeach the President. Encuentra los dos bombos seguidos y la única apertura del charles.',
      'El break de Amen',
      'Este fragmento de cuatro compases procede de la cara B de un disco de 1969. Los dos primeros se repiten. En el tercero se retrasa la última caja y en el cuarto llega tarde el bombo. Al acelerar y recortar el fragmento aparece un sonido fundamental del jungle.',
      'Sube el tempo a 165 BPM. El charles abierto representa el golpe de plato del último compás.',
      'Son versiones de estudio simplificadas. En las grabaciones reales se aprecian pequeñas variaciones de intensidad y tiempo.',
    ],
    'four-floor': [
      'Fija un bombo en cada tiempo. Escucha cómo los otros instrumentos transforman esa misma base.',
      'En la música disco la caja cae en 2 y 4 y el charles se abre a contratiempo.',
      'En el house, una caja de ritmos toma el papel de la batería. La palmada sustituye a la caja y destaca la respuesta del charles abierto.',
      'Silencia las filas una a una hasta dejar solo bombo y charles abierto.',
      'El deep house suaviza el charles y añade swing y un aro sincopado.',
      'En el techno prueba un tempo más rápido y una parte que dure tres pasos frente a los cuatro del pulso. En el laboratorio puedes dar a esa pista una longitud independiente.',
      'El tom grave agrupa los pasos de tres en tres dentro del compás.',
      'Una receta de baile',
      [
        'Bombo en 1, 5, 9 y 13.',
        'Palmada o caja en los pasos 5 y 13, encima del bombo.',
        'Charles en los contratiempos 3, 7, 11 y 15.',
        'Añade una sola voz sincopada, como aro, tom, maraca o cencerro.',
        'Prueba 118–128 BPM para house o 125–140 para techno.',
      ],
    ],
    broken: [
      'Muchas bases electrónicas mantienen una respuesta regular de la caja mientras rompen la continuidad del bombo. Sigue primero la caja y después localiza los huecos del bombo.',
      'En el electro de este ejemplo el bombo evita el tercer tiempo y la subdivisión es recta.',
      'Dos bombos y dos cajas',
      'La velocidad del drum and bass puede ocultar lo sencilla que es su base. Reduce el tempo para transcribirla.',
      'Bombo en 1 y en el «y» de 3. Caja en 2 y 4. Prueba a bajar a 90 BPM.',
      'El UK garage conserva una base parecida a un tempo de house. Las notas suaves y el swing aportan el rebote del 2-step.',
      'Alterna entre un 50 % y un 62 % de swing.',
      'Medio tiempo',
      'El dubstep a 140 BPM puede sentirse a 70 si la caja solo marca el tercer tiempo. Los huecos dejan sitio al bajo.',
      'Encuentra el bombo inicial, la caja en 3 y el segundo bombo justo después.',
      'Compara drum and bass, garage y boom bap a la misma velocidad. Cambia por separado el tempo, el swing y el timbre antes de mover las notas.',
    ],
    hiphop: [
      'El hip-hop aprovecha los breaks de funk y conserva una caja regular y un bombo sincopado. Un tempo más lento, el peso del grave y el swing cambian la sensación.',
      'Boom bap',
      'Imita el bombo con «bum» y la caja con «pa». Empieza entre 85 y 95 BPM, con el charles en corcheas. El swing retrasa el bombo del paso 8.',
      'Baja al 50 % y vuelve al 60 % sin cambiar ninguna nota.',
      'El lo-fi baja el tempo, cambia la caja por un aro y acentúa el balanceo.',
      'Trap',
      'Una palmada en el tercer tiempo da sensación de medio tiempo. El bombo largo de tipo 808 sostiene el grave. El charles pasa de corcheas a ráfagas al doble o cuádruple de velocidad. Esas ráfagas son redobles.',
      'Hay 32 pasos por compás. Mira los finales de los tiempos 2 y 4.',
      'En una máquina de dieciséis pasos busca una función de repetición como ratchet, roll o retrigger. También puedes repartir el patrón entre dos compases al doble de velocidad si el tempo lo permite.',
      'Dos puntos de partida',
      [
        'Boom bap. Prueba 85–95 BPM, swing del 58 al 64 %, caja en 2 y 4 y varios bombos desplazados.',
        'Trap. Prueba 140 BPM, palmada en 3, pocos bombos y redobles de charles sobre corcheas rectas.',
      ],
    ],
    latin: [
      'En la música afrocubana la clave es una referencia de cinco golpes que organiza las demás partes. Puedes tocarla con dos palos de madera. Escucha cómo se relaciona con los tiempos.',
      'Clave de son 3-2. Tres golpes en la primera mitad y dos en la segunda. El charles marca el pulso.',
      'Clave 2-3. Empieza por la otra mitad del mismo ciclo.',
      'En esta clave de rumba un solo golpe se retrasa. Compara los pasos 7 y 8 con la clave de son.',
      'La primera mitad de la clave de son 3-2 contiene el tresillo cubano. El ritmo de Bo Diddley comparte el dibujo de cinco golpes.',
      'Ahora el tom grave toca esa figura mientras las maracas rellenan el espacio.',
      'Reguetón',
      'En este dembow el bombo mantiene los tiempos y la caja marca los dos golpes desplazados del tresillo en cada mitad del compás.',
      'La caja evita todos los pulsos. Intenta cantarla mientras marcas el bombo con el pie.',
      'Brasil',
      'La bossa nova combina un bombo como un latido, un charles continuo y cinco golpes de aro.',
      'En esta samba simplificada el mismo bombo va más rápido y un tambor grave responde en 2 y 4.',
      'Jamaica',
      'En el one drop el bombo evita el primer tiempo y coincide con el aro en 3. El charles sigue manteniendo el pulso.',
      'Siente el compás a media velocidad y escucha el balanceo.',
      'En steppers el bombo ocupa los cuatro tiempos. El aro queda en 3.',
      'Colombia',
      'En esta cumbia un tambor responde al bombo a contratiempo. La maraca imita el patrón largo-corto-corto del güiro.',
    ],
    triplets: [
      'Un compás puede cambiar de forma al variar las subdivisiones de cada tiempo o el número de tiempos. Escucha dos maneras de agrupar doce pasos.',
      'Tres pasos por tiempo',
      'Cuatro grupos de tres forman doce pasos. Puedes contarlos como cuatro pulsos ternarios de un 12/8 o como tresillos sobre cuatro pulsos.',
      'El charles de shuffle toca la primera y la última subdivisión de cada pulso.',
      'En esta balada se oyen las tres. Di «un-tri-ple, dos-tri-ple» y sigue hasta cuatro.',
      'Una figura de campana de siete golpes organiza muchas músicas de África occidental y del Caribe. Usa la maraca como referencia para seguir la campana.',
      'Solo dos golpes de campana coinciden con la maraca, en los pasos 1 y 10.',
      'Afrobeats',
      'En el pop contemporáneo de África occidental también se oyen dibujos de dieciséis pasos basados en el tresillo cubano.',
      'El bombo marca 3 + 3 + 2 y la maraca llena las subdivisiones.',
      'Tres tiempos por compás',
      'En el vals hay un tiempo fuerte y dos ligeros. Apoya el primero y cuenta dos más antes de volver al comienzo.',
      'Cuenta «un, dos, tres» con el bombo y las dos respuestas del charles.',
      'En una máquina con doce pasos cuenta cuatro grupos de tres para el shuffle y tres grupos de cuatro para el vals. Ajusta también la división.',
    ],
    recipe: [
      'Una cuadrícula vacía intimida menos si tomas una decisión cada vez. Deja sonar el ejemplo mientras añades partes.',
      'Empieza con un solo sonido. Escucha una vuelta completa cada vez que cambies algo.',
      '1. Elige el tempo y el carácter',
      'Prueba 80–95 BPM para hip-hop, 100–115 para funk y pop, 120–130 para house, 140 para trap a medio tiempo o 170 para drum and bass. Decide si prefieres subdivisiones rectas o swing.',
      '2. Coloca la caja',
      'La caja o la palmada dan forma a la frase. Prueba estas posiciones antes de decidir el resto.',
      [
        ['Caja', 'Sensación', 'Ejemplos'],
        ['Tiempos 2 y 4', 'Regular', 'Rock, funk, house y boom bap'],
        ['Solo en 3', 'Medio tiempo', 'Trap y dubstep'],
        ['Pasos 4, 7, 12, 15', 'Sincopada', 'Reguetón y dancehall'],
      ],
      '3. Escribe el bombo',
      'Empieza en 1. Para una base de baile añade el resto de los pulsos. Si prefieres un ritmo entrecortado, prueba dos bombos en los «y» y las últimas semicorcheas. Quita uno y compara.',
      '4. Añade el charles',
      'Elige corcheas para dejar espacio, semicorcheas para dar energía o contratiempos para un ritmo de baile. Abre el charles una vez cerca del final.',
      '5. Dale forma',
      'Acentúa los tiempos o los contratiempos. Convierte los golpes secundarios de la caja en notas fantasma. Prueba un poco de swing.',
      '6. Un detalle',
      'Añade un aro, una palmada, un cencerro o una maraca. Prueba los pasos 1, 4 y 7 como punto de partida.',
      'Si cuesta distinguir las partes, siléncialas una a una. Reduce los golpes de la fila que tapa a las demás y comprueba la relación entre bombo y caja.',
      'Abre tu ritmo en el laboratorio para ampliar el número de compases, añadir voces o guardarlo.',
    ],
    fills: [
      'Una frase musical combina repeticiones y pequeñas variaciones. Los cambios regulares ayudan a reconocer dónde estamos en la canción.',
      'Dos compases',
      'Copia el primer compás y cambia un detalle en el segundo. Añade un bombo, quita un charles o abre el último.',
      'El segundo compás añade tres golpes al final. Escucha cómo alargan la frase.',
      'Redobles de transición',
      'Un relleno interrumpe el patrón al final de una frase y anuncia una sección nueva. Prueba a recorrer la batería con dos cajas, un tom agudo y otro grave. Deja descansar el charles durante el relleno.',
      'Escucha los cuatro últimos pasos del segundo compás y la vuelta al bombo inicial.',
      'Frases',
      'Agrupa los compases en bloques de 4, 8 o 16. Para una frase A A A B toca tres veces la misma base y termina con una variación. En el laboratorio puedes escribir AAAB en la secuencia.',
      [
        'Cada dos compases prueba un cambio pequeño.',
        'Cada cuatro u ocho, prueba un relleno.',
        'Al cambiar de sección, añade o quita una voz completa.',
      ],
      'Quitar sonidos',
      'Prueba a quitar el bombo del último tiempo o deja solo el charles durante un compás. Escucha el efecto cuando vuelva la batería completa. Con los botones de silencio puedes interpretar la estructura en directo.',
      'Abre un ritmo de la biblioteca en el laboratorio, duplícalo y cambia únicamente los cuatro últimos pasos del segundo compás.',
    ],
    device: [
      'Copia una voz cada vez en tu secuenciador. Antes de empezar comprueba cuántos pasos tiene el patrón y cuántas subdivisiones corresponden a cada pulso.',
      [
        ['En Drum Lab', 'En tu máquina'],
        ['Fila', 'Pista, parte o voz'],
        ['Casilla', 'Botón de paso encendido o apagado'],
        ['Cuatro colores', 'Pulsos en los pasos 1, 5, 9 y 13 de la cuadrícula básica'],
        ['Acento y fantasma', 'Acento o velocidad del paso'],
        ['Swing', 'Balanceo de pista o patrón'],
        ['Tempo', 'BPM o botón de pulsación'],
        ['Nombre de fila', 'Silencio de pista'],
        ['Dos o cuatro compases', 'Páginas o patrones encadenados'],
        ['12 o 32 pasos', 'División, longitud y repeticiones'],
      ],
      'Primera sesión',
      [
        'Rock. Bombo en 1 y 9, caja en 5 y 13, charles en los impares.',
        'House. Añade bombos en 5 y 13 y abre el charles en 3, 7, 11 y 15.',
        'Dembow. Mantén el bombo y mueve la caja a 4, 7, 12 y 15.',
        'Sube el swing de un boom bap del 50 % al 60 %.',
        'Acentúa los pulsos de una fila de semicorcheas de charles.',
      ],
      'Usa la guía de tu modelo debajo del patrón. Comprueba cada fila de oído antes de pasar a la siguiente.',
    ],
  };
  function translate(lesson, block, i) {
    const t = rows[lesson.id]?.[i];
    if (t == null) throw Error('Missing Spanish block ' + lesson.id + ' ' + i);
    switch (block.t) {
      case 'h':
        return { ...block, text: t };
      case 'beat':
        return { ...block, caption: t };
      case 'table':
        return { ...block, head: t[0], rows: t.slice(1) };
      case 'ul':
      case 'ol':
        return { ...block, items: t };
      default:
        return { ...block, html: t };
    }
  }
  const drums = {
    kick: 'Bombo',
    snare: 'Caja',
    chh: 'Charles cerrado',
    ohh: 'Charles abierto',
    clap: 'Palmada',
    rim: 'Aro',
    shaker: 'Maraca',
    tomh: 'Tom agudo',
    toml: 'Tom grave',
    clave: 'Clave',
    cowbell: 'Cencerro',
  };
  const words = {
    Reset: 'Reiniciar',
    Normal: 'Normal',
    Ghost: 'Fantasma',
    Accent: 'Acento',
    'Open in sandbox': 'Abrir en el laboratorio',
    Draw: 'Pintar',
    Kit: 'Kit',
    Zoom: 'Ampliar',
    Expand: 'Expandir',
    'Full grid': 'Cuadrícula entera',
    'Listen & explore': 'Escuchar y explorar',
    Start: 'Empezar',
    Back: 'Atrás',
    'Add layer': 'Añadir voz',
    'Full beat': 'Ritmo entero',
    'Build this beat': 'Construir el ritmo',
    'Tap tempo': 'Marcar tempo',
    'All drums': 'Todos',
    'Beat click': 'Pulso',
    'Click off': 'Clic apagado',
    'Subdivision click': 'Subdivisión',
    'Blind test': 'Prueba a ciegas',
    Alternate: 'Alternar',
  };
  function player(pl) {
    pl.bpmIn.setAttribute('aria-label', 'Tempo en pulsos por minuto');
    pl.swingIn.setAttribute('aria-label', 'Cantidad de swing');
    pl.el.querySelector('.seg')?.setAttribute('aria-label', 'Intensidad del golpe');
    for (const node of pl.el.querySelectorAll('button,.seg-label,summary,.ctl-name,option')) {
      for (const c of node.childNodes)
        if (c.nodeType === 3 && Object.hasOwn(words, c.textContent)) c.textContent = words[c.textContent];
    }
  }
  function device(dev, l) {
    if (dev.id !== 'sloop')
      return [
        {
          t: 'p',
          html: 'Usa la guía de pasos debajo del ejemplo. Empieza con la voz principal y comprueba la longitud y la división de cada página.',
        },
      ];
    const tips = [
      'Elige la pista 4 con ALGORITHM. Pulsa SEQ y selecciona el bombo con F#3. Introduce los pasos 1, 5, 9 y 13. Ajusta el tempo con SELECT en TRACKS.',
      'Las dieciséis teclas blancas son los pasos. Elige el sonido con una tecla negra. Las teclas 1, 5, 9 y 13 marcan los tiempos.',
      'Elige el bombo con F#3, la caja con G#3 y el charles con D#4. Usa PRESETS para probar distintos kits.',
      'Elige el sonido con KNOB 1 y el paso con KNOB 2. Abre la edición con OCT+, selecciona MOVE y desplaza el golpe con KNOB 2. Deshaz con EDIT y OCT−.',
      'Elige el charles abierto con F#4 y el cerrado con D#4. Para un redoble mantén SEQ y la tecla del paso y ajusta KNOB 3.',
      'Elige un paso con KNOB 2 y ajusta su intensidad con KNOB 4. GHOST es fantasma, NORM es normal y HARD es acento.',
      'Resta 50 al porcentaje y multiplica por cuatro. Un 60 % equivale a 40 en Sloop. Ajusta KNOB 1 en TRACKS.',
      'Los contratiempos son 3, 7, 11 y 15. Prueba a adelantar un bombo desde el paso 9 al 8.',
      'Prueba los kits ACOUSTIC, DEEP y VINTAGE con el mismo patrón.',
      'Usa OCT+ y OCT− para cambiar entre las cuatro páginas del break de 64 pasos.',
      'Compara DISCO, HOUSE y TECHNO. Mantén FX y pulsa la tecla 4 para probar DUCK.',
      'Programa la base despacio y vuelve al tempo original con SELECT.',
      'Con SEQ y KNOB 2 elige 1/32. Ajusta LENGTH a 32 con SEQ y KNOB 4.',
      'Para la clave usa RIM, tecla 8. Si ya está ocupada, usa CONGA, tecla 15.',
      'En 8T con longitud 12, cuenta los pasos 1, 4, 7 y 10. Para el vals usa 1/16 con longitud 12.',
      'Empieza por el bombo y añade caja y charles. Deshaz una toma con EDIT y OCT−.',
      'Duplica con EDIT y KNOB 2 hacia la derecha. Cambia de página con OCT+. Activa FILL ONLY manteniendo SEQ, el paso y pulsando OCT+.',
      'Selecciona la pista 4 y pulsa SEQ. Elige la voz con una tecla negra y los pasos con las blancas. Para importar MIDI en el editor Sloop, elige la pista de batería, ajusta DIV e importa el archivo. Comprueba LENGTH antes de confirmar, porque la última nota puede preceder al final del compás. Elige el kit, el swing y el tempo en la máquina.',
    ];
    return [
      {
        t: 'p',
        html:
          tips[l.index] ||
          'Compara dos kits de la pista 4 con el mismo patrón. Los parámetros de síntesis del navegador se escuchan en WAV. El MIDI conserva las notas y la intensidad.',
      },
      ...(l.id === 'device' ? [{ t: 'keymap' }] : []),
    ];
  }
  DL.es = { rows, translate, player, device, drums };
})(globalThis.DL);
