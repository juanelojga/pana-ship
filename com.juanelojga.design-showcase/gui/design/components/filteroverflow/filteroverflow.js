/*
 * FilterOverflow behaviour. Needs overflowlist.js, popover.css and (for
 * compact surfaces) bottomsheet.css/js. Click the [data-filter-overflow]
 * indicator: the hidden clauses move into a panel (popover below/end, 280px,
 * or a hug sheet on compact surfaces) and move back to their slots on close.
 */
(function () {
  'use strict';
  var uid = 0;
  function attach(trigger) {
    if (trigger._panaFO) return;
    trigger._panaFO = true;
    var row = trigger.closest('.pana-overflow-list');
    var n = ++uid;
    var pop = document.createElement('div');
    pop.className = 'pana-popover';
    pop.id = 'pana-fo-' + n;
    pop.setAttribute('popover', 'auto');
    pop.setAttribute('role', 'dialog');
    pop.style.width = '280px';
    document.body.appendChild(pop);
    var sheet = null, moved = [];
    function label() { var c = (trigger._hidden || []).length; return c + ' more ' + (c === 1 ? 'filter' : 'filters'); }
    function panel() { var p = document.createElement('div'); p.className = 'pana-filter-overflow__panel'; return p; }
    function take(p) {
      var kids = Array.prototype.filter.call(row.children, function (c) { return c.hasAttribute('data-overflow-hidden'); });
      moved = kids.map(function (k) {
        var mark = document.createComment('fo'); row.insertBefore(mark, k);
        var wrap = document.createElement('div'); wrap.appendChild(k); k.removeAttribute('data-overflow-hidden'); p.appendChild(wrap);
        // Keep portaled menus inside their owning popover or modal sheet.
        var controls = [k].concat(Array.from(k.querySelectorAll('button, [role="combobox"], [aria-controls]')));
        var layers = [];
        controls.forEach(function (control) {
          var api = control._panaMulti || control._panaSelector || control._panaPopover;
          if (!api || !api.el || p.contains(api.el)) return;
          api.close(false);
          layers.push({ api: api, parent: api.el.parentNode, next: api.el.nextSibling });
          p.appendChild(api.el);
        });
        return { el: k, mark: mark, layers: layers };
      });
    }
    function giveBack() {
      if (trigger.getAttribute('aria-expanded') !== 'true') return;
      moved.forEach(function (m) {
        m.layers.forEach(function (layer) {
          layer.api.close(false);
          layer.parent.insertBefore(layer.api.el, layer.next && layer.next.parentNode === layer.parent ? layer.next : null);
        });
        m.mark.parentNode.insertBefore(m.el, m.mark);
        m.mark.remove();
      });
      moved = [];
      trigger.setAttribute('aria-expanded', 'false');
      if (row._panaOverflow) row._panaOverflow.layout();
      trigger.dispatchEvent(new CustomEvent('pana-filter-overflow-close', { bubbles: true }));
    }
    trigger.setAttribute('aria-expanded', 'false');
    trigger.addEventListener('click', function () {
      if (trigger.getAttribute('aria-expanded') === 'true') {
        if (pop.matches(':popover-open')) pop.hidePopover();
        return;
      }
      var p = panel();
      take(p);
      trigger.setAttribute('aria-expanded', 'true');
      if (window.PanaSheet && PanaSheet.compact.matches) {
        if (!sheet) {
          sheet = document.createElement('dialog');
          sheet.className = 'pana-bottom-sheet';
          sheet.dataset.height = 'hug';
          sheet.innerHTML = '<div class="pana-bottom-sheet__panel"><div class="pana-bottom-sheet__handle" aria-hidden="true"></div><div class="pana-bottom-sheet__body"></div></div>';
          document.body.appendChild(sheet);
          sheet.addEventListener('pana-open-change', function (e) { if (!e.detail.open) giveBack(); });
        }
        sheet.setAttribute('aria-label', label());
        var body = sheet.querySelector('.pana-bottom-sheet__body'); body.innerHTML = ''; body.appendChild(p);
        PanaSheet.open(sheet, trigger);
        return;
      }
      pop.setAttribute('aria-label', label());
      pop.innerHTML = ''; pop.appendChild(p);
      pop.showPopover({ source: trigger });
      var r = trigger.getBoundingClientRect();
      pop.style.left = Math.max(8, Math.min(innerWidth - 288, r.right - 280)) + 'px';
      pop.style.top = (r.bottom + 4) + 'px';
      pop.dataset.side = 'below';
      var f = p.querySelector('button, input, select, [tabindex]'); if (f) f.focus();
    });
    pop.addEventListener('toggle', function (e) { if (e.newState === 'closed') giveBack(); });
    function sync() { var l = label(); trigger.setAttribute('aria-label', l); trigger.setAttribute('data-pana-tooltip', l); }
    row.addEventListener('pana-overflow-change', sync);
    sync();
  }
  window.PanaFilterOverflow = { attach: attach };
  document.addEventListener('DOMContentLoaded', function () { document.querySelectorAll('[data-filter-overflow]').forEach(attach); });
})();
