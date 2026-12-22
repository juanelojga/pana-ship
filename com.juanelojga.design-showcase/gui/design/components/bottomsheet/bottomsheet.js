/*
 * BottomSheet behaviour.
 *  - [data-sheet-open="id"] opens (showModal, or show() with data-scrim="false");
 *    [data-sheet-close] inside closes; Escape closes;
 *  - a tap on the scrim closes unless data-purpose="form";
 *  - modal sheets lock page scroll (iOS-safe) and restore it on close;
 *  - drag down from the grab bar or anywhere on the panel (the body only once
 *    its content is scrolled to the top): follows the finger, and on release
 *    closes when pulled past a quarter of the sheet (or flicked down), snaps
 *    to the nearest of data-snap points, else springs back. Inputs and
 *    [data-sheet-nodrag] never start a drag. Escape is the keyboard path;
 *  - the exit plays before the dialog closes; focus returns to the opener.
 * PanaSheet.open(el) / PanaSheet.close(el). Fires "pana-open-change".
 */
(function () {
  'use strict';
  var EXIT = 410;
  // Scroll lock for modal sheets: the page behind does not scroll or move,
  // including iOS Safari/WKWebView (body pinned with position:fixed, the
  // scroll offset restored on close). Counted, so stacked sheets nest.
  var locks = 0, saved = null;
  function lock() {
    if (locks++) return;
    var de = document.documentElement, b = document.body, y = window.scrollY, x = window.scrollX;
    saved = { y: y, x: x, html: de.getAttribute('style'), body: b.getAttribute('style') };
    var sw = window.innerWidth - de.clientWidth;
    de.style.overflow = 'hidden'; de.style.overscrollBehavior = 'none';
    b.style.overflow = 'hidden'; b.style.overscrollBehavior = 'none';
    b.style.position = 'fixed'; b.style.top = -y + 'px'; b.style.left = -x + 'px'; b.style.right = '0'; b.style.width = '100%';
    if (sw > 0) b.style.paddingRight = sw + 'px';
    de.setAttribute('data-pana-scroll-lock', '');
  }
  function unlock() {
    if (!locks || --locks) return;
    var de = document.documentElement, b = document.body, sv = saved; saved = null;
    if (sv.html == null) de.removeAttribute('style'); else de.setAttribute('style', sv.html);
    if (sv.body == null) b.removeAttribute('style'); else b.setAttribute('style', sv.body);
    de.removeAttribute('data-pana-scroll-lock');
    var sb = de.style.scrollBehavior; de.style.scrollBehavior = 'auto';
    window.scrollTo(sv.x, sv.y);
    de.style.scrollBehavior = sb;
  }
  var compact = matchMedia('(max-width: 480px)');
  var desktopDialogs = new WeakSet();

  function openDesktop(s, opener) {
    var panel = s.querySelector('.pana-bottom-sheet__panel');
    var body = panel && panel.querySelector('.pana-bottom-sheet__body');
    if (!body) return false;
    var header = panel.querySelector('.pana-bottom-sheet__header');
    var title = header && header.querySelector('.pana-bottom-sheet__title');
    var button = header && header.querySelector('.pana-bottom-sheet__close');
    var restore = [];

    function changeClasses(el, from, to) {
      var original = el.className;
      el.classList.remove.apply(el.classList, from);
      if (to) el.classList.add(to);
      restore.push(function () { el.className = original; });
    }
    function wrap(el, className) {
      var wrapper = document.createElement('div');
      wrapper.className = className;
      el.replaceWith(wrapper);
      wrapper.appendChild(el);
      restore.push(function () { wrapper.replaceWith(el); });
    }
    function move(el) {
      var placeholder = document.createComment('sheet slot');
      el.replaceWith(placeholder);
      s.appendChild(el);
      restore.push(function () { placeholder.replaceWith(el); });
    }

    changeClasses(s, ['pana-bottom-sheet'], 'pana-dialog');
    if (header) {
      changeClasses(header, ['pana-bottom-sheet__header'], 'pana-dialog__header');
      if (title) {
        changeClasses(title, ['pana-bottom-sheet__title'], 'pana-dialog__title');
        wrap(title, 'pana-dialog__titles');
      }
      if (button) {
        changeClasses(button, ['pana-bottom-sheet__close', 'pana-icon-button--round']);
        wrap(button, 'pana-dialog__actions');
      }
      move(header);
    }
    changeClasses(body, ['pana-bottom-sheet__body'], 'pana-dialog__content');
    move(body);
    panel.remove();
    desktopDialogs.add(s);
    s.addEventListener('pana-open-change', function onClose(event) {
      if (event.target !== s || event.detail.open !== false) return;
      s.removeEventListener('pana-open-change', onClose);
      restore.reverse().forEach(function (reset) { reset(); });
      s.prepend(panel);
      desktopDialogs.delete(s);
    }, true);
    PanaDialog.open(s, opener);
    return true;
  }

  function updateSidePanel(s) {
    s.toggleAttribute('data-sheet-side', s.dataset.scrim === 'false' && !compact.matches);
  }
  compact.addEventListener('change', function () {
    document.querySelectorAll('.pana-bottom-sheet[open][data-scrim="false"]').forEach(updateSidePanel);
  });

  function desktopPopover(s) {
    return s.getAttribute('data-desktop') === 'popover' && matchMedia('(hover: hover) and (pointer: fine)').matches;
  }
  function placePopover(s, opener, settled) {
    if (!desktopPopover(s) || !opener || !opener.getBoundingClientRect) return;
    var p = s.querySelector('.pana-bottom-sheet__panel');
    var r = opener.getBoundingClientRect();
    var h = settled && p ? p.offsetHeight : 240;
    var w = settled && p ? p.offsetWidth : 280;
    var top = innerHeight - r.bottom >= h + 12 ? r.bottom + 4 : Math.max(8, r.top - h - 4);
    s.style.setProperty('--_pop-top', Math.round(top) + 'px');
    s.style.setProperty('--_pop-left', Math.round(Math.max(8, Math.min(r.right - w, innerWidth - w - 8))) + 'px');
  }
  function watchPopover(s, p) {
    if (s._popoverRO) { s._popoverRO.disconnect(); s._popoverRO = null; }
    if (!desktopPopover(s) || !p || typeof ResizeObserver === 'undefined') return;
    s._popoverRO = new ResizeObserver(function () { placePopover(s, s._opener, true); });
    s._popoverRO.observe(p);
  }
  function unwatchPopover(s) {
    if (s._popoverRO) { s._popoverRO.disconnect(); s._popoverRO = null; }
  }
  function open(s, opener) {
    if (s.open || desktopDialogs.has(s)) return;
    if (!desktopPopover(s) && !compact.matches && s.dataset.scrim !== 'false' && window.PanaDialog && openDesktop(s, opener)) return;
    updateSidePanel(s);
    s._opener = opener || document.activeElement;
    s.removeAttribute('data-closing');
    s.style.removeProperty('--_drag');
    var p = s.querySelector('.pana-bottom-sheet__panel'); if (p) p.style.removeProperty('--_drag');
    placePopover(s, s._opener, false);
    if (s.dataset.scrim === 'false') s.show(); else { s.showModal(); if (!desktopPopover(s)) lock(); }
    if (desktopPopover(s)) {
      watchPopover(s, p);
      requestAnimationFrame(function () { requestAnimationFrame(function () { placePopover(s, s._opener, true); }); });
    }
    var b = s.querySelector('.pana-bottom-sheet__body');
    var f = s.querySelector('[autofocus]');
    if (f) f.focus(); else if (b) { b.tabIndex = -1; b.focus({ preventScroll: true }); }
    s.dispatchEvent(new CustomEvent('pana-open-change', { bubbles: true, detail: { open: true } }));
  }
  function close(s) {
    if (desktopDialogs.has(s)) { PanaDialog.close(s); return; }
    if (!s.open || s.hasAttribute('data-closing')) return;
    s.setAttribute('data-closing', '');
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    setTimeout(function () {
      var modal = s.dataset.scrim !== 'false';
      s.close();
      if (modal && !desktopPopover(s)) unlock();
      s.removeAttribute('data-closing');
      var p = s.querySelector('.pana-bottom-sheet__panel'); if (p) p.style.removeProperty('--_drag');
      unwatchPopover(s);
      if (document.documentElement.getAttribute('data-pana-input') === 'touch') { var ae = document.activeElement; if (ae && ae !== document.body && ae.blur) ae.blur(); } else if (s._opener && s._opener.focus) s._opener.focus();
      s.dispatchEvent(new CustomEvent('pana-open-change', { bubbles: true, detail: { open: false } }));
    }, reduce ? 10 : EXIT);
  }
  document.addEventListener('click', function (e) {
    var o = e.target.closest('[data-sheet-open]');
    if (o) { var s = document.getElementById(o.dataset.sheetOpen); if (s) open(s, o); return; }
    var c = e.target.closest('[data-sheet-close]');
    if (c) { var sc = c.closest('dialog'); if (sc && (desktopDialogs.has(sc) || sc.classList.contains('pana-bottom-sheet'))) close(sc); return; }
    if (e.target.classList && e.target.classList.contains('pana-bottom-sheet') && e.target.dataset.purpose !== 'form') close(e.target);
  });
  document.addEventListener('cancel', function (e) {
    if (e.target.classList && e.target.classList.contains('pana-bottom-sheet')) { e.preventDefault(); close(e.target); }
  }, true);
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape') return;
    var s = document.querySelector('.pana-bottom-sheet[open][data-scrim="false"]');
    if (s && s.contains(document.activeElement)) close(s);
  });
  // Swipe down to dismiss, from the grab bar or anywhere on the panel.
  // Touch uses touch events (so we can claim the gesture from native scroll);
  // mouse/pen use pointer events. On the body the sheet only moves once its
  // content is scrolled to the top, as on iOS: scroll first, then drag.
  var drag = null;
  function scroller(t, panel) {
    var b = t.closest && t.closest('.pana-bottom-sheet__body');
    return b && panel.contains(b) ? b : null;
  }
  function begin(t, y) {
    var p = t.closest && t.closest('.pana-bottom-sheet__panel'); if (!p) return;
    var s = p.closest('.pana-bottom-sheet'); if (!s || !s.open || s.hasAttribute('data-closing') || s.hasAttribute('data-sheet-side')) return;
    if (t.closest('input,textarea,select,[contenteditable],input[type=range],[data-sheet-nodrag]')) return;
    drag = { s: s, p: p, body: scroller(t, p), handle: !!t.closest('.pana-bottom-sheet__handle'),
      start: y, last: y, t0: performance.now(), on: false, moved: false,
      H: p.getBoundingClientRect().height - 48, form: s.dataset.purpose === 'form',
      base: parseFloat(p.style.getPropertyValue('--_drag')) || 0 };
  }
  function moveTo(y) {
    var d = drag; if (!d) return false;
    if (!d.on) {
      var dy0 = y - d.start;
      if (d.handle) { if (Math.abs(dy0) < 2) return false; }
      else {
        if (Math.abs(dy0) < 6) return false;
        // content scrolled, or dragging up: let it scroll; re-anchor so the
        // sheet takes over as soon as the content reaches the top
        if (dy0 < 0 || (d.body && d.body.scrollTop > 0)) { d.start = y; d.t0 = performance.now(); return false; }
      }
      d.on = true; d.moved = true; d.start = y; d.t0 = performance.now();
      d.s.setAttribute('data-dragging', '');
    }
    d.last = y;
    var dy = d.base + y - d.start;
    if (dy < 0) dy = dy / 4;            // rubber band above the top
    if (d.form && dy > 0) dy = Math.min(dy, 24) * 0.5;
    d.p.style.setProperty('--_drag', dy + 'px');
    return true;
  }
  function end() {
    var d = drag; drag = null; if (!d || !d.on) return;
    var s = d.s, p = d.p, base = d.base, H = d.H;
    s.removeAttribute('data-dragging');
    var dy = base + d.last - d.start, v = (d.last - d.start) / Math.max(1, performance.now() - d.t0);
    if (!d.form && (dy > H / 4 || v > 0.5)) {
      var snaps = (s.dataset.snap || '').split(',').filter(Boolean).map(function (x) {
        x = x.trim(); return H - (x.slice(-1) === '%' ? H * parseFloat(x) / 100 : parseFloat(x));
      });
      var smaller = snaps.filter(function (o) { return o > base + 1; }).sort(function (a, b) { return a - b; });
      if (smaller.length && dy < H - 48) { var near = smaller.reduce(function (a, o) { return Math.abs(o - dy) < Math.abs(a - dy) ? o : a; }); p.style.setProperty('--_drag', near + 'px'); return; }
      p.style.removeProperty('--_drag');
      close(s);
      return;
    }
    if (dy < base && base > 0) { p.style.setProperty('--_drag', '0px'); return; }
    p.style.setProperty('--_drag', base + 'px');
  }
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length === 1) begin(e.target, e.touches[0].clientY); else { end(); drag = null; }
  }, { passive: true });
  document.addEventListener('touchmove', function (e) {
    if (drag && e.touches.length === 1 && moveTo(e.touches[0].clientY)) { e.preventDefault(); return; }
    // Scroll lock: inside an open modal sheet only the sheet body may scroll,
    // and never past its ends (no chaining or rubber-banding the page on iOS).
    var s = document.querySelector('.pana-bottom-sheet[open]:not([data-scrim="false"])'); if (!s) return;
    var p = s.querySelector('.pana-bottom-sheet__panel');
    var b = p && scroller(e.target, p);
    if (!b || b.scrollHeight <= b.clientHeight) { if (e.cancelable) e.preventDefault(); }
  }, { passive: false });
  document.addEventListener('touchend', end);
  document.addEventListener('touchcancel', end);
  var suppressClick = false;
  document.addEventListener('pointerdown', function (e) {
    if (e.pointerType === 'touch' || e.button !== 0) return;
    begin(e.target, e.clientY); if (!drag) return;
    var d = drag, tgt = e.target;
    function mv(ev) { if (drag === d && moveTo(ev.clientY)) { ev.preventDefault(); try { tgt.setPointerCapture(e.pointerId); } catch (x) {} } }
    function up() {
      document.removeEventListener('pointermove', mv);
      document.removeEventListener('pointerup', up);
      document.removeEventListener('pointercancel', up);
      if (d.moved) suppressClick = true;
      if (drag === d) end();
      setTimeout(function () { suppressClick = false; }, 0);
    }
    document.addEventListener('pointermove', mv);
    document.addEventListener('pointerup', up);
    document.addEventListener('pointercancel', up);
  });
  document.addEventListener('click', function (e) { if (suppressClick) { suppressClick = false; e.preventDefault(); e.stopImmediatePropagation(); } }, true);
  window.PanaSheet = { open: open, close: close, compact: compact };
})();
