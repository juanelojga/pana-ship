/*
 * Menu behavior for Dropdown Menu and its More menu variant. Needs dropdown.css.
 *
 *   PanaMenu.attach(trigger, items, onSelect, options) -> {open, close, isOpen, setItems, el}
 *     options: {align: 'start' | 'end'}; 'end' lines the menu's right edge up with
 *     the trigger's right edge. Default 'start'. Also data-pana-menu-align.
 *     items: [
 *       {label, value?, disabled?, destructive?}           Item
 *       {type: 'checkbox', label, checked?, disabled?}     Checkbox Item (stays open)
 *       {type: 'radio-group', label?, items: [{label, value?, checked?}]}
 *                                                          Radio Group of Radio Items
 *       {type: 'group', label?, items: [...]}              Group
 *       {type: 'divider'}                                  Divider
 *       {label, items: [...]}                              Submenu
 *     ]
 *     onSelect: function (value, item, event); value is item.value or the label.
 *     The trigger also fires a bubbling 'pana:select' event with {value, item}.
 *   PanaMenu.init(root) attaches to every [data-pana-menu='[...items JSON...]'],
 *     reading [data-pana-menu-align='end'] if present.
 *
 * Behavior:
 *  - click, Enter, Space or ArrowDown opens on the first row, ArrowUp on the last;
 *  - arrows move and wrap, Home/End and PageUp/PageDown jump, typing jumps to a
 *    row by its first letters;
 *  - Enter, Space or click chooses; Escape closes and refocuses the trigger;
 *    Tab closes and moves on; clicking outside closes;
 *  - the pointer moves focus as it hovers rows;
 *  - checkbox and radio rows toggle in place and keep the menu open;
 *  - a submenu opens on hover, click, Enter or ArrowRight; ArrowLeft or
 *    Escape closes it back to its row;
 *  - the menu is at least as wide as the trigger and 160px, and opens 4px below the trigger, start-aligned (or end-aligned), and flips above or
 *    shifts when there is no room.
 */
