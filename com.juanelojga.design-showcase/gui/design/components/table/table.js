/*
 * Table behaviour. Needs table.css, icon.css and checkbox.css.
 *
 *   PanaTable.attach(table) or automatic on table[data-pana-table].
 *
 * Column widths: th[data-width] is "Nfr" (proportional) or "Npx" (pixel);
 *   unset means 1fr. Laid out to pixels and kept in step with the container.
 * data-resizable on the table: a role="separator" handle on each header.
 *   A proportional column trades width with the next one; a pixel column
 *   resizes alone; the last column takes the remainder. Min width: pixel
 *   columns their own width, proportional ones data-min-width or 120.
 *   Arrow keys step 10px (Shift 50), Home jumps to the minimum.
 *   Fires "pana-column-resize-end" with {detail: {widths: {key: px}}}.
 * th[data-sortable]: a sort button; click cycles ascending, descending.
 *   Fires "pana-sort" with {detail: {key, direction}}; sorts the rows itself
 *   unless the event is cancelled (td[data-sort-value] overrides the text).
 * tr[data-group] in the body is a group header row (one spanning cell): it
 *   gets no checkbox and is skipped by sorting and selection.
 * data-selectable on the table: a 36px checkbox column (data-select-width overrides), header select-all
 *   with mixed state, aria-selected on rows. Fires "pana-selection-change"
 *   with {detail: {keys}} (tr[data-key], else the row index).
 */
