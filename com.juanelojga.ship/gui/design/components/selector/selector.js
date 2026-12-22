/*
 * Selector behavior. Needs selector.css and icon.css.
 *
 *   PanaSelector.attach(combobox, options, value, onChange) -> {open, close, setValue, value, el}
 *     options:  [{value, label, disabled?}]
 *     onChange: function (value, option), only when the value changes.
 *     The combobox also fires a bubbling 'pana:change' event with {value, option}.
 *   PanaSelector.init(root) attaches to every [role=combobox][data-pana-options='[...]'];
 *     the current value is the option whose label matches the button text.
 *
 * Behavior:
 *  - click, Enter, Space, ArrowDown or ArrowUp opens; the list opens over the
 *    field with the selected row on top of the field's text;
 *  - focus stays on the combobox; the highlighted row is aria-activedescendant;
 *  - arrows move (no wrap), Home/End and PageUp/PageDown jump, typing jumps to
 *    a row by its first letters (and picks it directly while closed);
 *  - Enter or Space picks, Escape closes, Tab closes and moves on, clicking
 *    outside closes.
 */
(function () {
  'use strict';

  var EDGE = 16;
  var uid = 0;
  var CHECK = '<svg class="pana-icon pana-icon--sm pana-icon--accent" viewBox="0 0 24 24" fill="none" aria-hidden="true" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';

  function isShown(pop) {
    try { return pop.matches(':popover-open'); } catch (e) { return pop.hasAttribute('data-open'); }
  }

  function typeahead() {
    var query = '';
    var timer = 0;
    return function (key, labels, from) {
      if (key.length !== 1 || (key === ' ' && !query)) return -1;
      clearTimeout(timer);
      timer = setTimeout(function () { query = ''; }, 500);
      query += key.toLowerCase();
      var n = labels.length;
      var start = query.length === 1 ? from + 1 : from;
      for (var i = 0; i < n; i++) {
        var j = (start + i + n) % n;
        if ((labels[j] || '').trim().toLowerCase().indexOf(query) === 0) return j;
      }
      return -1;
    };
  }

  function attach(combobox, options, value, onChange, config) {
    if (combobox._panaSelector) return combobox._panaSelector;
    // Preserve the older PanaUI presentation without duplicating its controller.
    var legacyUI = !!(config && config.legacyUI);
    var edgeInset = legacyUI ? 8 : EDGE;
    var field = combobox.closest('.pana-selector') || combobox.parentElement;
    var small = field.classList.contains('pana-selector--sm');
    var text = combobox.querySelector('span') || (legacyUI ? null : combobox);
    var chevron = legacyUI && field.querySelector('[data-state]');
    var listId = combobox.getAttribute('aria-controls') || ('pana-listbox-' + (++uid));
    var label = combobox.id && document.querySelector('label[for="' + combobox.id + '"]');

    combobox.setAttribute('role', 'combobox');
    combobox.setAttribute('aria-haspopup', 'listbox');
    combobox.setAttribute('aria-expanded', 'false');
    combobox.setAttribute('aria-controls', listId);

    var layer = document.createElement('div');
    layer.className = 'pana-selector-layer';
    layer.setAttribute('popover', 'auto');
    var list = document.createElement('div');
    list.className = 'pana-selector-list';
    list.id = listId;
    list.setAttribute('role', 'listbox');
    list.setAttribute('aria-label', label ? label.textContent : 'Options');
    layer.appendChild(list);
    document.body.appendChild(layer);

    var api = {value: value, onChange: onChange, el: layer, trigger: combobox};
    var highlight = -1;
    var byKeyboard = false;
    var hover = -1;
    var findByTyping = typeahead();

    function selectedIndex() {
      for (var i = 0; i < options.length; i++) if (options[i].value === api.value) return i;
      return -1;
    }
    function enabled() {
      var r = [];
      options.forEach(function (o, i) { if (!o.disabled) r.push(i); });
      return r;
    }

    function build() {
      list.innerHTML = '';
      options.forEach(function (o, i) {
        var selected = o.value === api.value;
        var row = document.createElement('div');
        row.className = 'pana-selector-option' + (small ? ' pana-selector-option--sm' : '');
        row.id = listId + '-option-' + i;
        row.setAttribute('role', 'option');
        row.setAttribute('aria-selected', String(selected));
        if (o.disabled) row.setAttribute('aria-disabled', 'true');
        var name = document.createElement('span');
        name.className = 'pana-selector-option__label';
        name.textContent = o.label;
        row.appendChild(name);
        if (selected) row.insertAdjacentHTML('beforeend', CHECK);
        list.appendChild(row);
      });
    }

    function paint() {
      var rows = list.children;
      for (var i = 0; i < rows.length; i++) {
        if (i === highlight) rows[i].setAttribute('data-highlight', byKeyboard && (!legacyUI || i !== hover) ? 'keyboard' : 'pointer');
        else rows[i].removeAttribute('data-highlight');
      }
      if (isShown(layer) && highlight >= 0) {
        combobox.setAttribute('aria-activedescendant', listId + '-option-' + highlight);
        if (rows[highlight]) rows[highlight].scrollIntoView({block: 'nearest'});
      } else {
        combobox.removeAttribute('aria-activedescendant');
      }
    }

    // Open over the field so the selected row sits on the field's text.
    function place() {
      var f = field.getBoundingClientRect();
      var row = list.children[Math.max(0, selectedIndex())];
      var h = layer.offsetHeight;
      var w = layer.offsetWidth;
      var rowCenter = row ? row.offsetTop - list.scrollTop + row.offsetHeight / 2 : 0;
      var top = f.top + f.height / 2 - rowCenter - 1;
      top = Math.min(Math.max(top, 0), Math.max(0, window.innerHeight - h - edgeInset));
      var left = Math.max(0, Math.min(f.left, window.innerWidth - w - edgeInset));
      layer.style.left = left + 'px';
      layer.style.top = top + 'px';
      layer.style.transformOrigin = (f.width / 2) + 'px ' + Math.round(rowCenter) + 'px';
    }

    function open(edge) {
      if (combobox.getAttribute('aria-disabled') === 'true' || isShown(layer)) return;
      build();
      var s = selectedIndex();
      var en = enabled();
      highlight = s >= 0 ? s : (edge === 'last' ? en[en.length - 1] : en[0]);
      byKeyboard = edge != null;
      hover = -1;
      layer.style.minWidth = field.getBoundingClientRect().width + 'px';
      layer.showPopover(legacyUI ? undefined : { source: field });
      layer.setAttribute('data-open', '');
      place();
      combobox.setAttribute('aria-expanded', 'true');
      if (chevron) chevron.setAttribute('data-state', 'expanded');
      paint();
    }
    function close(refocus) {
      if (isShown(layer)) { try { layer.hidePopover(); } catch (e) {} }
      layer.removeAttribute('data-open');
      highlight = -1;
      hover = -1;
      if (chevron) chevron.setAttribute('data-state', 'collapsed');
      combobox.setAttribute('aria-expanded', 'false');
      combobox.removeAttribute('aria-activedescendant');
      if (refocus !== false) combobox.focus({preventScroll: true});
    }
    function choose(i) {
      var o = options[i];
      if (!o || o.disabled) return;
      var changed = o.value !== api.value;
      api.value = o.value;
      if (text) text.textContent = o.label;
      close();
      if (changed) {
        if (api.onChange) api.onChange(o.value, o);
        combobox.dispatchEvent(new CustomEvent('pana:change', {bubbles: true, detail: {value: o.value, option: o}}));
      }
    }
    function move(i, resetHover) { highlight = i; byKeyboard = true; if (resetHover) hover = -1; paint(); }

    api.open = open;
    api.close = close;
    api.setValue = function (v) {
      api.value = v;
      var i = selectedIndex();
      if (text && i >= 0) text.textContent = options[i].label;
    };

    layer.addEventListener('toggle', function (e) {
      if (e.newState === 'closed') {
        if (legacyUI) {
          highlight = hover = -1;
          combobox.removeAttribute('aria-activedescendant');
          if (chevron) chevron.setAttribute('data-state', 'collapsed');
        }
        combobox.setAttribute('aria-expanded', 'false');
        layer.removeAttribute('data-open');
      }
    });

    var wasOpen = false;
    field.addEventListener('pointerdown', function () { wasOpen = isShown(layer); });
    field.addEventListener('click', function (e) {
      if (wasOpen) { wasOpen = false; return; }
      if (isShown(layer)) close();
      else { combobox.focus({preventScroll: true}); open(e.detail === 0 ? 'first' : null); }
    });

    combobox.addEventListener('keydown', function (e) {
      if (combobox.getAttribute('aria-disabled') === 'true') return;
      var opened = isShown(layer);
      var en = enabled();
      var p = en.indexOf(highlight);

      if (e.key.length === 1 && e.key !== ' ' && !e.ctrlKey && !e.metaKey && !e.altKey) {
        e.preventDefault();
        var j = findByTyping(e.key, options.map(function (o) { return o.label; }), opened ? highlight : selectedIndex());
        if (j >= 0) { if (opened) move(j); else choose(j); }
        return;
      }
      switch (e.key) {
        case 'ArrowDown':
          e.preventDefault();
          if (!opened) open('first'); else move(en[Math.min(p + 1, en.length - 1)], true);
          break;
        case 'ArrowUp':
          e.preventDefault();
          if (!opened) open('last'); else move(en[Math.max(p - 1, 0)], true);
          break;
        case 'Home': case 'PageUp':
          if (opened) { e.preventDefault(); move(en[0]); }
          break;
        case 'End': case 'PageDown':
          if (opened) { e.preventDefault(); move(en[en.length - 1]); }
          break;
        case ' ': case 'Enter':
          e.preventDefault();
          if (opened) { if (highlight >= 0) choose(highlight); } else open('first');
          break;
        case 'Escape':
          if (opened) { e.preventDefault(); e.stopPropagation(); close(); }
          break;
        case 'Tab':
          if (opened) close(false);
          break;
      }
    });

    list.addEventListener('pointermove', function (e) {
      var row = e.target.closest('[role=option]');
      if (!row) return;
      var i = Array.prototype.indexOf.call(list.children, row);
      if (i !== highlight || (legacyUI ? i !== hover : byKeyboard)) { hover = i; highlight = i; byKeyboard = false; paint(); }
    });
    if (legacyUI) list.addEventListener('pointerleave', function () { hover = -1; paint(); });
    list.addEventListener('click', function (e) {
      var row = e.target.closest('[role=option]');
      if (row) choose(Array.prototype.indexOf.call(list.children, row));
    });

    combobox._panaSelector = api;
    return api;
  }

  function init(root) {
    (root || document).querySelectorAll('[role=combobox][data-pana-options]').forEach(function (c) {
      var options = JSON.parse(c.getAttribute('data-pana-options'));
      var current = c.textContent.trim();
      var value = null;
      options.forEach(function (o) { if (o.label === current) value = o.value; });
      attach(c, options, value);
    });
  }

  window.PanaSelector = {attach: attach, init: init};
})();
