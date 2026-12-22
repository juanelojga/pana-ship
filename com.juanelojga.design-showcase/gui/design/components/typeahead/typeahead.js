/* Typeahead: PanaTypeahead.attach(root, source, onSelect). source(q) returns [{label, description?, value?}]. */
(function () {
  var uid = 0;
  function attach(root, source, onSelect) {
    var input = root.querySelector('.pana-typeahead__input');
    var list = root.querySelector('.pana-typeahead__list');
    var items = [], active = -1;
    if (!list.id) list.id = 'pana-typeahead-' + (++uid);
    input.setAttribute('aria-controls', list.id);
    var canPop = typeof list.showPopover === 'function';
    if (canPop) list.setAttribute('popover', 'manual');
    function place() {
      if (list.hidden) return;
      var r = root.getBoundingClientRect(), gap = 4, vh = window.innerHeight;
      list.style.left = r.left + 'px'; list.style.width = r.width + 'px';
      var below = vh - r.bottom - gap, above = r.top - gap;
      if (below < 160 && above > below) { list.style.top = 'auto'; list.style.bottom = (vh - r.top + gap) + 'px'; list.style.maxHeight = Math.min(300, above - 8) + 'px'; }
      else { list.style.bottom = 'auto'; list.style.top = (r.bottom + gap) + 'px'; list.style.maxHeight = Math.min(300, below - 8) + 'px'; }
    }
    function show() {
      list.hidden = false;
      if (canPop && !list.matches(':popover-open')) try { list.showPopover(); } catch (e) {}
      place();
      window.addEventListener('scroll', place, true); window.addEventListener('resize', place);
    }
    function close() {
      window.removeEventListener('scroll', place, true); window.removeEventListener('resize', place);
      if (canPop && list.matches(':popover-open')) try { list.hidePopover(); } catch (e) {}
      list.hidden = true; input.setAttribute('aria-expanded', 'false'); input.removeAttribute('aria-activedescendant'); active = -1; }
    function mark(i) {
      var opts = list.querySelectorAll('[role=option]');
      opts.forEach(function (o, j) { o.setAttribute('aria-selected', String(j === i)); });
      active = i;
      if (opts[i]) { input.setAttribute('aria-activedescendant', opts[i].id); opts[i].scrollIntoView({ block: 'nearest' }); }
    }
    function pick(i) { var it = items[i]; if (!it) return; input.value = it.label; close(); if (onSelect) onSelect(it); }
    function render() {
      var q = input.value.trim();
      if (!q) return close();
      items = source(q) || [];
      list.textContent = '';
      if (!items.length) {
        var e = document.createElement('div'); e.className = 'pana-typeahead__empty'; e.textContent = 'No results';
        list.appendChild(e);
      }
      items.forEach(function (it, i) {
        var o = document.createElement('div');
        o.className = 'pana-typeahead__option'; o.setAttribute('role', 'option'); o.id = list.id + '-' + i;
        o.setAttribute('aria-selected', 'false');
        var t = document.createElement('span'); t.className = 'pana-typeahead__option-text';
        var l = document.createElement('span'); l.textContent = it.label; t.appendChild(l);
        if (it.description) { var d = document.createElement('span'); d.className = 'pana-typeahead__option-description'; d.textContent = it.description; t.appendChild(d); }
        o.appendChild(t);
        o.addEventListener('mousedown', function (ev) { ev.preventDefault(); pick(i); });
        list.appendChild(o);
      });
      show(); input.setAttribute('aria-expanded', 'true');
    }
    input.addEventListener('input', render);
    input.addEventListener('blur', close);
    input.addEventListener('keydown', function (e) {
      if (list.hidden) return;
      if (e.key === 'ArrowDown') { e.preventDefault(); mark(Math.min(items.length - 1, active + 1)); }
      else if (e.key === 'ArrowUp') { e.preventDefault(); mark(Math.max(0, active - 1)); }
      else if (e.key === 'Enter' && active > -1) { e.preventDefault(); pick(active); }
      else if (e.key === 'Escape') { e.preventDefault(); close(); }
    });
    return { close: close };
  }
  window.PanaTypeahead = { attach: attach };
})();
