/* Apply the palette before the page is painted, then connect the header controls. */
(function (DL) {
  'use strict';
  const system = matchMedia('(prefers-color-scheme: dark)');
  const saved = DL.store.get('theme', 'system');
  let choice = saved === 'dark' || saved === 'light' ? saved : 'system';

  function apply() {
    const root = document.documentElement;
    root.dataset.theme = choice === 'system' ? (system.matches ? 'dark' : 'light') : choice;
    document.querySelector('meta[name="theme-color"]').content = getComputedStyle(root).getPropertyValue('--bg').trim();
  }
  apply();
  system.addEventListener('change', () => {
    if (choice === 'system') apply();
  });

  document.addEventListener('DOMContentLoaded', () => {
    const group = document.querySelector('.theme');
    group.querySelector('input[value="' + choice + '"]').checked = true;
    group.addEventListener('change', (event) => {
      choice = event.target.value;
      apply();
      if (!DL.store.set('theme', choice)) DL.toast('Theme changed for this tab only. Browser storage is unavailable.');
    });
  });
})(window.DL);
