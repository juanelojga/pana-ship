/* Popover: a button with aria-controls="<id>" toggles the .pana-popover with
   that id (popover="auto", so Escape and a click outside close it). Places it
   by data-placement (below|above|start|end) and data-alignment
   (start|center|end) with a 4px gap, flipping when it does not fit; moves
   focus to the first control inside (or the surface) and back to the trigger
   on close. Adds a visually hidden "Close popover" button unless
   data-close-button="false". Fires "pana-open-change" {detail:{isOpen}}.
   PanaPopover.attach(trigger) or automatic on [aria-controls] triggers. */
(function () {
  var GAP = 4, EDGE = 8;
  var FOCUSABLE = 'button:not([disabled]), [href], input:not([disabled]), select, textarea, [tabindex]:not([tabindex="-1"])';

  function isOpen(pop) {
    try { return pop.matches(':popover-open'); } catch (e) { return false; }
  }

  function place(pop, trigger) {
    var t = trigger.getBoundingClientRect();
    var w = pop.offsetWidth, h = pop.offsetHeight;
    var vw = window.innerWidth, vh = window.innerHeight;
    var rtl = getComputedStyle(pop).direction === 'rtl';
    var side = pop.dataset.placement || 'below';
    var align = pop.dataset.alignment || 'start';
    var phys = side === 'start' ? (rtl ? 'right' : 'left') : side === 'end' ? (rtl ? 'left' : 'right') : side;
    var fits = {
      below: t.bottom + GAP + h <= vh - EDGE, above: t.top - GAP - h >= EDGE,
      right: t.right + GAP + w <= vw - EDGE, left: t.left - GAP - w >= EDGE
    };
    var flip = { below: 'above', above: 'below', left: 'right', right: 'left' };
    if (!fits[phys] && fits[flip[phys]]) phys = flip[phys];
    var x, y;
    if (phys === 'below' || phys === 'above') {
      y = phys === 'below' ? t.bottom + GAP : t.top - GAP - h;
      var startX = rtl ? t.right - w : t.left, endX = rtl ? t.left : t.right - w;
      x = align === 'center' ? t.left + (t.width - w) / 2 : align === 'end' ? endX : startX;
      x = Math.max(EDGE, Math.min(x, vw - w - EDGE));
    } else {
      x = phys === 'right' ? t.right + GAP : t.left - GAP - w;
      y = align === 'center' ? t.top + (t.height - h) / 2 : align === 'end' ? t.bottom - h : t.top;
      y = Math.max(EDGE, Math.min(y, vh - h - EDGE));
    }
    var logical = phys === 'below' || phys === 'above' ? phys
      : ((phys === 'left') !== rtl ? 'start' : 'end');
    pop.setAttribute('data-side', logical);
    pop.style.left = x + 'px';
    pop.style.top = y + 'px';
  }

  function attach(trigger) {
    if (trigger._panaPopover) return trigger._panaPopover;
    var pop = document.getElementById(trigger.getAttribute('aria-controls'));
    if (!pop || !pop.classList.contains('pana-popover')) return null;
    if (!pop.hasAttribute('popover')) pop.setAttribute('popover', 'auto');
    if (!pop.hasAttribute('tabindex')) pop.tabIndex = -1;
    trigger.setAttribute('aria-expanded', 'false');
    var api = {
      open: function () {
        if (isOpen(pop)) return;
        pop.showPopover({ source: trigger });
        place(pop, trigger);
        if (pop.dataset.autofocus !== 'false') {
          var first = Array.prototype.find.call(pop.querySelectorAll(FOCUSABLE), function (el) {
            return !el.classList.contains('pana-popover__close');
          });
          (first || pop).focus({ preventScroll: true });
        }
      },
      close: function () { if (isOpen(pop)) pop.hidePopover(); },
      isOpen: function () { return isOpen(pop); },
      el: pop
    };
    if (pop.dataset.closeButton !== 'false' && !pop.querySelector('.pana-popover__close')) {
      var c = document.createElement('button');
      c.type = 'button';
      c.className = 'pana-button pana-button--secondary pana-popover__close';
      c.textContent = pop.dataset.closeLabel || 'Close popover';
      c.addEventListener('click', function () { api.close(); });
      pop.appendChild(c);
    }
    var wasOpen = false;
    pop.addEventListener('toggle', function (e) {
      var open = e.newState === 'open';
      trigger.setAttribute('aria-expanded', String(open));
      if (!open && (pop.contains(document.activeElement) || document.activeElement === document.body)) {
        trigger.focus({ preventScroll: true });
      }
      trigger.dispatchEvent(new CustomEvent('pana-open-change', { bubbles: true, detail: { isOpen: open } }));
    });
    trigger.addEventListener('pointerdown', function () { wasOpen = isOpen(pop); });
    trigger.addEventListener('click', function () {
      if (trigger.getAttribute('aria-disabled') === 'true') return;
      if (wasOpen || isOpen(pop)) { wasOpen = false; api.close(); } else api.open();
    });
    window.addEventListener('resize', function () { if (isOpen(pop)) place(pop, trigger); });
    window.addEventListener('scroll', function () { if (isOpen(pop)) place(pop, trigger); }, true);
    trigger._panaPopover = api;
    return api;
  }

  window.PanaPopover = { attach: attach, place: place };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[aria-controls]').forEach(function (t) {
      var p = document.getElementById(t.getAttribute('aria-controls'));
      if (p && p.classList.contains('pana-popover')) attach(t);
    });
  });
})();
