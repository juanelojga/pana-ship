/*
 * Tooltip behavior. Needs tooltip.css.
 *
 *   PanaTooltip.init(root)                 attach to every [data-pana-tooltip] under root
 *   PanaTooltip.attach(trigger, text, opts) -> {show, hide, setText, isOpen, el}
 *     opts: {placement: 'above'|'below'|'start'|'end', delay: 200, hideDelay: 100}
 *
 * Behavior:
 *  - shows after 200ms of hover; a 100ms grace lets the pointer move onto the hint;
 *  - keyboard focus (:focus-visible) shows it at once;
 *  - pressing the trigger, Escape, or scrolling hides it;
 *  - on touch, a tap toggles it on triggers that do nothing else (an info icon);
 *  - it sits 4px from the trigger, flips to the other side when there is no
 *    room, and stays 8px inside the viewport.
 */
(function () {
  'use strict';

  var SHOW_DELAY = 200;
  var HIDE_DELAY = 100;
  var GAP = 4;
  var EDGE = 8;
  var uid = 0;
  var open = [];

  function isInteractive(node) {
    return node.matches('button, a[href], input, select, textarea, [role=button], [role=combobox], [tabindex]:not([tabindex="-1"])') &&
      !node.hasAttribute('data-pana-tooltip-focus');
  }

  function isShown(pop) {
    try { return pop.matches(':popover-open'); } catch (e) { return pop.hasAttribute('data-open'); }
  }

  // Place the hint next to the trigger, flipping sides when it does not fit.
  // Pill on one line, softer card radius once the text wraps.
  function markLines(pop) {
    pop.removeAttribute('data-multiline');
    var label = pop.firstElementChild || pop;
    var lh = parseFloat(getComputedStyle(label).lineHeight) || 20;
    if (label.getBoundingClientRect().height > lh * 1.5) pop.setAttribute('data-multiline', '');
  }

  function place(pop, trigger, placement) {
    markLines(pop);
    var t = trigger.getBoundingClientRect();
    var p = {width: pop.offsetWidth, height: pop.offsetHeight}; // unscaled by the enter animation
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var side = placement;
    var x, y;

    if (side === 'above' && t.top - GAP - p.height < EDGE) side = 'below';
    else if (side === 'below' && t.bottom + GAP + p.height > vh - EDGE && t.top - GAP - p.height >= EDGE) side = 'above';
    else if (side === 'start' && t.left - GAP - p.width < EDGE) side = 'end';
    else if (side === 'end' && t.right + GAP + p.width > vw - EDGE) side = 'start';

    if (side === 'above' || side === 'below') {
      x = t.left + t.width / 2 - p.width / 2;
      y = side === 'above' ? t.top - GAP - p.height : t.bottom + GAP;
    } else {
      x = side === 'start' ? t.left - GAP - p.width : t.right + GAP;
      y = t.top + t.height / 2 - p.height / 2;
    }
    x = Math.max(EDGE, Math.min(x, vw - p.width - EDGE));
    y = Math.max(EDGE, Math.min(y, vh - p.height - EDGE));

    pop.setAttribute('data-placement', side);
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
  }

  function attach(trigger, text, opts) {
    if (!trigger) return null;
    if (trigger._panaTooltip) return trigger._panaTooltip;
    opts = opts || {};
    var placement = opts.placement || trigger.getAttribute('data-placement') || 'above';
    var delay = opts.delay != null ? opts.delay : SHOW_DELAY;
    var hideDelay = opts.hideDelay > 0 ? opts.hideDelay : HIDE_DELAY;

    var id = 'pana-tooltip-' + (++uid);
    var pop = document.createElement('div');
    pop.className = 'pana-tooltip';
    pop.id = id;
    pop.setAttribute('role', 'tooltip');
    pop.setAttribute('popover', 'manual');
    pop.setAttribute('data-placement', placement);
    var label = document.createElement('span');
    label.className = 'pana-tooltip__text';
    label.textContent = text;
    pop.appendChild(label);
    document.body.appendChild(pop);

    // A trigger that is not focusable (an info icon) gets a tab stop and a name.
    if (!isInteractive(trigger)) {
      trigger.setAttribute('tabindex', '0');
      trigger.setAttribute('data-pana-tooltip-focus', '');
      if (!trigger.getAttribute('role')) trigger.setAttribute('role', 'img');
      if (!trigger.getAttribute('aria-label')) trigger.setAttribute('aria-label', text);
    }
    // Describe the trigger, unless its label already says the same thing.
    if (trigger.getAttribute('aria-label') !== text || !trigger.matches('button')) {
      var describedBy = trigger.getAttribute('aria-describedby');
      trigger.setAttribute('aria-describedby', (describedBy ? describedBy + ' ' : '') + id);
    }

    var showTimer = 0;
    var hideTimer = 0;
    var touch = false;
    var tapOpen = false;

    function clearTimers() {
      clearTimeout(showTimer);
      clearTimeout(hideTimer);
      showTimer = hideTimer = 0;
    }
    function show() {
      clearTimers();
      if (isShown(pop)) return;
      pop.showPopover();
      pop.setAttribute('data-open', '');
      place(pop, trigger, placement);
      if (open.indexOf(api) < 0) open.push(api);
    }
    function hide() {
      clearTimers();
      tapOpen = false;
      if (isShown(pop)) { try { pop.hidePopover(); } catch (e) {} }
      pop.removeAttribute('data-open');
      var i = open.indexOf(api);
      if (i >= 0) open.splice(i, 1);
    }
    function showSoon() { clearTimers(); showTimer = setTimeout(show, delay); }
    function hideSoon() { clearTimers(); hideTimer = setTimeout(hide, hideDelay); }

    trigger.addEventListener('pointerenter', function (e) {
      touch = e.pointerType === 'touch';
      if (!touch) showSoon();
    });
    trigger.addEventListener('pointerleave', function (e) {
      if (e.pointerType === 'touch') return;
      if (e.relatedTarget && pop.contains(e.relatedTarget)) return;
      hideSoon();
    });
    pop.addEventListener('pointerenter', function () { clearTimeout(hideTimer); });
    pop.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') hideSoon(); });

    trigger.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'touch') {
        touch = true;
        if (trigger.hasAttribute('data-pana-tooltip-focus')) {
          e.preventDefault();
          if (isShown(pop)) hide(); else { show(); tapOpen = true; }
        }
        return;
      }
      hide();
    });
    trigger.addEventListener('focusin', function () {
      var focusVisible = false;
      try { focusVisible = trigger.matches(':focus-visible'); } catch (e) {}
      if (focusVisible && !touch) show();
    });
    trigger.addEventListener('focusout', function (e) {
      if (!tapOpen && !(e.relatedTarget && pop.contains(e.relatedTarget))) hideSoon();
    });

    var api = {
      el: pop,
      trigger: trigger,
      show: show,
      hide: hide,
      isOpen: function () { return isShown(pop); },
      setText: function (t) { label.textContent = t; },
      tapOutside: function (target) {
        if (tapOpen && !trigger.contains(target) && !pop.contains(target)) hide();
      }
    };
    trigger._panaTooltip = api;
    return api;
  }

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && open.length) {
      open[open.length - 1].hide();
      e.stopPropagation();
    }
  }, true);
  document.addEventListener('pointerdown', function (e) {
    open.slice().forEach(function (t) { t.tapOutside(e.target); });
  }, true);
  window.addEventListener('scroll', function (e) {
    open.slice().forEach(function (t) { if (!t.el.contains(e.target)) t.hide(); });
  }, true);

  function init(root) {
    (root || document).querySelectorAll('[data-pana-tooltip]').forEach(function (t) {
      attach(t, t.getAttribute('data-pana-tooltip'));
    });
  }

  window.PanaTooltip = {attach: attach, init: init};
})();
