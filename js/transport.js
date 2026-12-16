/* Schedule against the audio clock. Visual changes wait for their audible boundary. */
(function (DL) {
  const { model: M, timing: T } = DL;
  let src, timer, raf, step, nextTime, round, pattern, queue, boundary;
  // Playback settings belong to the player. Never scale the pattern used for export.
  function beatSeconds(source, p) {
    if (source.externalTempo) return (60 / source.externalTempo) * 4 / p.unit;
    if (source.live) return 60 / source.live.bpm;
    return 60 / (p.bpm * (source.speed || 1));
  }
  function range(source, p) {
    const loop = source.loopRange;
    if (!source.live && loop && loop.start >= 0 && loop.start < loop.end && loop.end <= M.total(p)) return loop;
    return { start: 0, end: M.total(p) };
  }
  function schedule() {
    const ctx = DL.audio.ctx;
    if (!src || !ctx) return;
    if (nextTime < ctx.currentTime - 0.08) {
      // A sleeping tab should not replay minutes of overdue hits.
      nextTime = ctx.currentTime + 0.08;
      queue = [];
      step = null;
      round = 0;
    }
    while (nextTime < ctx.currentTime + 0.15) {
      if (!src.patternFor) pattern = src.pattern;
      const first = step == null || step >= M.total(pattern);
      if (first) {
        pattern = src.patternFor?.(round) || src.pattern;
        boundary = src.boundary?.(round, pattern);
        step = range(src, pattern).start;
      }
      const p = pattern,
        beatSec = beatSeconds(src, p);
      const base = T.at(p, step);
      for (const e of T.events(p, step, round, { audible: true, fill: src.fill })) {
        const t = nextTime + (e.time - base) * beatSec;
        DL.audio.trigger(e.id, t, e.gain, p.kit, p.mix[e.id]);
        src.midiOut?.(e, t, p);
      }
      if (p.bass && !p.solo && step % p.spb === 0) DL.audio.bass(nextTime, step / p.spb, beatSec);
      src.clockOut?.(nextTime, beatSec, step, p);
      queue.push({ step, time: nextTime, round, p, boundary: first ? boundary : null });
      const end = T.at(p, step + 1);
      if (src.click || src.onCount) {
        const n = src.subdivision || p.spb;
        // Count an independent, straight subdivision or follow the swung grid.
        for (let k = src.subdivision ? Math.ceil(base * n - 1e-8) : step; ; k++) {
          const when = src.subdivision ? k / n : T.at(p, k);
          if (when >= end - 1e-8) break;
          const time = nextTime + (when - base) * beatSec;
          const i = k % n,
            beat = Math.floor(k / n) % p.beats;
          if (src.click && (src.click === 'steps' || i === 0))
            DL.audio.trigger('clave', time, i ? 0.14 : beat ? 0.36 : 0.8, 'electro');
          queue.push({ time, count: [beat, i, n] });
        }
      }
      nextTime += (end - base) * beatSec;
      if (++step >= range(src, p).end) {
        step = null;
        round++;
      }
    }
  }
  function draw() {
    if (!src) return;
    let cur;
    while (queue.length && queue[0].time <= DL.audio.ctx.currentTime) {
      const item = queue.shift();
      if (item.count) {
        src.onCount?.(...item.count);
        continue;
      }
      cur = item;
      cur.boundary?.();
    }
    if (cur) {
      src.playTime = cur.time;
      src.onStep(cur.step, cur.p, cur.round);
    }
    if (src) raf = requestAnimationFrame(draw);
  }
  function stop() {
    clearInterval(timer);
    cancelAnimationFrame(raf);
    queue = [];
    if (src) {
      const old = src;
      src = null;
      DL.audio.silence();
      old.onStep(-1);
      old.onStop();
      document.dispatchEvent(new Event('transportchange'));
    }
  }
  function play(source) {
    stop();
    const ctx = DL.audio.ensure();
    if (!ctx) return DL.toast('Audio unavailable in this browser');
    src = DL.transport.last = source;
    source.playTime = null;
    step = null;
    round = 0;
    pattern = source.pattern;
    nextTime = ctx.currentTime + 0.085;
    source.onPlay();
    timer = setInterval(schedule, 25);
    schedule();
    raf = requestAnimationFrame(draw);
    document.dispatchEvent(new Event('transportchange'));
  }
  DL.transport = {
    beatSeconds,
    range,
    play,
    stop,
    last: null,
    toggle(s) {
      if (s === src) stop();
      else play(s);
    },
    isPlaying(s) {
      return s ? src === s : !!src;
    },
    get source() {
      return src;
    },
  };
})(window.DL);
