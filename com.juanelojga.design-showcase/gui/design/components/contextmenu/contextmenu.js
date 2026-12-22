/* ContextMenu: PanaContextMenu.attach(el, items, onSelect(value, item, target)); auto on [data-pana-context-menu]. */
(function () {
  var menu, current;
  function close() { if (menu) menu.hidden = true; if (current && current.ret) current.ret.focus(); current = null; }
  function rows() { return [].slice.call(menu.querySelectorAll('[role=menuitem]:not([aria-disabled=true])')); }
  function open(target, items, onSelect, x, y) {
    if (!menu) {
      menu = document.createElement('div'); menu.className = 'pana-menu pana-context-menu';
      menu.setAttribute('role', 'menu'); menu.tabIndex = -1; menu.hidden = true; document.body.appendChild(menu);
      menu.addEventListener('keydown', function (e) {
        var r = rows(), i = r.indexOf(document.activeElement);
        if (e.key === 'ArrowDown') { e.preventDefault(); r[(i + 1) % r.length].focus(); }
        else if (e.key === 'ArrowUp') { e.preventDefault(); r[(i - 1 + r.length) % r.length].focus(); }
        else if (e.key === 'Escape' || e.key === 'Tab') { e.preventDefault(); close(); }
        else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (document.activeElement._pick) document.activeElement._pick(); }
      });
      document.addEventListener('pointerdown', function (e) { if (current && !menu.contains(e.target)) close(); }, true);
      window.addEventListener('blur', close); window.addEventListener('resize', close);
      document.addEventListener('scroll', function () { if (current) close(); }, true);
    }
    menu.textContent = '';
    menu.setAttribute('aria-label', target.getAttribute('aria-label') || 'Actions');
    items.forEach(function (it) {
      if (it.type === 'divider') { var d = document.createElement('div'); d.className = 'pana-menu__divider'; d.setAttribute('role', 'separator'); menu.appendChild(d); return; }
      var r = document.createElement('div');
      r.className = 'pana-menu__item' + (it.destructive ? ' pana-menu__item--destructive' : '');
      r.setAttribute('role', 'menuitem'); r.tabIndex = -1;
      if (it.disabled) r.setAttribute('aria-disabled', 'true');
      var l = document.createElement('span'); l.className = 'pana-menu__label'; l.textContent = it.label; r.appendChild(l);
      r._pick = function () { if (it.disabled) return; var t = current && current.target; current.ret = null; close(); if (onSelect) onSelect(it.value || it.label, it, t); };
      r.addEventListener('click', r._pick);
      r.addEventListener('pointermove', function () { if (!it.disabled) r.focus({ preventScroll: true }); });
      menu.appendChild(r);
    });
    current = { target: target, ret: document.activeElement };
    menu.hidden = false;
    var w = menu.offsetWidth, h = menu.offsetHeight, m = 8;
    menu.style.left = Math.max(m, Math.min(x, innerWidth - w - m)) + 'px';
    menu.style.top = Math.max(m, y + h > innerHeight - m ? y - h : y) + 'px';
    var first = rows()[0]; (first || menu).focus({ preventScroll: true });
  }
  function attach(el, items, onSelect) {
    var press;
    el.addEventListener('contextmenu', function (e) { e.preventDefault(); open(el, items, onSelect, e.clientX, e.clientY); });
    el.addEventListener('keydown', function (e) {
      if (e.key === 'ContextMenu' || (e.shiftKey && e.key === 'F10')) {
        e.preventDefault(); var b = el.getBoundingClientRect(); open(el, items, onSelect, b.left + 16, b.top + b.height / 2);
      }
    });
    el.addEventListener('touchstart', function (e) { var t = e.touches[0]; press = setTimeout(function () { open(el, items, onSelect, t.clientX, t.clientY); }, 500); }, { passive: true });
    ['touchend', 'touchmove', 'touchcancel'].forEach(function (n) { el.addEventListener(n, function () { clearTimeout(press); }, { passive: true }); });
  }
  function init(root) {
    (root || document).querySelectorAll('[data-pana-context-menu]').forEach(function (el) {
      if (el._panaCtx) return; el._panaCtx = true; attach(el, JSON.parse(el.dataset.panaContextMenu));
    });
  }
  window.PanaContextMenu = { attach: attach, open: open, close: close, init: init };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { init(); }); else init();
})();
