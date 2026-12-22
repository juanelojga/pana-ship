/*
 * Dialog behaviour. Native <dialog> with showModal():
 *  - [data-dialog-open="id"] opens it; [data-dialog-close] inside closes;
 *  - Escape closes (native); a click on the scrim closes unless data-purpose="form";
 *  - focus goes to [autofocus], else the dialog itself (no ring on the close X); returns to the opener.
 *    For direct showModal() callers, put `autofocus` on the <dialog> so the X is never auto-focused;
 *  - fires "pana-open-change" on the dialog with {detail: {open}}.
 * PanaDialog.open(el) / PanaDialog.close(el) for scripts.
 */
(function () {
  'use strict';
  function open(d, opener) {
    if (d.open) return;
    d._opener = opener || document.activeElement;
    d.showModal();
    var f = d.querySelector('[autofocus]') || d;
    if (f === d && !d.hasAttribute('tabindex')) d.setAttribute('tabindex', '-1');
    f.focus({ preventScroll: true });
    d.dispatchEvent(new CustomEvent('pana-open-change', { bubbles: true, detail: { open: true } }));
  }
  function close(d) { if (d.open) d.close(); }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-dialog-open]');
    if (o) { var d = document.getElementById(o.dataset.dialogOpen); if (d) open(d, o); return; }
    var c = e.target.closest('[data-dialog-close]');
    if (c) { var dc = c.closest('dialog'); if (dc) close(dc); return; }
    if (e.target.tagName === 'DIALOG' && e.target.classList.contains('pana-dialog') && !e.target.classList.contains('pana-dialog--alert') && e.target.dataset.purpose !== 'form') {
      var r = e.target.getBoundingClientRect();
      if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) close(e.target);
    }
  });
  document.addEventListener('close', function (e) {
    var d = e.target;
    if (!d.classList || !d.classList.contains('pana-dialog')) return;
    if (document.documentElement.getAttribute('data-pana-input') === 'touch') { var ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur(); } else if (d._opener && d._opener.focus) d._opener.focus();
    d.dispatchEvent(new CustomEvent('pana-open-change', { bubbles: true, detail: { open: false } }));
  }, true);
  window.PanaDialog = { open: open, close: close };
})();
