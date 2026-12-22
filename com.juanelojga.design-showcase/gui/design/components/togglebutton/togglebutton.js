/* ToggleButton: click flips aria-pressed and dispatches "pana-toggle"
   ({detail: {pressed}}); preventDefault() on that event reverts the flip.
   Buttons inside a .pana-toggle-button-group are left to the group. */
(function () {
  document.addEventListener('click', function (e) {
    var b = e.target.closest('.pana-toggle-button[aria-pressed]');
    if (!b || b.closest('.pana-toggle-button-group')) return;
    if (b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    var next = b.getAttribute('aria-pressed') !== 'true';
    b.setAttribute('aria-pressed', String(next));
    var ok = b.dispatchEvent(new CustomEvent('pana-toggle', { bubbles: true, cancelable: true, detail: { pressed: next } }));
    if (!ok) b.setAttribute('aria-pressed', String(!next));
  });
})();
