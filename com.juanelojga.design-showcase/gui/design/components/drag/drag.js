/* PanaDrag: pointer drag-and-drop between lists:
 *  - a press is promoted to a drag after 5px of travel (|dx|+|dy|), so taps
 *    and clicks on card controls still register;
 *  - presses on button / [role=menuitem] / [role=menu] are left to the control;
 *  - the dragged card is lifted out of flow (position:fixed, follows the
 *    pointer, ignores pointer events so hit-testing reads the lists below);
 *  - a placeholder the height of the card marks the landing slot;
 *  - the slot is the first remaining card whose vertical midpoint is below the
 *    pointer, measured with the dragged card removed;
 *  - body user-select is suppressed while dragging.
 * Also: Escape or pointercancel aborts, and the
 * scroll container auto-scrolls near its edges so a phone can reach
 * columns that are off screen.
 *
 * PanaDrag.attach({
 *   root,                       // element that receives pointerdown (delegation)
 *   itemSelector,               // e.g. '[data-kb-card]'
 *   getId(el) -> string,
 *   lists() -> [{id, el}],      // drop zones (hit-tested by bounding box)
 *   itemsIn(listId) -> [el],    // current item elements in a list, in order
 *   onDrop(id, {list, index}),  // commit; index is among the remaining items
 *   floatingClass, ghostClass,  // CSS hooks, default pana-drag-floating / pana-drag-ghost (drag.css)
 *   scroller,                   // optional element to auto-scroll
 *   threshold                   // default 5
 * }) -> {destroy, isDragging}
 */
