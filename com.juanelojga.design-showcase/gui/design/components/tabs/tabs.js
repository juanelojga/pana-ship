/*
 * Tabs behaviour. On .pana-tabs:
 *  - navigation pattern: clicking a .pana-tab moves aria-current to it;
 *  - role="tablist" strip: aria-selected, roving tabindex, ArrowLeft/Right
 *    (mirrored in RTL), Home, End; shows the aria-controls panel, hides the rest;
 *  - tabs with aria-haspopup (TabMenu) are skipped for selection.
 * Fires "pana-change" on .pana-tabs with {detail: {value}} (data-value or text).
 */
(function () {
  'use strict';
  function attach(root) {
    if (root._panaTabs) return;
    root._panaTabs = true;
    var strip = root.querySelector('.pana-tabs__strip') || root;
    var isTablist = strip.getAttribute('role') === 'tablist';
    function tabs() { return Array.prototype.filter.call(strip.querySelectorAll('.pana-tab'), function (t) { return !t.hasAttribute('aria-haspopup'); }); }
    function val(t) { return t.dataset.value || t.textContent.trim(); }
    function select(t, focus) {
      tabs().forEach(function (o) {
        var on = o === t;
        if (isTablist) {
          o.setAttribute('aria-selected', String(on));
          o.tabIndex = on ? 0 : -1;
          var p = o.getAttribute('aria-controls') && document.getElementById(o.getAttribute('aria-controls'));
          if (p) p.hidden = !on;
        } else if (on) o.setAttribute('aria-current', 'true'); else o.removeAttribute('aria-current');
      });
      if (focus) t.focus();
      t.scrollIntoView({ block: 'nearest', inline: 'nearest' });
      root.dispatchEvent(new CustomEvent('pana-change', { bubbles: true, detail: { value: val(t) } }));
    }
    if (isTablist) {
      var cur = tabs().filter(function (t) { return t.getAttribute('aria-selected') === 'true'; })[0] || tabs()[0];
      tabs().forEach(function (t) { t.setAttribute('role', 'tab'); t.setAttribute('aria-selected', String(t === cur)); t.tabIndex = t === cur ? 0 : -1;
        var p = t.getAttribute('aria-controls') && document.getElementById(t.getAttribute('aria-controls')); if (p) p.hidden = t !== cur; });
    }
    strip.addEventListener('click', function (e) {
      var t = e.target.closest('.pana-tab');
      if (!t || t.hasAttribute('aria-haspopup') || t.disabled || t.getAttribute('aria-disabled') === 'true') return;
      if (t.tagName === 'A' && !isTablist && t.getAttribute('href') === '#') e.preventDefault();
      select(t);
    });
    if (isTablist) strip.addEventListener('keydown', function (e) {
      var list = tabs().filter(function (t) { return !t.disabled && t.getAttribute('aria-disabled') !== 'true'; });
      var i = list.indexOf(document.activeElement); if (i < 0) return;
      var rtl = getComputedStyle(root).direction === 'rtl';
      var next = { ArrowRight: rtl ? i - 1 : i + 1, ArrowLeft: rtl ? i + 1 : i - 1, Home: 0, End: list.length - 1 }[e.key];
      if (next == null) return;
      e.preventDefault();
      select(list[(next + list.length) % list.length], true);
    });
    /* Sliding thumb: same spring lens as SegmentedControl (stiffness 300/280, damping 30). Reduced motion snaps. */
    var rm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    var lens = document.createElement('span'); lens.className = 'pana-tabs__thumb'; lens.setAttribute('aria-hidden', 'true');
    strip.prepend(lens);
    var sel, left = 0, right = 0, lv = 0, rv = 0, tl = 0, tr = 0, frame = 0, last = 0, ready = false;
    function current() { return tabs().filter(function (t) { return t.matches('[aria-current="true"],[aria-selected="true"],[data-selected]'); })[0]; }
    function draw() { lens.style.height = sel.offsetHeight + 'px'; lens.style.top = sel.offsetTop + 'px'; lens.style.width = Math.max(1, right - left) + 'px'; lens.style.transform = 'translate3d(' + left + 'px,0,0)'; }
    function stop() { cancelAnimationFrame(frame); frame = last = lv = rv = 0; }
    function bounds() { sel = current(); if (sel) { tl = sel.offsetLeft; tr = tl + sel.offsetWidth; } }
    function snap() { stop(); bounds(); if (!sel) { ready = false; root.classList.remove('has-pana-thumb'); return; } left = tl; right = tr; draw(); ready = right > left; root.classList.toggle('has-pana-thumb', ready); }
    function tick(t) {
      if (rm && rm.matches) { snap(); return; }
      var dt = Math.min(last ? (t - last) / 1000 : 1 / 60, 1 / 30); last = t;
      var dir = tl + tr - left - right;
      lv += ((dir < 0 ? 300 : 280) * (tl - left) - 30 * lv) * dt;
      rv += ((dir > 0 ? 300 : 280) * (tr - right) - 30 * rv) * dt;
      left += lv * dt; right += rv * dt; draw();
      if (Math.abs(tl - left) + Math.abs(tr - right) < .15 && Math.abs(lv) + Math.abs(rv) < 1) { left = tl; right = tr; draw(); stop(); return; }
      frame = requestAnimationFrame(tick);
    }
    function move() { bounds(); if (!sel || !ready || (rm && rm.matches)) { snap(); return; } if (!frame) frame = requestAnimationFrame(tick); }
    root._panaTabsThumb = { snap: snap, move: move };
    new MutationObserver(move).observe(strip, { attributes: true, subtree: true, attributeFilter: ['aria-current', 'aria-selected', 'data-selected'] });
    if (window.ResizeObserver) { var ro = new ResizeObserver(function () { if (frame) move(); else snap(); }); ro.observe(strip); tabs().forEach(function (t) { ro.observe(t); }); }
    window.addEventListener('resize', snap);
    if (document.fonts) document.fonts.ready.then(snap);
    snap();
  }
  window.PanaTabs = { attach: attach };
  function all() { document.querySelectorAll('.pana-tabs').forEach(attach); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', all); else all();
})();