(function () {
  'use strict';

  var GAP = 4;
  var EDGE = 8;
  var uid = 0;

  function isShown(pop) {
    try { return pop.matches(':popover-open'); } catch (e) { return pop.hasAttribute('data-open'); }
  }

  // Jump to the row whose label starts with what was typed in the last 500ms.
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

  function place(layer, trigger, align) {
    var t = trigger.getBoundingClientRect();
    var w = layer.offsetWidth;
    var h = layer.offsetHeight;
    var vw = window.innerWidth;
    var vh = window.innerHeight;
    var below = !(t.bottom + GAP + h > vh - EDGE && t.top - GAP - h >= EDGE);
    var want = align === 'end' ? t.right - w : t.left;
    var x = Math.max(EDGE, Math.min(want, vw - w - EDGE));
    var y = below ? t.bottom + GAP : t.top - GAP - h;
    layer.setAttribute('data-side', below ? 'below' : 'above');
    layer.style.transformOrigin = (t.left + t.width / 2 - x) + 'px ' + (below ? '0' : '100%');
    layer.style.left = x + 'px';
    layer.style.top = y + 'px';
  }

  function attach(trigger, items, onSelect, options) {
    var align = (options && options.align) || trigger.getAttribute('data-pana-menu-align') || 'start';
    if (trigger._panaMenu) {
      trigger._panaMenu.align = align;
      trigger._panaMenu.setItems(items);
      if (onSelect) trigger._panaMenu.onSelect = onSelect;
      return trigger._panaMenu;
    }
    var legacyUI = !!(options && options.legacyUI);
    var small = trigger.classList.contains('pana-button--sm') || (legacyUI && trigger.getAttribute('data-size') === 'sm');
    var id = 'pana-menu-' + (++uid);

    var layer = document.createElement('div');
    layer.className = 'pana-menu-layer';
    layer.setAttribute('popover', 'auto');
    var list = document.createElement('div');
    list.className = 'pana-menu';
    list.id = id;
    list.setAttribute('role', 'menu');
    list.setAttribute('tabindex', '-1');
    list.setAttribute('aria-label', trigger.getAttribute('aria-label') || trigger.textContent.trim() || 'Menu');
    layer.appendChild(list);
    document.body.appendChild(layer);

    trigger.setAttribute('aria-haspopup', 'menu');
    trigger.setAttribute('aria-expanded', 'false');
    trigger.setAttribute('aria-controls', id);

    var api = {el: layer, list: list, trigger: trigger, onSelect: onSelect, align: align};
    var findByTyping = typeahead();

    var ROW = '[role^=menuitem]';
    var CHECK = '<svg viewBox="0 0 10 10" aria-hidden="true"><path d="M8.5 2.5L4 7.5L1.5 5" stroke="currentColor" ' +
      'stroke-width="1.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    var CHEVRON = '<svg class="pana-icon pana-icon--sm pana-menu__chevron" viewBox="0 0 24 24" fill="none" aria-hidden="true" data-icon="arrow-right-01"><path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';

    // Rows that belong to this panel, not to a submenu inside it.
    function rows(panel) {
      return Array.prototype.slice.call(panel.querySelectorAll(ROW)).filter(function (r) {
        return r.closest('.pana-menu') === panel;
      });
    }

    function makeRow(item, role) {
      var row = document.createElement('div');
      row.className = 'pana-menu__item' + (small ? ' pana-menu__item--sm' : '') +
        (item.destructive ? ' pana-menu__item--destructive' : '');
      row.setAttribute('role', role);
      row.setAttribute('tabindex', '-1');
      if (item.disabled) row.setAttribute('aria-disabled', 'true');
      var label = document.createElement('span');
      label.className = 'pana-menu__label';
      label.textContent = item.label;
      row.appendChild(label);
      row._item = item;
      return row;
    }

    function makeGroup(item) {
      var group = document.createElement('div');
      group.className = 'pana-menu__group';
      group.setAttribute('role', 'group');
      if (item.label) group.setAttribute('aria-label', item.label);
      return group;
    }

    function build(panel, list) {
      (list || []).forEach(function (item) {
        if (item.type === 'divider') {
          var d = document.createElement('div');
          d.className = 'pana-menu__divider';
          d.setAttribute('role', 'separator');
          panel.appendChild(d);
        } else if (item.type === 'group') {
          var g = makeGroup(item);
          build(g, item.items);
          panel.appendChild(g);
        } else if (item.type === 'radio-group') {
          var rg = makeGroup(item);
          (item.items || []).forEach(function (r) {
            var row = makeRow(r, 'menuitemradio');
            row.setAttribute('aria-checked', r.checked ? 'true' : 'false');
            row.insertAdjacentHTML('beforeend', '<span class="pana-menu__radio" aria-hidden="true"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 13l4 4L19 7"/></svg></span>');
            rg.appendChild(row);
          });
          panel.appendChild(rg);
        } else if (item.type === 'checkbox') {
          var cb = makeRow(item, 'menuitemcheckbox');
          cb.setAttribute('aria-checked', item.checked ? 'true' : 'false');
          cb.insertAdjacentHTML('beforeend', '<span class="pana-menu__checkbox" aria-hidden="true">' + CHECK + '</span>');
          panel.appendChild(cb);
        } else if (item.items) {
          panel.appendChild(makeSubmenu(item));
        } else {
          panel.appendChild(makeRow(item, 'menuitem'));
        }
      });
    }

    // Submenu: a row plus its own panel, opened to the side of the row.
    function makeSubmenu(item) {
      var row = makeRow(item, 'menuitem');
      var subId = id + '-' + (++uid);
      row.setAttribute('aria-haspopup', 'menu');
      row.setAttribute('aria-expanded', 'false');
      row.setAttribute('aria-controls', subId);
      row.insertAdjacentHTML('beforeend', CHEVRON);
      var sub = document.createElement('div');
      sub.className = 'pana-menu pana-menu--sub';
      sub.id = subId;
      sub.setAttribute('role', 'menu');
      sub.setAttribute('tabindex', '-1');
      sub.setAttribute('aria-label', item.label);
      build(sub, item.items);
      row.appendChild(sub);
      row._sub = sub;
      return row;
    }

    function openSub(row, focus) {
      if (!row._sub) return;
      row.setAttribute('aria-expanded', 'true');
      if (focus) rows(row._sub)[0].focus({preventScroll: true});
    }
    function closeSubs(panel, except) {
      rows(panel).forEach(function (r) {
        if (r._sub && r !== except) { r.setAttribute('aria-expanded', 'false'); closeSubs(r._sub); }
      });
    }

    api.setItems = function (newItems) {
      list.innerHTML = '';
      build(list, newItems);
    };
    api.setItems(items);

    function focusRow(i) {
      var all = rows(list);
      if (!all.length) return;
      all[(i + all.length) % all.length].focus();
    }

    function open(where) {
      if (isShown(layer)) return;
      // At least the trigger's width and 160px, never wider than the viewport allows.
      list.style.minWidth = 'min(max(160px, ' + trigger.offsetWidth + 'px), 100vw - 2 * var(--pana-space-4))';
      layer.showPopover(legacyUI ? undefined : { source: trigger });
      layer.setAttribute('data-open', '');
      place(layer, trigger, api.align);
      trigger.setAttribute('aria-expanded', 'true');
      if (trigger._panaTooltip) trigger._panaTooltip.hide();
      if (where === 'first') focusRow(0);
      else if (where === 'last') focusRow(-1);
      else list.focus({preventScroll: true});
    }
    function close(refocus) {
      closeSubs(list);
      if (isShown(layer)) { try { layer.hidePopover(); } catch (e) {} }
      layer.removeAttribute('data-open');
      trigger.setAttribute('aria-expanded', 'false');
      if (refocus !== false) trigger.focus({preventScroll: true});
    }
    api.open = open;
    api.close = close;
    api.isOpen = function () { return isShown(layer); };

    // Light dismiss (click outside) closes the popover without calling close().
    layer.addEventListener('toggle', function (e) {
      if (e.newState === 'closed') {
        closeSubs(list);
        trigger.setAttribute('aria-expanded', 'false');
        layer.removeAttribute('data-open');
      }
    });

    // A click on the trigger while open: light dismiss already closed it on pointerdown.
    var wasOpen = false;
    trigger.addEventListener('pointerdown', function () { wasOpen = isShown(layer); });
    trigger.addEventListener('click', function (e) {
      e.stopPropagation();
      if (wasOpen) { wasOpen = false; return; }
      if (isShown(layer)) close();
      else open(e.detail === 0 ? 'first' : null); // detail 0: keyboard click
    });
    trigger.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowDown' || e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        if (!e.repeat) open('first');
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        open('last');
      }
    });

    function emit(item, event) {
      var value = item.value != null ? item.value : item.label;
      if (item.onClick) item.onClick(item, event);
      if (api.onSelect) api.onSelect(value, item, event);
      trigger.dispatchEvent(new CustomEvent('pana:select', {bubbles: true, detail: {value: value, item: item}}));
    }

    function choose(row, event) {
      if (!row || row.getAttribute('aria-disabled') === 'true') return;
      var role = row.getAttribute('role');
      var item = row._item;
      if (row._sub) return openSub(row, true);
      if (role === 'menuitemcheckbox') {
        item.checked = row.getAttribute('aria-checked') !== 'true';
        row.setAttribute('aria-checked', String(item.checked));
        return emit(item, event);
      }
      if (role === 'menuitemradio') {
        if (row.getAttribute('aria-checked') === 'true') return;
        rows(row.closest('.pana-menu')).forEach(function (r) {
          if (r.parentNode === row.parentNode && r.getAttribute('role') === 'menuitemradio') {
            r.setAttribute('aria-checked', 'false');
            r._item.checked = false;
          }
        });
        row.setAttribute('aria-checked', 'true');
        item.checked = true;
        return emit(item, event);
      }
      close();
      emit(item, event);
    }

    layer.addEventListener('click', function (e) {
      var row = e.target.closest(ROW);
      if (row && !row._sub) choose(row, e);
      else if (row && e.target.closest('.pana-menu') === row.closest('.pana-menu')) openSub(row, e.detail === 0);
    });
    layer.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'touch') return;
      var row = e.target.closest(ROW);
      if (!row || document.activeElement === row) return;
      row.focus({preventScroll: true});
      closeSubs(row.closest('.pana-menu'), row);
      if (row._sub) openSub(row, false);
    });
    list.addEventListener('pointerleave', function (e) {
      if (e.pointerType !== 'touch' && list.contains(document.activeElement) && !list.querySelector('[aria-expanded=true]')) {
        list.focus({preventScroll: true});
      }
    });
    layer.addEventListener('keydown', function (e) {
      var panel = document.activeElement.closest('.pana-menu') || list;
      var all = rows(panel);
      var i = all.indexOf(document.activeElement);
      var cur = all[i];
      var parentRow = panel === list ? null : panel.parentNode;
      if (!legacyUI || e.key === 'Escape') e.stopPropagation();
      function go(j) { e.preventDefault(); if (!all.length) return; closeSubs(panel); all[(j + all.length) % all.length].focus(); }
      switch (e.key) {
        case 'ArrowDown': go(i < 0 ? 0 : i + 1); break;
        case 'ArrowUp': go(i < 0 ? -1 : i - 1); break;
        case 'Home': case 'PageUp': go(0); break;
        case 'End': case 'PageDown': go(-1); break;
        case 'ArrowRight':
          if (cur && cur._sub) { e.preventDefault(); openSub(cur, true); }
          break;
        case 'ArrowLeft':
          if (parentRow) { e.preventDefault(); closeSubs(parentRow.closest('.pana-menu')); parentRow.focus(); }
          break;
        case 'Enter': case ' ':
          e.preventDefault();
          if (!e.repeat && cur) choose(cur, e);
          break;
        case 'Escape':
          e.preventDefault();
          if (parentRow) { closeSubs(parentRow.closest('.pana-menu')); parentRow.focus(); } else close();
          break;
        case 'Tab': close(); break; // Tab moves on from the trigger
        default:
          var j = findByTyping(e.key, all.map(function (r) { return r.querySelector('.pana-menu__label').textContent; }), i);
          if (j >= 0) { e.preventDefault(); all[j].focus(); }
      }
    });

    trigger._panaMenu = api;
    return api;
  }

  function init(root) {
    (root || document).querySelectorAll('[data-pana-menu]').forEach(function (t) {
      attach(t, JSON.parse(t.getAttribute('data-pana-menu')));
    });
  }

  window.PanaMenu = {attach: attach, init: init};
})();
