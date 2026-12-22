/*
 * MultiSelector behaviour. Needs multiselector.css, icon.css (and badge.css
 * for data-display="badges").
 *
 *   PanaMultiSelector.attach(trigger, options?, value?) -> {open, close, value, setValue, el}
 *     options: strings, {value, label, disabled?} or {type:"section", title, options:[…]};
 *              defaults to the trigger's data-options JSON, value to data-value.
 *   Trigger attributes: data-placeholder ("Select..."), data-display
 *     (count|labels|badges), data-max-badges (3), data-select-all, data-search,
 *     data-max-labels (3; labels display, then ", +N"), data-search-placeholder ("Search..."), data-empty-text, data-indicator="end",
 *     aria-disabled="true".
 *   Fires a bubbling "pana-change" on the trigger with {detail: {value}}.
 *
 * Keyboard: Enter, Space, ArrowDown or ArrowUp opens; arrows, Home and End
 * move; Enter or Space toggles; Escape closes; Tab closes and moves on.
 * Focus stays on the trigger (or the search box) with aria-activedescendant.
 */
(function () {
  'use strict';
  var GAP = 4, EDGE = 16, uid = 0;
  var CHECK = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';
  var CHEVRON = '<svg class="pana-icon pana-icon--sm pana-icon--secondary pana-multi-selector__chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';
  var SEARCH = '<svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="search-01"><path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function norm(o) { return typeof o === 'string' ? { value: o, label: o } : o; }
  function isShown(p) { try { return p.matches(':popover-open'); } catch (e) { return false; } }

  function attach(trigger, options, value) {
    if (trigger._panaMulti) return trigger._panaMulti;
    var d = trigger.dataset;
    options = (options || JSON.parse(d.options || '[]')).map(function (o) {
      return o.type === 'section' ? { type: 'section', title: o.title, options: o.options.map(norm) } : norm(o);
    });
    var flat = [];
    options.forEach(function (o) { if (o.type === 'section') flat = flat.concat(o.options); else flat.push(o); });
    var selected = (value || JSON.parse(d.value || '[]')).slice();
    var box = trigger.closest('.pana-multi-selector');
    var size = box.classList.contains('pana-multi-selector--sm') ? 'sm' : box.classList.contains('pana-multi-selector--lg') ? 'lg' : 'md';
    var id = 'pana-ms-' + (++uid);
    var query = '', hi = -1, wasOpen = false;

    trigger.setAttribute('role', 'combobox');
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', id + '-list');
    if (!trigger.querySelector('.pana-multi-selector__content')) {
      trigger.innerHTML = '<span class="pana-multi-selector__content"></span>' + CHEVRON;
    }

    var layer = document.createElement('div');
    layer.className = 'pana-multi-selector-layer';
    layer.setAttribute('popover', 'manual');
    layer.innerHTML = (d.search != null ? '<div class="pana-multi-selector-search"><div class="pana-multi-selector-search__field">' + SEARCH +
      '<input class="pana-multi-selector-search__input" type="text" role="combobox" aria-autocomplete="list" aria-expanded="true" aria-controls="' + id + '-list" aria-label="Search options" placeholder="' +
      esc(d.searchPlaceholder || 'Search...') + '"></div></div>' : '') +
      '<div class="pana-multi-selector-list pana-multi-selector-list--' + size + (d.indicator === 'end' ? ' pana-multi-selector-list--end' : '') +
      '" id="' + id + '-list" role="listbox" aria-multiselectable="true"></div>';
    var label = document.querySelector('label[for="' + trigger.id + '"]');
    var list = layer.querySelector('[role=listbox]');
    if (label) { label.id = label.id || id + '-label'; list.setAttribute('aria-labelledby', label.id); }
    else list.setAttribute('aria-label', trigger.getAttribute('aria-label') || 'Options');
    var search = layer.querySelector('input');
    document.body.appendChild(layer);

    function disabled() { return trigger.getAttribute('aria-disabled') === 'true'; }
    function matches(o) { return !query || o.label.toLowerCase().indexOf(query.toLowerCase()) !== -1; }
    function rows() { return Array.prototype.slice.call(list.querySelectorAll('[role=option]:not([aria-disabled=true])')); }

    function renderTrigger() {
      var c = trigger.querySelector('.pana-multi-selector__content');
      var labels = flat.filter(function (o) { return selected.indexOf(o.value) !== -1; }).map(function (o) { return o.label; });
      var html;
      if (!labels.length) html = '<span class="pana-multi-selector__text pana-multi-selector__placeholder">' + esc(d.placeholder || 'Select...') + '</span>';
      else if (d.display === 'labels') {
        var shown = labels.slice(0, +(d.maxLabels || 3)), more = labels.length - shown.length;
        html = '<span class="pana-multi-selector__text">' + esc(shown.join(', ') + (more > 0 ? ', +' + more : '')) + '</span>';
      } else if (d.display === 'badges') {
        var max = +(d.maxBadges || 3), extra = labels.length - max;
        html = '<span class="pana-multi-selector__badges">' + labels.slice(0, max).map(function (l) { return '<span class="pana-badge">' + esc(l) + '</span>'; }).join('') +
          (extra > 0 ? '<span class="pana-multi-selector__overflow">+' + extra + '</span>' : '') + '</span>';
      } else html = '<span class="pana-multi-selector__text">' + labels.length + ' selected</span>';
      c.innerHTML = html;
    }

    function optionHTML(o, i) {
      var on = selected.indexOf(o.value) !== -1;
      return '<div class="pana-multi-selector-option" role="option" id="' + id + '-o' + i + '" data-value="' + esc(o.value) + '" aria-selected="' + on + '"' +
        (o.disabled ? ' aria-disabled="true"' : '') + '><span class="pana-multi-selector-checkbox">' + CHECK + '</span><span class="pana-multi-selector-option__label">' + esc(o.label) + '</span></div>';
    }

    function renderList() {
      var html = '', i = 0, any = false;
      var visible = flat.filter(matches).filter(function (o) { return !o.disabled; });
      if (d.selectAll != null && visible.length) {
        var n = visible.filter(function (o) { return selected.indexOf(o.value) !== -1; }).length;
        var state = n === 0 ? 'false' : n === visible.length ? 'true' : 'mixed';
        html += '<div class="pana-multi-selector-option pana-multi-selector-option--select-all" role="option" id="' + id + '-all" data-all aria-selected="' + (state === 'true') + '"' +
          (state === 'mixed' ? ' data-state="mixed"' : '') + '><span class="pana-multi-selector-checkbox">' + CHECK + '</span><span class="pana-multi-selector-option__label">' + esc(d.selectAllLabel || 'Select all') + '</span></div>' +
          '<div class="pana-multi-selector-divider" role="presentation"></div>';
      }
      var first = true;
      options.forEach(function (o) {
        if (o.type === 'section') {
          var opts = o.options.filter(matches);
          if (!opts.length) return;
          if (!first) html += '<div class="pana-multi-selector-divider" role="presentation"></div>';
          html += '<div role="group" aria-label="' + esc(o.title) + '"><div class="pana-multi-selector-section" aria-hidden="true">' + esc(o.title) + '</div>' +
            opts.map(function (p) { any = true; return optionHTML(p, i++); }).join('') + '</div>';
          first = false;
        } else if (matches(o)) { any = true; html += optionHTML(o, i++); first = false; }
      });
      if (!any) html = '<div class="pana-multi-selector-empty" role="presentation">' + esc(query ? (d.emptySearchText || 'No results found') : (d.emptyText || 'No options')) + '</div>';
      list.innerHTML = html;
      setHi(Math.min(hi, rows().length - 1), 'keyboard', true);
    }

    function setHi(i, how, quiet) {
      var r = rows();
      r.forEach(function (x) { x.removeAttribute('data-highlight'); });
      hi = i;
      var focusEl = search || trigger;
      if (i < 0 || !r[i]) { focusEl.removeAttribute('aria-activedescendant'); return; }
      r[i].setAttribute('data-highlight', how || 'pointer');
      focusEl.setAttribute('aria-activedescendant', r[i].id);
      if (!quiet) r[i].scrollIntoView({ block: 'nearest' });
    }

    function place() {
      var t = box.getBoundingClientRect();
      layer.style.minWidth = t.width + 'px';
      var w = layer.offsetWidth, h = layer.offsetHeight, vh = window.innerHeight;
      var below = !(t.bottom + GAP + h > vh - EDGE && t.top - GAP - h >= EDGE);
      layer.setAttribute('data-side', below ? 'below' : 'above');
      layer.style.left = Math.max(EDGE, Math.min(t.left, window.innerWidth - w - EDGE)) + 'px';
      layer.style.top = (below ? t.bottom + GAP : t.top - GAP - h) + 'px';
    }

    function toggle(row) {
      if (!row || row.getAttribute('aria-disabled') === 'true') return;
      if (row.hasAttribute('data-all')) {
        var vis = flat.filter(matches).filter(function (o) { return !o.disabled; }).map(function (o) { return o.value; });
        var all = vis.every(function (v) { return selected.indexOf(v) !== -1; });
        selected = all ? selected.filter(function (v) { return vis.indexOf(v) === -1; })
          : selected.concat(vis.filter(function (v) { return selected.indexOf(v) === -1; }));
      } else {
        var v = row.getAttribute('data-value'), k = selected.indexOf(v);
        if (k === -1) selected.push(v); else selected.splice(k, 1);
      }
      // Keep option order
      selected = flat.map(function (o) { return o.value; }).filter(function (v) { return selected.indexOf(v) !== -1; });
      renderTrigger(); renderList();
      trigger.dispatchEvent(new CustomEvent('pana-change', { bubbles: true, detail: { value: selected.slice() } }));
    }

    function open() {
      if (disabled() || isShown(layer)) return;
      query = ''; if (search) search.value = '';
      hi = -1; renderList();
      layer.showPopover({ source: trigger }); place();
      trigger.setAttribute('aria-expanded', 'true');
      if (search) search.focus();
      setHi(0, 'keyboard');
      document.addEventListener('pointerdown', outside, true);
      document.addEventListener('click', outside, true);
      document.addEventListener('keydown', docEsc, true);
    }
    function close(refocus) {
      if (!isShown(layer)) return;
      layer.hidePopover();
      trigger.setAttribute('aria-expanded', 'false');
      trigger.removeAttribute('aria-activedescendant');
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('click', outside, true);
      document.removeEventListener('keydown', docEsc, true);
      if (refocus) trigger.focus();
    }
    // Escape closes wherever focus is (the layer is popover=manual, so the UA will not light-dismiss it)
    function docEsc(e) { if (e.key === 'Escape' && !e.defaultPrevented && !trigger.contains(e.target) && !(search && search === e.target)) { e.preventDefault(); close(true); } }
    function outside(e) { if (!layer.contains(e.target) && !box.contains(e.target)) close(false); }

    function keys(e) {
      var r = rows(), shown = isShown(layer);
      if (!shown) {
        if (['Enter', ' ', 'ArrowDown', 'ArrowUp'].indexOf(e.key) !== -1 && e.target === trigger) { e.preventDefault(); open(); }
        return;
      }
      if (e.key === 'ArrowDown') { e.preventDefault(); setHi(Math.min(hi + 1, r.length - 1), 'keyboard'); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); setHi(Math.max(hi - 1, 0), 'keyboard'); }
      else if (e.key === 'Home' && e.target === trigger) { e.preventDefault(); setHi(0, 'keyboard'); }
      else if (e.key === 'End' && e.target === trigger) { e.preventDefault(); setHi(r.length - 1, 'keyboard'); }
      else if (e.key === 'Enter' || (e.key === ' ' && e.target === trigger)) { e.preventDefault(); toggle(r[hi]); }
      else if (e.key === 'Escape') { e.preventDefault(); close(true); }
      else if (e.key === 'Tab') close(false);
    }

    trigger.addEventListener('pointerdown', function () { wasOpen = isShown(layer); });
    box.addEventListener('click', function () { if (wasOpen) { wasOpen = false; close(true); } else open(); });
    trigger.addEventListener('keydown', keys);
    if (search) {
      search.addEventListener('keydown', keys);
      search.addEventListener('input', function () { query = search.value; hi = 0; renderList(); place(); });
    }
    list.addEventListener('mousedown', function (e) { e.preventDefault(); });
    list.addEventListener('click', function (e) { toggle(e.target.closest('[role=option]')); });
    list.addEventListener('pointermove', function (e) {
      var row = e.target.closest('[role=option]:not([aria-disabled=true])');
      if (row) setHi(rows().indexOf(row), 'pointer', true);
    });
    window.addEventListener('resize', function () { if (isShown(layer)) place(); });
    window.addEventListener('scroll', function () { if (isShown(layer)) place(); }, true);

    renderTrigger();
    var api = {
      open: open, close: close, el: layer,
      value: function () { return selected.slice(); },
      setValue: function (v) { selected = v.slice(); renderTrigger(); if (isShown(layer)) renderList(); }
    };
    trigger._panaMulti = api;
    return api;
  }

  window.PanaMultiSelector = {
    attach: attach,
    init: function (root) { (root || document).querySelectorAll('.pana-multi-selector__trigger[data-options]').forEach(function (t) { attach(t); }); }
  };
  document.addEventListener('DOMContentLoaded', function () { window.PanaMultiSelector.init(); });
})();