(function () {
  'use strict';
  var STEP = 10, BIG_STEP = 50;
  var ICONS = {
    none: '<path d="M11.0001 8L19.0001 8.00006" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M11.0001 12H16.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M11.0001 16H14.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M11.0001 4H21.0001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M5.5 21V3M5.5 21C4.79977 21 3.49153 19.0057 3 18.5M5.5 21C6.20023 21 7.50847 19.0057 8 18.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    ascending: '<path d="M12 5.5V19" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 11C18 11 13.5811 5.00001 12 5C10.4188 4.99999 6 11 6 11" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    descending: '<path d="M12 18.502V5.00195" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 13.002C18 13.002 13.5811 19.0019 12 19.002C10.4188 19.002 6 13.002 6 13.002" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>'
  };
  function icon(dir) {
    return '<svg class="pana-icon pana-icon--xsm ' + (dir === 'none' ? 'pana-icon--secondary' : 'pana-icon--accent') +
      '" viewBox="0 0 24 24" fill="none" aria-hidden="true">' + ICONS[dir] + '</svg>';
  }
  function spec(th) {
    var w = (th.dataset.width || '1fr').trim();
    var m = /^([\d.]+)(fr|px)$/.exec(w);
    return m ? { type: m[2] === 'px' ? 'pixel' : 'proportional', value: +m[1] } : { type: 'proportional', value: 1 };
  }
  function minWidth(th) {
    var s = spec(th);
    if (th.dataset.minWidth) return +th.dataset.minWidth;
    return s.type === 'pixel' ? s.value : 120;
  }

  function attach(table) {
    if (table._panaTable) return table._panaTable;
    var scroll = table.parentElement;
    if (!scroll.classList.contains('pana-table-scroll')) {
      scroll = document.createElement('div');
      scroll.className = 'pana-table-scroll';
      table.before(scroll);
      scroll.appendChild(table);
    }
    scroll.setAttribute('role', 'region');
    if (!scroll.hasAttribute('aria-label') && !scroll.hasAttribute('aria-labelledby')) {
      scroll.setAttribute('aria-label', table.getAttribute('aria-label') ||
        (table.caption && table.caption.textContent.trim()) || 'Table');
    }
    function updateScrollFocus() {
      scroll.tabIndex = scroll.scrollWidth > scroll.clientWidth ? 0 : -1;
    }
    var headRow = table.tHead.rows[0];
    var selectable = table.hasAttribute('data-selectable');
    var resizable = table.hasAttribute('data-resizable');
    var overrides = {};

    // Selection column
    if (selectable) {
      var th0 = document.createElement('th');
      th0.className = 'pana-table__select';
      th0.scope = 'col';
      th0.dataset.width = table.getAttribute('data-select-width') || '36px';
      th0.dataset.fixed = '';
      th0.innerHTML = '<input type="checkbox" class="pana-checkbox pana-checkbox--sm pana-table__checkbox" aria-label="Select all rows">';
      headRow.insertBefore(th0, headRow.firstChild);
      Array.prototype.forEach.call(table.tBodies[0].rows, function (tr, i) {
        if (tr.hasAttribute('data-group')) { if (tr.cells[0]) tr.cells[0].colSpan += 1; return; }
        var td = document.createElement('td');
        td.className = 'pana-table__select';
        var name = tr.cells[0] ? tr.cells[0].textContent.trim() : 'row ' + (i + 1);
        td.innerHTML = '<input type="checkbox" class="pana-checkbox pana-checkbox--sm pana-table__checkbox" aria-label="Select ' + name.replace(/"/g, '&quot;') + '">';
        tr.insertBefore(td, tr.firstChild);
        if (tr.getAttribute('aria-selected') === 'true') td.firstChild.checked = true;
      });
      table.setAttribute('aria-multiselectable', 'true');
    }
    var ths = Array.prototype.slice.call(headRow.cells);
    function key(th, i) { return th.dataset.key || th.textContent.trim() || String(i); }

    // Width layout: pixel columns fixed, proportional share the rest
    function containerWidth() {
      var cs = getComputedStyle(scroll);
      return scroll.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight);
    }
    function layout() {
      var total = containerWidth();
      var px = 0, fr = 0;
      ths.forEach(function (th, i) {
        var k = key(th, i);
        if (th.hidden) return;
        if (overrides[k] != null) px += overrides[k];
        else { var s = spec(th); if (s.type === 'pixel') px += s.value; else fr += s.value; }
      });
      // Column shares are percentages under a table min-width, so the
      // shares keep their ratio: the free space never drops below what the
      // tightest floor needs at its share (240 at 2fr + 180 at 1fr -> 540).
      var floor = 0;
      ths.forEach(function (th, i) {
        var s = spec(th);
        if (!th.hidden && overrides[key(th, i)] == null && s.type === 'proportional' && s.value > 0) floor = Math.max(floor, minWidth(th) * fr / s.value);
      });
      var free = Math.max(0, total - px, floor);
      ths.forEach(function (th, i) {
        var k = key(th, i), s = spec(th);
        var w = overrides[k] != null ? overrides[k] : s.type === 'pixel' ? s.value : free * s.value / (fr || 1);
        if (overrides[k] == null && s.type === 'proportional') w = Math.max(w, minWidth(th));
        th.style.width = w + 'px';
      });
      var sum = ths.reduce(function (a, th) { return th.hidden ? a : a + parseFloat(th.style.width || 0); }, 0);
      table.style.width = Math.max(sum, total) + 'px';
      updateScrollFocus();
    }
    layout();
    if (window.ResizeObserver) new ResizeObserver(layout).observe(scroll);

    // Sorting
    ths.forEach(function (th, i) {
      if (!th.hasAttribute('data-sortable')) return;
      var label = th.innerHTML;
      th.innerHTML = '<button type="button" class="pana-table__sort"><span>' + label + '</span><span class="pana-table__sort-icon">' +
        icon(th.getAttribute('aria-sort') || 'none') + '</span></button>';
      th.firstChild.addEventListener('click', function () {
        var dir = th.getAttribute('aria-sort') === 'ascending' ? 'descending' : 'ascending';
        ths.forEach(function (o) {
          if (o !== th && o.hasAttribute('data-sortable')) {
            o.removeAttribute('aria-sort');
            o.querySelector('.pana-table__sort-icon').innerHTML = icon('none');
          }
        });
        th.setAttribute('aria-sort', dir);
        th.querySelector('.pana-table__sort-icon').innerHTML = icon(dir);
        var ev = new CustomEvent('pana-sort', { bubbles: true, cancelable: true, detail: { key: key(th, i), direction: dir } });
        if (!table.dispatchEvent(ev)) return;
        var body = table.tBodies[0];
        var rows = Array.prototype.slice.call(body.rows).filter(function (r) { return !r.hasAttribute('data-group'); });
        var ci = th.cellIndex;
        function val(tr) { var c = tr.cells[ci]; return c.dataset.sortValue != null ? c.dataset.sortValue : c.textContent.trim(); }
        rows.sort(function (a, b) {
          var x = val(a), y = val(b), nx = parseFloat(x), ny = parseFloat(y);
          var r = (!isNaN(nx) && !isNaN(ny) && String(nx) === x && String(ny) === y) ? nx - ny : x.localeCompare(y);
          return dir === 'ascending' ? r : -r;
        });
        rows.forEach(function (r) { body.appendChild(r); });
      });
    });

    // Selection behaviour
    function syncSelection(fire) {
      var boxes = Array.prototype.slice.call(table.tBodies[0].querySelectorAll('td.pana-table__select .pana-table__checkbox'));
      var on = boxes.filter(function (b) { return b.checked; });
      var all = headRow.querySelector('.pana-table__checkbox');
      all.checked = on.length > 0 && on.length === boxes.length;
      all.indeterminate = on.length > 0 && on.length < boxes.length;
      boxes.forEach(function (b) {
        var tr = b.closest('tr');
        if (b.checked) tr.setAttribute('aria-selected', 'true'); else tr.removeAttribute('aria-selected');
      });
      if (fire) table.dispatchEvent(new CustomEvent('pana-selection-change', { bubbles: true, detail: {
        keys: on.map(function (b) { var tr = b.closest('tr'); return tr.dataset.key || String(tr.sectionRowIndex); }) } }));
    }
    if (selectable) {
      table.addEventListener('change', function (e) {
        if (!e.target.classList.contains('pana-table__checkbox')) return;
        if (e.target.closest('thead')) {
          var v = e.target.checked;
          table.tBodies[0].querySelectorAll('.pana-table__checkbox').forEach(function (b) { b.checked = v; });
        }
        syncSelection(true);
      });
      syncSelection(false);
    }

    // Column resize
    if (resizable) {
      table.classList.add('pana-table--resizable');
      var resizables = ths.filter(function (th) { return !th.hasAttribute('data-fixed'); });
      resizables.forEach(function (th, ri) {
        var isLast = ri === resizables.length - 1;
        if (isLast && spec(th).type === 'proportional') return;
        var neighbor = spec(th).type === 'proportional' && !isLast ? resizables[ri + 1] : null;
        var h = document.createElement('div');
        h.className = 'pana-table__resize';
        h.setAttribute('role', 'separator');
        h.setAttribute('aria-orientation', 'vertical');
        h.setAttribute('aria-label', 'Resize ' + th.textContent.trim() + ' column');
        h.tabIndex = 0;
        th.appendChild(h);
        function aria() {
          var w = Math.round(th.getBoundingClientRect().width);
          h.setAttribute('aria-valuenow', w);
          h.setAttribute('aria-valuemin', Math.min(minWidth(th), w));
          h.setAttribute('aria-valuemax', Math.max(w, Math.round(containerWidth())));
          h.setAttribute('aria-valuetext', w + ' pixels');
        }
        var drag = null;
        function snapshot() {
          return {
            widths: ths.map(function (t) { return t.getBoundingClientRect().width; }),
            total: table.getBoundingClientRect().width
          };
        }
        function apply(s, delta) {
          var w = s.widths.slice(), self = ths.indexOf(th), last = ths.length - 1;
          if (neighbor) {
            var n = ths.indexOf(neighbor);
            var d = Math.max(minWidth(th) - w[self], Math.min(delta, w[n] - minWidth(neighbor)));
            w[n] -= d; w[self] += d;
          } else {
            w[self] = Math.max(minWidth(th), w[self] + delta);
          }
          if (self !== last) {
            var others = w.reduce(function (a, x, i) { return i === last ? a : a + x; }, 0);
            w[last] = Math.max(minWidth(ths[last]), s.total - others);
          }
          ths.forEach(function (t, i) { overrides[key(t, i)] = w[i]; t.style.width = w[i] + 'px'; });
          layout();
          aria();
        }
        function end() {
          var out = {};
          ths.forEach(function (t, i) { if (!t.hasAttribute('data-fixed')) out[key(t, i)] = Math.round(overrides[key(t, i)]); });
          table.dispatchEvent(new CustomEvent('pana-column-resize-end', { bubbles: true, detail: { widths: out } }));
        }
        function rtl() { return getComputedStyle(table).direction === 'rtl' ? -1 : 1; }
        h.addEventListener('pointerdown', function (e) {
          e.preventDefault();
          h.setPointerCapture(e.pointerId);
          drag = { x: e.clientX, s: snapshot() };
          h.setAttribute('data-dragging', '');
          table.style.userSelect = 'none';
        });
        h.addEventListener('pointermove', function (e) { if (drag) apply(drag.s, (e.clientX - drag.x) * rtl()); });
        function stop() {
          if (!drag) return;
          drag = null;
          h.removeAttribute('data-dragging');
          table.style.userSelect = '';
          end();
        }
        h.addEventListener('pointerup', stop);
        h.addEventListener('pointercancel', stop);
        h.addEventListener('keydown', function (e) {
          var step = e.shiftKey ? BIG_STEP : STEP, delta = null;
          if (e.key === 'ArrowRight') delta = step * rtl();
          else if (e.key === 'ArrowLeft') delta = -step * rtl();
          else if (e.key === 'Home') delta = minWidth(th) - th.getBoundingClientRect().width;
          if (delta == null) return;
          e.preventDefault();
          apply(snapshot(), delta);
          end();
        });
        aria();
      });
      // Handles span the whole table height
      function heights() { table.style.setProperty('--pana-table-resize-height', table.getBoundingClientRect().height + 'px'); }
      heights();
      if (window.ResizeObserver) new ResizeObserver(heights).observe(table);
    }

    // Column order and visibility: keys in display
    // order; columns left out are hidden. The selection column stays first.
    function columns() {
      return ths.filter(function (t) { return !t.hasAttribute('data-fixed') && !t.hidden; })
        .map(function (t) { return key(t, ths.indexOf(t)); });
    }
    function setColumns(keys) {
      var movable = ths.filter(function (t) { return !t.hasAttribute('data-fixed'); });
      var byKey = {};
      movable.forEach(function (t) { byKey[key(t, ths.indexOf(t))] = t; });
      var order = keys.filter(function (k) { return byKey[k]; }).map(function (k) { return byKey[k]; });
      movable.forEach(function (t) { if (order.indexOf(t) < 0) order.push(t); });
      var from = order.map(function (t) { return t.cellIndex; });
      var fixed = ths.length - movable.length;
      Array.prototype.forEach.call(table.rows, function (tr) {
        if (tr.cells.length !== ths.length || tr.hasAttribute('data-group')) return;
        var cells = Array.prototype.slice.call(tr.cells);
        from.forEach(function (ci) { tr.appendChild(cells[ci]); });
        order.forEach(function (t, j) { cells[from[j]].hidden = keys.indexOf(key(t, ths.indexOf(t))) < 0; });
      });
      ths = Array.prototype.slice.call(headRow.cells);
      void fixed;
      layout();
      table.dispatchEvent(new CustomEvent('pana-columns-change', { bubbles: true, detail: { keys: columns() } }));
    }

    var api = { layout: layout, widths: function () { return Object.assign({}, overrides); }, columns: columns, setColumns: setColumns };
    table._panaTable = api;
    return api;
  }

  /*
   * Reorderable list (column-settings reorder): each
   * [data-reorder-key] row carries a .pana-reorder__grip button. Pointer: a
   * 5px threshold turns a press into a drag; the source fades to 0.5 and a
   * 2px accent rule marks the drop before/after a row. Keyboard: arrows,
   * Home, End move; a click or Space picks up, Escape cancels. Fires
   * "pana-reorder" on the list with {detail: {keys}}; announces via a polite
   * live region.
   */
  var THRESHOLD = 5;
  function reorderable(list) {
    if (list._panaReorder) return;
    list._panaReorder = true;
    var live = document.createElement('div');
    live.className = 'pana-visually-hidden';
    live.setAttribute('aria-live', 'polite');
    list.parentNode.insertBefore(live, list.nextSibling);
    function rows() { return Array.prototype.filter.call(list.querySelectorAll('[data-reorder-key]'), function (r) { return !r.hidden; }); }
    function keys() { return rows().map(function (r) { return r.dataset.reorderKey; }); }
    function label(r) { return r.dataset.reorderLabel || r.textContent.trim(); }
    function say(t) { live.textContent = ''; setTimeout(function () { live.textContent = t; }, 30); }
    function commit() { list.dispatchEvent(new CustomEvent('pana-reorder', { bubbles: true, detail: { keys: keys() } })); }
    function moveTo(row, to) {
      var rs = rows(), from = rs.indexOf(row);
      to = Math.max(0, Math.min(rs.length - 1, to));
      if (to === from) return false;
      var ref = to > from ? rs[to].nextSibling : rs[to];
      row.parentNode.insertBefore(row, ref);
      return true;
    }
    var session = null, suppress = false;
    function clearDrop() { list.querySelectorAll('[data-drop]').forEach(function (r) { r.removeAttribute('data-drop'); }); }
    list.addEventListener('click', function (e) {
      var g = e.target.closest('.pana-reorder__grip'); if (!g) return;
      if (suppress) { suppress = false; return; }
      var row = g.closest('[data-reorder-key]'), rs = rows();
      if (row.hasAttribute('data-picked')) {
        row.removeAttribute('data-picked');
        say(label(row) + ' dropped at position ' + (rs.indexOf(row) + 1) + ' of ' + rs.length + '.');
        return;
      }
      list.querySelectorAll('[data-picked]').forEach(function (r) { r.removeAttribute('data-picked'); });
      row.setAttribute('data-picked', '');
      row._orig = keys();
      say(label(row) + ' picked up, position ' + (rs.indexOf(row) + 1) + ' of ' + rs.length + '. Use the arrow keys to move it, Space or Enter to drop, or Escape to cancel.');
    });
    list.addEventListener('keydown', function (e) {
      var g = e.target.closest('.pana-reorder__grip'); if (!g) return;
      var row = g.closest('[data-reorder-key]'), rs = rows(), i = rs.indexOf(row);
      if (e.key === 'Escape' && row.hasAttribute('data-picked')) {
        e.preventDefault(); e.stopPropagation();
        row.removeAttribute('data-picked');
        if (row._orig && row._orig.join() !== keys().join()) {
          row._orig.forEach(function (k) { list.querySelector('[data-reorder-key="' + k + '"]').parentNode.appendChild(list.querySelector('[data-reorder-key="' + k + '"]')); });
          commit();
        }
        say(label(row) + ' move cancelled.');
        return;
      }
      var t = { ArrowUp: i - 1, ArrowDown: i + 1, Home: 0, End: rs.length - 1 }[e.key];
      if (t == null) return;
      e.preventDefault();
      if (moveTo(row, t)) { g.focus(); commit(); say(label(row) + ', position ' + (Math.max(0, Math.min(rs.length - 1, t)) + 1) + ' of ' + rs.length + '.'); }
    });
    list.addEventListener('pointerdown', function (e) {
      var g = e.target.closest('.pana-reorder__grip'); if (!g || e.button !== 0) return;
      var row = g.closest('[data-reorder-key]');
      suppress = true;
      g.setPointerCapture(e.pointerId);
      session = { row: row, grip: g, id: e.pointerId, y: e.clientY, moved: false, from: rows().indexOf(row), to: rows().indexOf(row) };
      g.setAttribute('data-active', '');
    });
    list.addEventListener('pointermove', function (e) {
      if (!session || session.id !== e.pointerId) return;
      if (!session.moved && Math.abs(e.clientY - session.y) < THRESHOLD) return;
      session.moved = true;
      session.row.setAttribute('data-source', '');
      var rem = rows().filter(function (r) { return r !== session.row; }), to = rem.length;
      for (var i = 0; i < rem.length; i++) { var b = rem[i].getBoundingClientRect(); if (e.clientY < b.top + b.height / 2) { to = i; break; } }
      session.to = to;
      clearDrop();
      if (to === session.from) return;
      if (rem[to]) rem[to].setAttribute('data-drop', 'before');
      else if (rem.length) rem[rem.length - 1].setAttribute('data-drop', 'after');
    });
    function end(e, cancelled) {
      if (!session || session.id !== e.pointerId) return;
      var s = session; session = null;
      s.grip.removeAttribute('data-active');
      s.row.removeAttribute('data-source');
      clearDrop();
      if (cancelled || !s.moved) { suppress = false; return; }
      setTimeout(function () { suppress = false; }, 0);
      if (s.to === s.from) return;
      var rem = rows().filter(function (r) { return r !== s.row; });
      if (rem[s.to]) rem[s.to].parentNode.insertBefore(s.row, rem[s.to]);
      else rem[rem.length - 1].parentNode.insertBefore(s.row, rem[rem.length - 1].nextSibling);
      commit();
      say(label(s.row) + ' dropped at position ' + (s.to + 1) + ' of ' + (rem.length + 1) + '.');
    }
    list.addEventListener('pointerup', function (e) { end(e, false); });
    list.addEventListener('pointercancel', function (e) { end(e, true); });
  }

  window.PanaTable = { attach: attach, reorderable: reorderable };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('table[data-pana-table]').forEach(attach);
    document.querySelectorAll('[data-pana-reorder]').forEach(reorderable);
  });
})();
