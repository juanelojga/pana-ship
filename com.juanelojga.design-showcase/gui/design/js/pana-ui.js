/* PanaUI compatibility API. Load pana-base.js and the Dropdown, Selector,
 * and Tooltip component scripts before calling it (see ../README.md).
 * Theme, press feedback, and toolbar helpers remain local.
 */
(function () {
  'use strict';
  /* ---------------- Theme ---------------- */
  function initTheme() {
    var t = new URLSearchParams(location.search).get('theme');
    if (t !== 'light' && t !== 'dark') t = matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    document.documentElement.dataset.theme = t;
  }
  function toggleTheme() {
    var e = document.documentElement;
    e.dataset.theme = e.dataset.theme === 'dark' ? 'light' : 'dark';
    return e.dataset.theme;
  }

  /* ---------------- Press feedback (coarse pointers) ---------------- */
  var PRESS_ONSET_MS = 150, PRESS_SLOP_PX = 10, PRESS_FLASH_MS = 100, PRESS_FADE_MS = 150;
  function installPress() {
    if (installPress.done) return; installPress.done = true;
    var cur = null;
    function coarse(e) { return e.pointerType === 'touch' || matchMedia('(pointer: coarse)').matches; }
    function scroller(n) {
      for (; n && n !== document.body; n = n.parentElement) {
        var s = getComputedStyle(n);
        if (/(auto|scroll)/.test(s.overflowX + s.overflowY) && (n.scrollWidth > n.clientWidth || n.scrollHeight > n.clientHeight)) return true;
      }
      return false;
    }
    function paint(t, v) { if (v) t.setAttribute('data-pana-ds-press', v); else t.removeAttribute('data-pana-ds-press'); }
    function end(fade) {
      if (!cur) return; var c = cur; cur = null; clearTimeout(c.onset);
      if (!fade) { paint(c.t, null); return; }
      if (!c.on) { paint(c.t, 'on'); setTimeout(function () { paint(c.t, 'fading'); setTimeout(function () { if (c.t.getAttribute('data-pana-ds-press') === 'fading') paint(c.t, null); }, PRESS_FADE_MS); }, PRESS_FLASH_MS); return; }
      paint(c.t, 'fading');
      setTimeout(function () { if (c.t.getAttribute('data-pana-ds-press') === 'fading') paint(c.t, null); }, PRESS_FADE_MS);
    }
    document.addEventListener('pointerdown', function (e) {
      if (!coarse(e) || e.button !== 0) return;
      var t = e.target.closest && e.target.closest('[data-pana-ds-pressable]');
      if (!t || t.matches(':disabled,[aria-disabled="true"]') || t.closest('[role=menu],[role=listbox]')) return;
      end(false);
      cur = {t: t, x: e.clientX, y: e.clientY, on: false};
      var c = cur;
      if (scroller(t)) c.onset = setTimeout(function () { c.on = true; paint(t, 'on'); }, PRESS_ONSET_MS);
      else { c.on = true; paint(t, 'on'); }
    }, true);
    document.addEventListener('pointermove', function (e) {
      if (cur && Math.hypot(e.clientX - cur.x, e.clientY - cur.y) > PRESS_SLOP_PX) end(false);
    }, true);
    document.addEventListener('pointerup', function () { end(true); }, true);
    document.addEventListener('pointercancel', function () { end(false); }, true);
    addEventListener('scroll', function () { end(false); }, true);
  }

  // Compatibility entry points; behavior lives in the individual components.
  function tooltip(trigger, text, opts) {
    if (!trigger) return trigger;
    return trigger._panaTip = PanaTooltip.attach(trigger, text, opts);
  }
  function menu(trigger, items, onSelect) {
    return PanaMenu.attach(trigger, items || [], onSelect, {legacyUI: true});
  }
  function selector(combobox, options, value, onChange) {
    return combobox._panaSel = PanaSelector.attach(combobox, options, value, onChange, {legacyUI: true});
  }

  /* ---------------- Toolbar roving tabindex ---------------- */
  var TOOLBAR_ITEMS = 'button, input, a[href], [tabindex]', TOOLBAR_BOUNDARY = '[role="toolbar"], [popover]';
  function toolbar(tb) {
    if (tb._panaToolbar) return; tb._panaToolbar = true;
    var vertical = tb.getAttribute('aria-orientation') === 'vertical';
    function items() {
      return Array.prototype.filter.call(tb.querySelectorAll(TOOLBAR_ITEMS), function (e) {
        return e.closest(TOOLBAR_BOUNDARY) === tb && e.offsetParent !== null && !e.hasAttribute('data-pana-tooltip-focus');
      });
    }
    function setStop(stop) { items().forEach(function (e) { e.setAttribute('tabindex', e === stop ? '0' : '-1'); }); }
    var its = items(), en = its.filter(function (e) { return e.getAttribute('aria-disabled') !== 'true' && !e.disabled; });
    setStop((en.length ? en : its)[0]);
    tb.addEventListener('focusin', function (e) { var i = items(); if (i.indexOf(e.target) >= 0) setStop(e.target); });
    tb.addEventListener('keydown', function (e) {
      var next = vertical ? 'ArrowDown' : 'ArrowRight', prev = vertical ? 'ArrowUp' : 'ArrowLeft';
      if ([next, prev, 'Home', 'End'].indexOf(e.key) < 0) return;
      var i = items(), k = i.indexOf(document.activeElement); if (k < 0) return;
      if (document.activeElement.getAttribute('aria-expanded') === 'true') return;
      e.preventDefault();
      var j = e.key === 'Home' ? 0 : e.key === 'End' ? i.length - 1 : (k + (e.key === next ? 1 : -1) + i.length) % i.length;
      i[j].focus();
    });
  }

  /* ---------------- Auto-init from markup ---------------- */
  function isIconButton(b) { return b.matches('button.pana-button[aria-label]') && !b.textContent.trim(); }
  function init(root) {
    root = root || document;
    installPress();
    if (root.matches && root.matches('[role=toolbar]')) toolbar(root);
    root.querySelectorAll('[role=toolbar]').forEach(toolbar);
    root.querySelectorAll('[data-pana-tooltip]').forEach(function (t) { tooltip(t, t.getAttribute('data-pana-tooltip')); });
    root.querySelectorAll('button.pana-button[aria-label]').forEach(function (b) { if (isIconButton(b)) tooltip(b, b.getAttribute('aria-label')); });
    root.querySelectorAll('[data-pana-menu]').forEach(function (t) {
      var items = JSON.parse(t.getAttribute('data-pana-menu'));
      menu(t, items);
    });
    root.querySelectorAll('[role=combobox][data-pana-options]').forEach(function (c) {
      var opts = JSON.parse(c.getAttribute('data-pana-options'));
      var txt = c.textContent.trim(), v = null;
      opts.forEach(function (o) { if (o.label === txt) v = o.value; });
      selector(c, opts, v);
    });
  }
  window.PanaUI = {init: init, initTheme: initTheme, toggleTheme: toggleTheme, tooltip: tooltip, menu: menu, selector: selector, installPress: installPress, toolbar: toolbar};
})();
