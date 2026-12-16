(function (DL) {
  const h = DL.h;
  const button = (name, onclick, cls = 'mbtn') => h('button', { type: 'button', class: cls, onclick }, name);
  const row = (...kids) => h('div', { class: 'tools-row' }, ...kids);
  const note = (text) => h('p', { class: 'hint' }, text);
  const details = (label, ...kids) => h('details', { class: 'fold' }, h('summary', null, label), ...kids);
  const label = (text, control) => h('label', { class: 'control' }, h('span', null, text), control);
  function select(title, options, value, fn) {
    const el = h(
      'select',
      { 'aria-label': title, onchange: () => fn?.(el.value) },
      options.map((o) => h('option', { value: Array.isArray(o) ? o[0] : o }, Array.isArray(o) ? o[1] : o)),
    );
    if (value != null) el.value = value;
    return el;
  }
  function slider(title, min, max, value, fn, step = 1) {
    const out = h('output', null, value);
    const el = h('input', {
      type: 'range',
      min,
      max,
      step,
      value,
      'aria-label': title,
      oninput: () => {
        out.textContent = el.value;
        fn(+el.value);
      },
    });
    return h('label', { class: 'adjust' }, title, el, out);
  }
  function toggle(title, value, fn) {
    const el = h('input', { type: 'checkbox', checked: value, onchange: () => fn(el.checked) });
    return h('label', { class: 'check' }, el, ' ', title);
  }
  function tap(fn) {
    let times = [];
    return button('Tap tempo', () => {
      const now = performance.now();
      if (now - times.at(-1) > 1600) times = [];
      times.push(now);
      if (times.length > 6) times.shift();
      if (times.length > 1)
        fn(Math.max(40, Math.min(220, Math.round((60000 * (times.length - 1)) / (now - times[0])))));
      else DL.toast('Keep tapping the pulse');
    });
  }
  DL.ui = { button, row, note, details, label, select, slider, toggle, tap };
})(window.DL);
