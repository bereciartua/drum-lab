/* Time is measured in beats here. Both exporters use the same event planner. */
(function (DL) {
  const M = DL.model;
  function at(p, s, swing = true) {
    if (!swing || ![4, 8].includes(p.spb)) return s / p.spb;
    // Stretch both halves of each eighth, including any intervening 32nds.
    const pair = p.spb / 2;
    const x = (s % pair) / pair,
      f = p.swing / 100;
    return (Math.floor(s / pair) + (x < 0.5 ? x * 2 * f : f + (2 * x - 1) * (1 - f))) / 2;
  }

  function events(p, s, round = 0, opts = {}) {
    const start = at(p, s, opts.swing),
      end = at(p, s + 1, opts.swing);
    const out = [];
    for (const [id, row] of Object.entries(p.tracks)) {
      if (opts.audible && (p.mutes[id] || (p.solo && p.solo !== id))) continue;
      const cycle = p.mix[id]?.cycle;
      const pos = cycle ? (s + round * M.total(p)) % cycle : s;
      const lv = row[pos];
      if (!lv) continue;
      const o = p.hits[id + ':' + pos] || {};
      if (
        (o.when === 'fill' && !opts.fill) ||
        (o.when === 'plain' && opts.fill) ||
        (o.when === 'odd' && round % 2) ||
        (o.when === 'even' && !(round % 2)) ||
        (o.chance < 100 && Math.random() * 100 >= o.chance)
      )
        continue;
      const drift = (((o.offset || 0) + (p.human ? p.human * (Math.random() * 2 - 1) : 0)) * p.bpm) / 60000;
      const roll = o.roll || 1;
      for (let i = 0; i < roll; i++) {
        const time = Math.min(p.bars * p.beats - 0.001, Math.max(0, start + drift + ((end - start) * i) / roll));
        out.push({
          id,
          time,
          velocity: o.velocity || [0, 42, 100, 127][lv],
          gain: o.velocity ? o.velocity / 127 : M.LEVEL_GAIN[lv],
          gate: (end - start) / roll / 2,
        });
      }
    }
    return out;
  }
  function loop(p, round, opts) {
    return Array.from({ length: M.total(p) }, (_, s) => events(p, s, round, opts))
      .flat()
      .sort((a, b) => a.time - b.time);
  }
  DL.timing = { at, events, loop };
})(globalThis.DL);
