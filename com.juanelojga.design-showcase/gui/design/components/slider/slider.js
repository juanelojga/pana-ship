/*
 * Slider behaviour. Builds track, fill, thumbs (role="slider"),
 * marks and value display on .pana-slider. Pointer: press the track to jump
 * the nearest thumb, drag a thumb. Keys: arrows step (ArrowRight grows, mirrored
 * in RTL), PageUp/PageDown 10 steps, Home/End to the bounds. Range thumbs keep
 * data-min-steps apart. Fires "pana-change" and "pana-change-end".
 */
(function () {
  'use strict';
  function attach(el) {
    if (el._panaSlider) return el._panaSlider;
    var min = +(el.dataset.min || 0), max = +(el.dataset.max || 100), step = +(el.dataset.step || 1);
    var vals = (el.dataset.value || String(min)).split(',').map(Number);
    var range = vals.length === 2, gap = (+(el.dataset.minSteps || 0)) * step;
    var display = el.dataset.display || 'tooltip';
    var fmt = function (v) { return (el.dataset.format || '{v}').replace('{v}', v); };
    var disabled = el.getAttribute('aria-disabled') === 'true';
    var label = el.getAttribute('aria-labelledby');
    el.innerHTML = '';
    var box = document.createElement('div'); box.className = 'pana-slider__track-box';
    box.innerHTML = '<div class="pana-slider__track"></div><div class="pana-slider__fill"></div>';
    el.appendChild(box);
    var marks = (el.dataset.marks || '').split(',').filter(Boolean).map(function (m) { var p = m.split(':'); return { v: +p[0], l: p[1] }; });
    var markEls = [];
    if (marks.length) {
      el.classList.add('pana-slider--marked');
      var mc = document.createElement('div'); mc.className = 'pana-slider__marks';
      marks.forEach(function (m) {
        var pos = (m.v - min) / (max - min) * 100 + '%';
        var t = document.createElement('span'); t.className = 'pana-slider__mark'; t.style.insetInlineStart = pos; mc.appendChild(t);
        if (m.l != null) { var l = document.createElement('span'); l.className = 'pana-slider__mark-label'; l.style.insetInlineStart = pos; l.textContent = m.l; l.setAttribute('aria-hidden', 'true'); mc.appendChild(l); }
        markEls.push([t, m.v]);
      });
      box.appendChild(mc);
    }
    var thumbs = vals.map(function (v, i) {
      var t = document.createElement('div');
      t.className = 'pana-slider__thumb';
      t.setAttribute('role', 'slider');
      t.tabIndex = 0;
      if (label) t.setAttribute('aria-labelledby', label);
      if (range) t.setAttribute('aria-label', i ? 'Maximum' : 'Minimum');
      if (disabled) t.setAttribute('aria-disabled', 'true');
      if (display === 'tooltip' && !disabled) { var tip = document.createElement('span'); tip.className = 'pana-slider__tip'; tip.setAttribute('aria-hidden', 'true'); t.appendChild(tip); }
      box.appendChild(t);
      return t;
    });
    var text = null;
    if (display === 'text') { text = document.createElement('span'); text.className = 'pana-slider__value'; el.appendChild(text); }
    function snap(v) { return Math.round((v - min) / step) * step + min; }
    function clamp(v, i) {
      v = Math.max(min, Math.min(max, v));
      if (range) v = i === 0 ? Math.min(v, vals[1] - gap) : Math.max(v, vals[0] + gap);
      return +v.toFixed(10);
    }
    function frac(v) { return (v - min) / (max - min); }
    function render() {
      thumbs.forEach(function (t, i) {
        t.style.setProperty('--_p', frac(vals[i]));
        t.setAttribute('aria-valuenow', vals[i]);
        t.setAttribute('aria-valuemin', range && i === 1 ? vals[0] + gap : min);
        t.setAttribute('aria-valuemax', range && i === 0 ? vals[1] - gap : max);
        t.setAttribute('aria-valuetext', fmt(vals[i]));
        var tip = t.querySelector('.pana-slider__tip'); if (tip) tip.textContent = fmt(vals[i]);
      });
      box.style.setProperty('--_s', range ? frac(vals[0]) : 0);
      box.style.setProperty('--_single', range ? 0 : 1);
      box.style.setProperty('--_e', frac(vals[vals.length - 1]));
      markEls.forEach(function (m) { var on = range ? m[1] >= vals[0] && m[1] <= vals[1] : m[1] <= vals[0]; if (on) m[0].setAttribute('data-filled', ''); else m[0].removeAttribute('data-filled'); });
      if (text) text.textContent = range ? fmt(vals[0]) + ' – ' + fmt(vals[1]) : fmt(vals[0]);
    }
    function value() { return range ? vals.slice() : vals[0]; }
    function fire(name) { el.dispatchEvent(new CustomEvent(name, { bubbles: true, detail: { value: value() } })); }
    function set(i, v, doSnap) { var n = clamp(doSnap === false ? v : snap(v), i); if (n === vals[i]) return false; vals[i] = n; render(); fire('pana-change'); return true; }
    function rtl() { return getComputedStyle(el).direction === 'rtl'; }
    function fromX(x) {
      var r = box.getBoundingClientRect(), f = (x - r.left - 10) / (r.width - 20);
      if (rtl()) f = 1 - f;
      return min + Math.max(0, Math.min(1, f)) * (max - min);
    }
    render();
    if (!disabled) {
      var drag = null;
      box.addEventListener('pointerdown', function (e) {
        if (e.button !== 0) return;
        var v = fromX(e.clientX), i = 0;
        var onThumb = e.target.closest('.pana-slider__thumb');
        if (onThumb) i = thumbs.indexOf(onThumb);
        else if (range) i = Math.abs(v - vals[0]) <= Math.abs(v - vals[1]) ? (v > vals[1] ? 1 : 0) : 1;
        e.preventDefault();
        thumbs[i].focus({ preventScroll: true });
        box.setPointerCapture(e.pointerId);
        drag = i;
        thumbs[i].setAttribute('data-pressed', '');
        if (!onThumb) set(i, v);
      });
      box.addEventListener('pointermove', function (e) { if (drag != null) set(drag, fromX(e.clientX)); });
      function up() { if (drag == null) return; thumbs[drag].removeAttribute('data-pressed'); drag = null; fire('pana-change-end'); }
      box.addEventListener('pointerup', up);
      box.addEventListener('pointercancel', up);
      thumbs.forEach(function (t, i) {
        t.addEventListener('keydown', function (e) {
          var up = rtl() ? 'ArrowLeft' : 'ArrowRight', dn = up === 'ArrowLeft' ? 'ArrowRight' : 'ArrowLeft';
          var v = vals[i], n;
          if (e.key === up || e.key === 'ArrowUp') n = v + step;
          else if (e.key === dn || e.key === 'ArrowDown') n = v - step;
          else if (e.key === 'PageUp') n = v + step * 10;
          else if (e.key === 'PageDown') n = v - step * 10;
          else if (e.key === 'Home') n = min;
          else if (e.key === 'End') n = max;
          else return;
          e.preventDefault();
          if (set(i, n, !(e.key === 'Home' || e.key === 'End'))) fire('pana-change-end');
        });
      });
    }
    var api = { value: value, set: function (v) { (Array.isArray(v) ? v : [v]).forEach(function (x, i) { vals[i] = x; }); render(); } };
    el._panaSlider = api;
    return api;
  }
  window.PanaSlider = { attach: attach };
  document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('.pana-slider').forEach(attach); });
})();
