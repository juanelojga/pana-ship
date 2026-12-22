/* SegmentedControl: click, Arrow keys, Home/End move the checked radio (roving tabindex, skips disabled). Fires "change" on the group with detail.value (data-value or text). */
(function () {
  function items(g) { return Array.prototype.slice.call(g.querySelectorAll('.pana-segmented__item')).filter(function (b) { return !b.disabled && b.getAttribute('aria-disabled') !== 'true'; }); }
  function select(g, b, focus) {
    if (!b || b.getAttribute('aria-checked') === 'true') { if (focus && b) b.focus(); return; }
    g.querySelectorAll('.pana-segmented__item').forEach(function (x) { var on = x === b; x.setAttribute('aria-checked', on); x.tabIndex = on ? 0 : -1; });
    if (focus) b.focus();
    g.dispatchEvent(new CustomEvent('change', { bubbles: true, detail: { value: b.dataset.value || b.textContent.trim() } }));
  }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('.pana-segmented__item'); if (!b) return;
    if (b.disabled || b.getAttribute('aria-disabled') === 'true') return;
    select(b.closest('.pana-segmented'), b, false);
  });
  document.addEventListener('keydown', function (e) {
    var b = e.target.closest && e.target.closest('.pana-segmented__item'); if (!b) return;
    var g = b.closest('.pana-segmented'), list = items(g), i = list.indexOf(b), rtl = getComputedStyle(g).direction === 'rtl', n;
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') n = list[(i + (rtl && e.key === 'ArrowRight' ? -1 : 1) + list.length) % list.length];
    else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') n = list[(i + (rtl && e.key === 'ArrowLeft' ? 1 : -1) + list.length) % list.length];
    else if (e.key === 'Home') n = list[0];
    else if (e.key === 'End') n = list[list.length - 1];
    else return;
    e.preventDefault(); select(g, n, true);
  });
  /* Sliding thumb: spring physics copied from the PACO segment lens (paco/segments.js):
     stiffness 300 leading / 280 trailing edge, damping 30, dt capped at 1/30s. Reduced motion snaps. */
  var rm = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
  function bind(g) {
    if (g._panaThumb) return;
    var lens = document.createElement('span'); lens.className = 'pana-segmented__thumb'; lens.setAttribute('aria-hidden', 'true');
    g.prepend(lens);
    var sel, left = 0, right = 0, lv = 0, rv = 0, tl = 0, tr = 0, frame = 0, last = 0, ready = false;
    function draw() { lens.style.height = sel.offsetHeight + 'px'; lens.style.top = sel.offsetTop + 'px'; lens.style.width = Math.max(1, right - left) + 'px'; lens.style.transform = 'translate3d(' + left + 'px,0,0)'; }
    function stop() { cancelAnimationFrame(frame); frame = last = lv = rv = 0; }
    function bounds() { var all = g.querySelectorAll('.pana-segmented__item'); sel = g.querySelector('.pana-segmented__item[aria-checked="true"]') || all[0]; tl = sel.offsetLeft; tr = tl + sel.offsetWidth; }
    function snap() { stop(); bounds(); left = tl; right = tr; draw(); ready = right > left; g.classList.toggle('has-pana-thumb', ready); }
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
    function move() { bounds(); if (!ready || (rm && rm.matches)) { snap(); return; } if (!frame) frame = requestAnimationFrame(tick); }
    g._panaThumb = { snap: snap, move: move };
    new MutationObserver(move).observe(g, { attributes: true, subtree: true, attributeFilter: ['aria-checked'] });
    if (window.ResizeObserver) new ResizeObserver(function () { if (frame) move(); else snap(); }).observe(g);
    window.addEventListener('resize', snap);
    if (document.fonts) document.fonts.ready.then(snap);
    snap();
  }
  function bindAll() { document.querySelectorAll('.pana-segmented').forEach(bind); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', bindAll); else bindAll();
  window.PanaSegmented = { bind: bind };
})();
