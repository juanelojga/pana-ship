/* CommandPalette behaviour. On a <dialog class="pana-command-palette">:
   - typing filters items by label text + data-keywords (all words must match); empty groups hide;
     the Empty row shows when nothing matches;
   - Up/Down (wrapping), Home/End move the highlight (aria-activedescendant on the input), hover
     highlights, Enter or click picks: fires "pana-command-select" {detail:{value, item}} and closes;
   - data-hotkey="k" on the dialog: Cmd/Ctrl+K toggles it from anywhere; Esc closes (native).
   Open with dialog.js ([data-dialog-open]) or PanaCommandPalette.open(dialog). Query resets on open. */
(function () {
  'use strict';
  var uid = 0;
  function items(p) { return Array.prototype.slice.call(p.querySelectorAll('.pana-command-palette__item')); }
  function visible(p) { return items(p).filter(function (i) { return !i.hidden && i.getAttribute('aria-disabled') !== 'true'; }); }
  function input(p) { return p.querySelector('.pana-command-palette__input input'); }
  function highlight(p, it, scroll) {
    items(p).forEach(function (i) { i.toggleAttribute('data-highlighted', i === it); });
    var inp = input(p);
    if (it) { if (!it.id) it.id = 'pana-cmd-' + (++uid); inp.setAttribute('aria-activedescendant', it.id); if (scroll) it.scrollIntoView({ block: 'nearest' }); }
    else inp.removeAttribute('aria-activedescendant');
  }
  function filter(p) {
    var words = input(p).value.toLowerCase().split(/\s+/).filter(Boolean), any = false;
    items(p).forEach(function (i) {
      var hay = (i.textContent + ' ' + (i.dataset.keywords || '')).toLowerCase();
      var ok = words.every(function (w) { return hay.indexOf(w) !== -1; }); i.hidden = !ok; if (ok) any = true;
    });
    p.querySelectorAll('.pana-command-palette__group').forEach(function (g) { g.hidden = !g.querySelector('.pana-command-palette__item:not([hidden])'); });
    var e = p.querySelector('.pana-command-palette__empty'); if (e) e.hidden = any;
    highlight(p, visible(p)[0] || null, true);
  }
  function pick(p, it) {
    if (!it || it.getAttribute('aria-disabled') === 'true') return;
    p.dispatchEvent(new CustomEvent('pana-command-select', { bubbles: true, detail: { value: it.dataset.value, item: it } }));
    if (p.open && !p.classList.contains('pana-command-palette--inline')) p.close();
  }
  function open(p) {
    var i = input(p); i.value = ''; filter(p);
    if (window.PanaDialog) PanaDialog.open(p); else p.showModal();
    i.focus();
  }
  document.addEventListener('input', function (e) { var p = e.target.closest && e.target.closest('.pana-command-palette'); if (p && e.target === input(p)) filter(p); });
  document.addEventListener('keydown', function (e) {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey) {
      var hk = document.querySelector('.pana-command-palette[data-hotkey="' + e.key.toLowerCase() + '"]');
      if (hk) { e.preventDefault(); if (hk.open) hk.close(); else open(hk); return; }
    }
    var p = e.target.closest && e.target.closest('.pana-command-palette'); if (!p || e.target !== input(p)) return;
    var v = visible(p), cur = p.querySelector('.pana-command-palette__item[data-highlighted]'), k = v.indexOf(cur);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); if (!v.length) return; var n = e.key === 'ArrowDown' ? (k + 1) % v.length : (k <= 0 ? v.length - 1 : k - 1); highlight(p, v[n], true); }
    else if (e.key === 'Home' && e.ctrlKey || e.key === 'PageUp') { e.preventDefault(); highlight(p, v[0], true); }
    else if (e.key === 'End' && e.ctrlKey || e.key === 'PageDown') { e.preventDefault(); highlight(p, v[v.length - 1], true); }
    else if (e.key === 'Enter') { e.preventDefault(); pick(p, cur); }
  });
  document.addEventListener('mousemove', function (e) {
    var it = e.target.closest && e.target.closest('.pana-command-palette__item'); if (!it || it.hasAttribute('data-highlighted') || it.getAttribute('aria-disabled') === 'true') return;
    highlight(it.closest('.pana-command-palette'), it, false);
  });
  document.addEventListener('click', function (e) {
    var it = e.target.closest && e.target.closest('.pana-command-palette__item'); if (it) { pick(it.closest('.pana-command-palette'), it); return; }
    var o = e.target.closest && e.target.closest('[data-command-palette-open]');
    if (o) { var p = document.getElementById(o.dataset.commandPaletteOpen); if (p) open(p); }
  });
  function init() { document.querySelectorAll('.pana-command-palette').forEach(function (p) { if (input(p)) filter(p); }); }
  window.PanaCommandPalette = { open: open, filter: filter };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
