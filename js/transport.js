/* Drum Lab: the clock. One pattern plays at a time.
 *
 * A timer wakes up every 25 ms and schedules any steps that fall in the next
 * ~120 ms on the audio clock, which keeps timing tight even if the page is busy.
 *
 * A "source" is anything with: pattern, onStep(step), onPlay(), onStop().
 */
(function () {
  'use strict';
  const DL = (window.DL = window.DL || {});
  const M = DL.model;

  const LOOKAHEAD = 0.12;
  let src = null;
  let timer = null;
  let raf = null;
  let step = 0;
  let nextTime = 0;
  let queue = [];

  // Swing delays the second 16th of every pair. 50% is straight, 66.7% is a
  // full triplet shuffle. Triplet grids are left alone.
  function swingDelay(p, s, stepDur) {
    const f = (p.swing - 50) / 50;
    if (f <= 0) return 0;
    if (p.spb === 4 && s % 2 === 1) return f * stepDur;
    if (p.spb === 8 && s % 4 >= 2) return f * 2 * stepDur;
    return 0;
  }

  function schedule() {
    const ctx = DL.audio.ctx;
    if (!ctx || !src) return;
    const p = src.pattern;
    const n = M.total(p);
    while (nextTime < ctx.currentTime + LOOKAHEAD) {
      if (step >= n) step = 0;
      const stepDur = 60 / p.bpm / p.spb;
      const t = nextTime + swingDelay(p, step, stepDur);
      for (const id in p.tracks) {
        const lv = p.tracks[id][step];
        if (lv && !p.mutes[id]) DL.audio.trigger(id, t, M.LEVEL_GAIN[lv], p.kit);
      }
      queue.push({ step, time: t });
      nextTime += stepDur;
      step = (step + 1) % n;
    }
  }

  function draw() {
    const ctx = DL.audio.ctx;
    if (!ctx || !src) return;
    let cur = -1;
    while (queue.length && queue[0].time <= ctx.currentTime) cur = queue.shift().step;
    if (cur >= 0) src.onStep(cur);
    raf = requestAnimationFrame(draw);
  }

  function stop() {
    if (timer) clearInterval(timer);
    if (raf) cancelAnimationFrame(raf);
    timer = raf = null;
    queue = [];
    if (src) {
      const s = src;
      src = null;
      s.onStep(-1);
      s.onStop();
    }
  }

  function play(source) {
    stop();
    const ctx = DL.audio.ensure();
    if (!ctx) return;
    src = source;
    DL.transport.last = source;
    step = 0;
    nextTime = ctx.currentTime + 0.06;
    timer = setInterval(schedule, 25);
    schedule();
    raf = requestAnimationFrame(draw);
    source.onPlay();
  }

  DL.transport = {
    last: null, // the most recently played source
    play,
    stop,
    toggle(source) {
      if (src === source) stop();
      else play(source);
    },
    isPlaying(source) {
      return source ? src === source : !!src;
    },
    get source() {
      return src;
    },
  };
})();
