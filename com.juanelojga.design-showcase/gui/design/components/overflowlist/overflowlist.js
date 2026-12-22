/*
 * OverflowList behaviour. Measures each child once,
 * then on every container resize shows as many as fit (with room for the
 * indicator), capped by data-max-visible and floored by data-min-visible.
 * data-collapse-from="start" hides from the front and puts the indicator
 * first. data-max-rows wraps and hides from the end until the list fits in
 * that many rows. The indicator's text is data-label with {n} replaced.
 */
(function () {
  'use strict';
  function attach(el) {
    if (el._panaOverflow) return el._panaOverflow;
    var ind = el.querySelector(':scope > [data-overflow-indicator]');
    var items = Array.prototype.filter.call(el.children, function (c) { return c !== ind; });
    var maxV = el.dataset.maxVisible != null ? +el.dataset.maxVisible : Infinity;
    var minV = +(el.dataset.minVisible || 0);
    var fromStart = el.dataset.collapseFrom === 'start';
    var maxRows = +(el.dataset.maxRows || 0);
    if (maxRows) el.classList.add('pana-overflow-list--multi-row');
    var widths = null, last = '';
    function label(n) { if (ind) ind.textContent = (ind.dataset.label || '+{n}').replace('{n}', n); }
    function measure() {
      items.forEach(function (it) { it.removeAttribute('data-overflow-hidden'); });
      widths = items.map(function (it) { return it.getBoundingClientRect().width; });
    }
    function gap() { return parseFloat(getComputedStyle(el).columnGap) || 0; }
    function apply(hidden) {
      items.forEach(function (it, i) { if (hidden.indexOf(i) >= 0) it.setAttribute('data-overflow-hidden', ''); else it.removeAttribute('data-overflow-hidden'); });
      if (ind) {
        ind.hidden = hidden.length === 0;
        label(hidden.length);
        if (fromStart) el.insertBefore(ind, el.firstChild); else el.appendChild(ind);
        ind._hidden = hidden;
      }
      var key = hidden.join();
      if (key !== last) { last = key; el.dispatchEvent(new CustomEvent('pana-overflow-change', { bubbles: true, detail: { hidden: hidden } })); }
    }
    function rows() {
      var tops = [];
      Array.prototype.forEach.call(el.children, function (c) {
        if (c.hasAttribute('data-overflow-hidden') || c.hidden) return;
        var t = Math.round(c.offsetTop); if (tops.indexOf(t) < 0) tops.push(t);
      });
      return tops.length;
    }
    function layout() {
      var n = items.length, g = gap();
      if (maxRows) {
        var k = Math.min(n, maxV);
        for (; k >= minV; k--) {
          var h = []; for (var i = k; i < n; i++) h.push(i);
          apply(h);
          if (rows() <= maxRows) break;
        }
        return;
      }
      if (!widths) measure();
      // data-observe="parent": the budget is
      // the parent's content box, so the list can size to its clauses.
      var host = el.dataset.observe === 'parent' ? el.parentElement : el, hcs = getComputedStyle(host);
      var W = host.clientWidth - parseFloat(hcs.paddingLeft) - parseFloat(hcs.paddingRight);
      if (host !== el) W -= Array.prototype.reduce.call(host.children, function (a, c) { if (c === el) return a; var cs = getComputedStyle(c); return a + c.getBoundingClientRect().width + parseFloat(cs.marginLeft) + parseFloat(cs.marginRight); }, 0) + (parseFloat(hcs.columnGap) || 0) * (host.children.length - 1);
      var indW = 0;
      if (ind) { ind.hidden = false; label(n); indW = ind.getBoundingClientRect().width; }
      var best = minV;
      for (var c = Math.min(n, maxV); c >= minV; c--) {
        var idx = []; for (var j = 0; j < c; j++) idx.push(fromStart ? n - c + j : j);
        var tot = idx.reduce(function (a, i) { return a + widths[i]; }, 0) + Math.max(0, c - 1) * g;
        if (c < n) tot += (c ? g : 0) + indW;
        if (tot <= W + 0.5) { best = c; break; }
      }
      var hidden = [];
      for (var x = 0; x < n; x++) { var vis = fromStart ? x >= n - best : x < best; if (!vis) hidden.push(x); }
      apply(hidden);
    }
    if (ind && ind.hasAttribute('data-overflow-menu') && window.PanaMenu) {
      var menu = PanaMenu.attach(ind, [], function (v) {
        el.dispatchEvent(new CustomEvent('pana-overflow-select', { bubbles: true, detail: { value: v } }));
      });
      ind.addEventListener('pointerdown', function () {
        menu.setItems((ind._hidden || []).map(function (i) { return { label: items[i].textContent.trim(), value: i }; }));
      }, true);
      ind.addEventListener('keydown', function () {
        menu.setItems((ind._hidden || []).map(function (i) { return { label: items[i].textContent.trim(), value: i }; }));
      }, true);
    }
    layout();
    if (window.ResizeObserver) new ResizeObserver(function () { layout(); }).observe(el.dataset.observe === 'parent' ? el.parentElement : el);
    var api = { layout: function () { widths = null; layout(); } };
    el._panaOverflow = api;
    return api;
  }
  window.PanaOverflowList = { attach: attach };
  document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('.pana-overflow-list').forEach(attach); });
})();
