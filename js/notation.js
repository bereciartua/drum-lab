/* One rhythmic voice with chords, grouped by pulse. No font dependency. */
(function (DL) {
  const positions = {
    shaker: 44,
    cowbell: 50,
    ohh: 56,
    chh: 62,
    clave: 68,
    tomh: 74,
    clap: 80,
    snare: 86,
    rim: 92,
    toml: 98,
    kick: 110,
  };
  function notation(p, ids) {
    const { h, model: M } = DL;
    const box = h('div', { class: 'score' });
    const scroll = h('div', {
      class: 'staff',
      tabindex: 0,
      role: 'region',
      'aria-label': 'Drum staff. Scroll to read later bars.',
    });
    const spacing = 32,
      end = 50 + spacing * M.total(p);
    const path = (d, w = 1) => '<path d="' + d + '" stroke="currentColor" stroke-width="' + w + '" fill="none"/>';
    const text = (x, y, str, size = 13) =>
      '<text x="' +
      x +
      '" y="' +
      y +
      '" fill="currentColor" text-anchor="middle" font-size="' +
      size +
      '">' +
      str +
      '</text>';
    let svg = '<svg width="' + (end + 14) + '" height="148" aria-hidden="true">';
    for (let i = 0; i < 5; i++) svg += path('M6 ' + (68 + 12 * i) + ' H' + end);
    svg += path('M12 80v24m6 -24v24', 4) + text(32, 87, p.beats, 21) + text(32, 111, p.unit || 4, 21);
    const recap = [];
    for (let beat = 0; beat < p.beats * p.bars; beat++) {
      const left = 50 + beat * spacing * p.spb,
        a = beat * p.spb;
      if (beat % p.beats === 0) svg += path('M' + left + ' 68v48', 1.6);
      const triplet = p.spb % 3 === 0;
      let stride = 1;
      while (
        !triplet &&
        stride < p.spb &&
        !ids.some((id) => p.tracks[id].slice(a, a + p.spb).some((v, i) => v && i % (stride * 2)))
      )
        stride *= 2;
      const groups = p.spb / stride,
        flags = Math.log2((groups * (p.unit || 4)) / 4 / (triplet ? 1.5 : 1));
      if (triplet)
        svg +=
          path('M' + (left + 4) + ' 18v-5h' + (spacing * p.spb - 8) + 'v5') +
          text(left + (spacing * p.spb) / 2, 11, p.spb);
      const chord = (i) => ids.filter((id) => p.tracks[id][a + i * stride]);
      for (let i = 0; i < groups; i++) {
        const x = left + spacing * (0.5 + i * stride),
          s = a + i * stride,
          voices = chord(i);
        svg += text(x, 139, i ? '·' : (beat % p.beats) + 1);
        if (!voices.length) {
          if (!flags) svg += path('M' + (x - 4) + ' 78l8 10 -7 6 6 7q-13 -5 -5 7', 2.6);
          else {
            svg += path('M' + (x + 4) + ' 82l-7 ' + (12 + flags * 6), 1.8);
            for (let j = 0; j < flags; j++)
              svg += path('M' + (x + 4 - 2 * j) + ' ' + (82 + 6 * j) + 'q-10 6 -8 0q2 -4 4 2', 2);
          }
          continue;
        }
        recap.push(
          'Step ' +
            (s + 1) +
            ' ' +
            voices.map((id) => DL.INST[id].name + ['', ' ghost', '', ' accent'][p.tracks[id][s]]).join(', '),
        );
        const bottom = Math.max(...voices.map((id) => positions[id]));
        const top = flags ? 24 : Math.min(57, Math.min(...voices.map((id) => positions[id])) - 24);
        svg += path('M' + (x + 5) + ' ' + bottom + 'V' + top, 1.6);
        if (flags) {
          const prev = i > 0 && chord(i - 1).length,
            next = i + 1 < groups && chord(i + 1).length;
          for (let j = 0; j < flags; j++) {
            const m = 'M' + (x + 5) + ' ' + (top + 6 * j);
            if (next) svg += path(m + 'h' + spacing * stride, 3.5);
            else if (!prev) svg += path(m + 'q10 6 7 13', 2.5);
          }
        }
        for (const id of voices) {
          const y = positions[id],
            v = p.tracks[id][s];
          for (let ledger = 56; ledger >= y; ledger -= 12) svg += path('M' + (x - 9) + ' ' + ledger + 'h18');
          if (['chh', 'ohh', 'shaker', 'rim', 'clap'].includes(id))
            svg += path('M' + (x - 5) + ' ' + (y - 4) + 'l10 8m0 -8l-10 8', 2);
          else svg += '<ellipse cx="' + x + '" cy="' + y + '" rx="5.8" ry="4" fill="currentColor"/>';
          if (id === 'ohh')
            svg += '<circle cx="' + x + '" cy="' + y + '" r="6.5" fill="none" stroke="currentColor"/>';
          if (v === 1) svg += text(x - 9, y + 4, '(') + text(x + 9, y + 4, ')');
          if (v === 3) svg += path('M' + (x - 14) + ' ' + (y - 3) + 'l7 3 -7 3', 1.7);
        }
      }
    }
    scroll.innerHTML = svg + path('M' + (end - 4) + ' 68v48') + path('M' + end + ' 68v48', 3) + '</svg>';
    box.append(
      scroll,
      h('p', { class: 'sr' }, recap.join('. ')),
      DL.ui.note(
        'Top to bottom · ' +
          ids
            .slice()
            .sort((a, b) => positions[a] - positions[b])
            .map((id) => DL.INST[id].name)
            .join(' · '),
      ),
      DL.ui.note(
        'Read simultaneous hits together. Brackets group triplets or sextuplets. Parentheses mark ghosts and › marks an accent. The staff shows the written rhythm before playback effects.',
      ),
    );
    return box;
  }
  DL.notation = notation;
})(globalThis.DL);