(function () {
  'use strict';
  var IGNORE = 'button, [role="menuitem"], [role="menu"], a[href], input, select, textarea';
  function attach(o) {
    var threshold = o.threshold != null ? o.threshold : 5;
    var drag = null, pending = null;

    function computeTarget(px, py, draggedId) {
      var lists = o.lists();
      for (var k = 0; k < lists.length; k++) {
        var r = lists[k].el.getBoundingClientRect();
        if (px < r.left || px > r.right || py < r.top || py > r.bottom) continue;
        var els = o.itemsIn(lists[k].id).filter(function (e) { return o.getId(e) !== draggedId; });
        var index = els.length;
        for (var i = 0; i < els.length; i++) {
          var cr = els[i].getBoundingClientRect();
          if (py < cr.top + cr.height / 2) { index = i; break; }
        }
        return {list: lists[k].id, index: index};
      }
      return null;
    }

    function placeGhost(target) {
      var g = drag.ghost;
      if (!target) {
        if (g.parentNode) g.parentNode.removeChild(g);
        drag.ghostAt = null;
        return;
      }
      var key = target.list + ':' + target.index;
      if (drag.ghostAt === key) return;
      drag.ghostAt = key;
      var els = o.itemsIn(target.list).filter(function (e) { return o.getId(e) !== drag.id; });
      var before = els[target.index];
      var host = o.ghostHost ? o.ghostHost(target.list) : (els[0] ? els[0].parentNode : null);
      if (!host) return;
      if (before) host.insertBefore(g, before); else host.appendChild(g);
    }

    function autoScroll(px) {
      var s = o.scroller; if (!s) return;
      var r = s.getBoundingClientRect(), edge = Math.min(48, r.width / 6), v = 0;
      if (px < r.left + edge) v = -Math.ceil((r.left + edge - px) / 4);
      else if (px > r.right - edge) v = Math.ceil((px - (r.right - edge)) / 4);
      drag.scrollV = v;
      if (v && !drag.raf) {
        var step = function () {
          if (!drag || !drag.scrollV) { if (drag) drag.raf = 0; return; }
          s.scrollLeft += drag.scrollV;
          update(drag.px, drag.py);
          drag.raf = requestAnimationFrame(step);
        };
        drag.raf = requestAnimationFrame(step);
      }
    }

    function update(px, py) {
      drag.px = px; drag.py = py;
      drag.floating.style.transform = 'translate(' + (px - drag.offsetX) + 'px,' + (py - drag.offsetY) + 'px)';
      drag.target = computeTarget(px, py, drag.id);
      placeGhost(drag.target);
      if (o.onMove) o.onMove(drag.id, drag.target);
    }

    function start(ev) {
      var p = pending; pending = null;
      var el = p.el, rect = el.getBoundingClientRect();
      var f = o.renderFloating ? o.renderFloating(el) : el.cloneNode(true);
      f.classList.add(o.floatingClass || 'pana-drag-floating');
      f.style.width = rect.width + 'px';
      f.removeAttribute('id');
      f.setAttribute('aria-hidden', 'true');
      document.body.appendChild(f);
      var g = document.createElement('div');
      g.className = o.ghostClass || 'pana-drag-ghost';
      g.style.height = rect.height + 'px';
      g.setAttribute('aria-hidden', 'true');
      drag = {id: p.id, el: el, floating: f, ghost: g, offsetX: p.startX - rect.left, offsetY: p.startY - rect.top, target: null, ghostAt: null, prevSelect: document.body.style.userSelect};
      el.style.display = 'none'; // the card leaves its list while it is lifted
      el.setAttribute('data-pana-dragging', '');
      document.body.style.userSelect = 'none';
      document.documentElement.classList.add('pana-is-dragging');
      if (o.onStart) o.onStart(p.id);
      update(ev.clientX, ev.clientY);
    }

    function finish(commit) {
      if (!drag) return;
      var d = drag; drag = null;
      if (d.raf) cancelAnimationFrame(d.raf);
      d.floating.remove();
      d.ghost.remove();
      d.el.style.display = '';
      d.el.removeAttribute('data-pana-dragging');
      document.body.style.userSelect = d.prevSelect;
      document.documentElement.classList.remove('pana-is-dragging');
      // Swallow the click that follows a drag release so card handlers do not fire.
      var swallow = function (e) { e.stopPropagation(); e.preventDefault(); };
      addEventListener('click', swallow, true);
      setTimeout(function () { removeEventListener('click', swallow, true); }, 0);
      if (commit && d.target) o.onDrop(d.id, d.target);
      else if (o.onCancel) o.onCancel(d.id);
    }

    function onMove(ev) {
      if (pending && ev.pointerId === pending.pointerId) {
        if (Math.abs(ev.clientX - pending.startX) + Math.abs(ev.clientY - pending.startY) < threshold) return;
        start(ev);
      }
      if (drag) {
        ev.preventDefault();
        update(ev.clientX, ev.clientY);
        autoScroll(ev.clientX);
      }
    }
    function teardown() {
      removeEventListener('pointermove', onMove);
      removeEventListener('pointerup', onUp);
      removeEventListener('pointercancel', onCancel);
      removeEventListener('keydown', onKey, true);
    }
    function onUp() { teardown(); pending = null; finish(true); }
    function onCancel() { teardown(); pending = null; finish(false); }
    function onKey(e) {
      if (e.key === 'Escape' && drag) {
        e.preventDefault();
        e.stopPropagation();
        onCancel();
      }
    }

    function onDown(e) {
      if (e.button !== 0 || drag) return;
      if (e.target.closest(IGNORE)) return;
      var el = e.target.closest(o.itemSelector);
      if (!el || !o.root.contains(el)) return;
      pending = {el: el, id: o.getId(el), startX: e.clientX, startY: e.clientY, pointerId: e.pointerId};
      addEventListener('pointermove', onMove, {passive: false});
      addEventListener('pointerup', onUp);
      addEventListener('pointercancel', onCancel);
      addEventListener('keydown', onKey, true);
    }
    o.root.addEventListener('pointerdown', onDown);
    return {
      destroy: function () { o.root.removeEventListener('pointerdown', onDown); teardown(); finish(false); },
      isDragging: function () { return !!drag; }
    };
  }
  window.PanaDrag = {attach: attach};
})();
