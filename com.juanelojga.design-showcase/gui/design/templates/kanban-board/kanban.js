/* PanaKanban: hydrates the Kanban template markup and keeps it in sync
 * with a flat item list. Composes DS components (Card, Badge, Button, StatusDot,
 * EmptyState, Selector, Dropdown menu, Tooltip, Drag); the template owns only layout.
 *
 * PanaKanban.mount({root, items?, sprint?, onChange?(items), onSprint?(v), onAdd?()})
 *   -> {getItems, setItems, moveItem}
 */
(function () {
  'use strict';
  var COLUMNS = [
    {id: 'todo', title: 'To-do', tooltip: 'Items assigned to this sprint, waiting to be picked up.'},
    {id: 'in-progress', title: 'In progress', tooltip: 'Items currently in progress.'},
    {id: 'in-review', title: 'In review', tooltip: 'Items waiting for your review.'},
    {id: 'done', title: 'Done', tooltip: 'Items that have been handled.'}
  ];
  var PRIORITY = {high: {label: 'High', variant: 'red'}, medium: {label: 'Medium', variant: ''}, low: {label: 'Low', variant: ''}};
  var DOT = {todo: '', 'in-progress': 'accent', 'in-review': 'accent', done: 'success'};
  var EMPTY = {todo: ['To-do is empty', 'Items pulled into this sprint appear here.'], 'in-progress': ['Nothing in progress', 'Items being worked on appear here.'],
    'in-review': ['Nothing in review', 'Items awaiting your review appear here.'], done: ['Nothing done yet', 'Completed items appear here.']};
  var INITIAL_ITEMS = [
    {id: 't1', column: 'todo', ref: 'Task 4821', priority: 'low', title: 'Draft project kickoff brief', description: 'Write a short brief outlining goals, scope, and success criteria for the upcoming project.', lastEdited: '2h ago', dueDate: 'Jul 8'},
    {id: 't2', column: 'todo', ref: 'Task 4842', priority: 'low', title: 'Collect feedback from stakeholders', description: 'Gather input from key stakeholders and summarize the main themes for the next review.', lastEdited: '1d ago', dueDate: 'Jul 11'},
    {id: 'p1', column: 'in-progress', ref: 'Task 4825', priority: 'high', title: 'Design the landing page layout', description: 'Create a first-pass layout for the landing page and share it for early feedback.', lastEdited: '18m ago', dueDate: 'Jul 3'},
    {id: 'p2', column: 'in-progress', ref: 'Task 4833', priority: 'medium', title: 'Set up the project workspace', description: 'Configure the shared workspace and invite the team so everyone has access.', lastEdited: '5m ago', dueDate: 'Jul 4'},
    {id: 'r1', column: 'done', ref: 'Task 4788', priority: 'low', title: 'Write the weekly status update', description: 'Summarize progress, blockers, and next steps in a short update for the team.', lastEdited: 'Yesterday', dueDate: 'Jul 1'},
    {id: 'r2', column: 'done', ref: 'Task 4789', priority: 'high', title: 'Prepare the demo walkthrough', description: 'Put together a short walkthrough covering the main features for the demo.', lastEdited: '3d ago', dueDate: 'Jun 30'},
    {id: 'r3', column: 'done', ref: 'Task 4790', priority: 'medium', title: 'Review and merge open changes', description: 'Go through the pending changes, leave comments, and merge the ones that are ready.', lastEdited: '4d ago', dueDate: 'Jun 28'}
  ];
  var SPRINTS = [{value: '003', label: 'Sprint 003'}, {value: '002', label: 'Sprint 002'}, {value: '001', label: 'Sprint 001'}];

  function icons(root) {
    root.querySelectorAll('[data-icon-slot]').forEach(function (el) {
      var html = PanaIcons.svg(el.getAttribute('data-icon-slot'), el.getAttribute('data-icon-class') || 'pana-icon pana-icon--sm');
      if (el.tagName === 'SPAN' && !el.classList.length) el.outerHTML = html;
      else { el.insertAdjacentHTML('afterbegin', html); el.removeAttribute('data-icon-slot'); el.removeAttribute('data-icon-class'); }
    });
    return root;
  }
  function tpl(name) { return document.querySelector('template[data-kb-' + name + '-tpl]').content.firstElementChild.cloneNode(true); }

  function mount(o) {
    var root = o.root;
    var items = (o.items || INITIAL_ITEMS).map(function (x) { return Object.assign({}, x); });
    var board = root.querySelector('[data-kb-board]'), scroller = board;
    var toolbar = root.querySelector('[role="toolbar"]');
    var totalBadge = toolbar.querySelector('[data-kb-total]');
    var cols = {};
    icons(toolbar);
    COLUMNS.forEach(function (meta) {
      var c = icons(tpl('column'));
      c.setAttribute('data-kb-column', meta.id);
      var dot = c.querySelector('.pana-status-dot');
      if (DOT[meta.id]) dot.classList.add('pana-status-dot--' + DOT[meta.id]);
      dot.setAttribute('aria-label', meta.title + ' status');
      c.querySelector('[data-kb-title]').textContent = meta.title;
      var info = c.querySelector('.kb-info');
      info.setAttribute('aria-label', meta.tooltip);
      PanaTooltip.attach(info, meta.tooltip);
      var empty = icons(tpl('empty'));
      empty.querySelector('.pana-empty-state__title').textContent = EMPTY[meta.id][0];
      empty.querySelector('.pana-empty-state__description').textContent = EMPTY[meta.id][1];
      board.appendChild(c);
      cols[meta.id] = {meta: meta, el: c, host: c.querySelector('[data-kb-host]'), count: c.querySelector('[data-kb-count]'), empty: empty, list: null};
    });
    toolbar.querySelectorAll('button.pana-icon-button[aria-label]').forEach(function (b) { PanaTooltip.attach(b, b.getAttribute('aria-label')); });

    function moveTargets(item) {
      return COLUMNS.filter(function (c) { return c.id !== item.column; }).map(function (c) { return {label: 'Move to ' + c.title, value: 'move:' + c.id}; });
    }
    function buildCard(item) {
      var card = icons(tpl('card'));
      card.setAttribute('data-kb-card', item.id);
      card.querySelector('[data-kb-ref]').textContent = item.ref;
      var p = PRIORITY[item.priority] || PRIORITY.low;
      var pb = card.querySelector('[data-kb-priority]');
      pb.textContent = p.label; if (p.variant) pb.classList.add('pana-badge--' + p.variant);
      card.querySelector('[data-kb-title]').textContent = item.title;
      card.querySelector('[data-kb-desc]').textContent = item.description;
      card.querySelector('[data-kb-meta]').textContent = 'Edited ' + item.lastEdited + ' · Due ' + item.dueDate;
      var trig = card.querySelector('button[aria-haspopup="menu"]');
      PanaTooltip.attach(trig, trig.getAttribute('aria-label'));
      PanaMenu.attach(trig, [{label: 'Open', value: 'open'}, {label: 'Assign to me', value: 'assign'}, {type: 'divider'}].concat(moveTargets(item)), function (v) {
        if (String(v).indexOf('move:') === 0) moveItem(item.id, v.slice(5));
        else if (o.onAction) o.onAction(v, item);
      }, {align: 'end'});
      return card;
    }
    function byColumn(id) { return items.filter(function (it) { return it.column === id; }); }
    function render() {
      COLUMNS.forEach(function (m) {
        var c = cols[m.id], its = byColumn(m.id);
        c.host.innerHTML = '';
        c.list = document.createElement('div');
        c.list.className = 'kb-card-list';
        its.forEach(function (it) { c.list.appendChild(buildCard(it)); });
        c.host.appendChild(c.list);
        c.emptyEl = c.empty.cloneNode(true);
        c.host.appendChild(c.emptyEl);
        c.count.textContent = its.length;
      });
      totalBadge.textContent = String(items.length);
      refreshEmpties();
    }
    // An empty column shows its EmptyState unless the landing placeholder is in it.
    function refreshEmpties() {
      COLUMNS.forEach(function (m) {
        var c = cols[m.id];
        var visible = c.list.querySelectorAll('[data-kb-card]:not([data-pana-dragging])').length;
        var ghost = c.list.querySelector('.pana-drag-ghost');
        var showEmpty = visible === 0 && !ghost;
        c.emptyEl.style.display = showEmpty ? '' : 'none';
        c.list.style.display = showEmpty ? 'none' : '';
      });
    }
    function changed() { render(); if (o.onChange) o.onChange(items.map(function (x) { return Object.assign({}, x); })); }
    function moveItem(id, to) {
      items = items.map(function (it) { return it.id === id ? Object.assign({}, it, {column: to}) : it; });
      changed();
    }
    // Land at the resolved slot, others keep relative order.
    function commitDrag(id, target) {
      var moved = items.filter(function (it) { return it.id === id; })[0]; if (!moved) return;
      var rest = items.filter(function (it) { return it.id !== id; });
      var updated = Object.assign({}, moved, {column: target.list});
      var anchor = rest.filter(function (it) { return it.column === target.list; })[target.index];
      if (!anchor) items = rest.concat([updated]);
      else { var at = rest.indexOf(anchor); items = rest.slice(0, at).concat([updated], rest.slice(at)); }
      changed();
    }
    PanaDrag.attach({
      root: scroller, scroller: scroller,
      itemSelector: '[data-kb-card]',
      getId: function (e) { return e.getAttribute('data-kb-card'); },
      lists: function () { return COLUMNS.map(function (m) { return {id: m.id, el: cols[m.id].host}; }); },
      itemsIn: function (id) { return Array.prototype.slice.call(cols[id].list.querySelectorAll('[data-kb-card]')); },
      ghostHost: function (id) { return cols[id].list; },
      onStart: refreshEmpties, onMove: refreshEmpties, onCancel: refreshEmpties,
      onDrop: commitDrag
    });
    // Toolbar: sprint selector, icon buttons, add task.
    var combo = toolbar.querySelector('[role="combobox"]');
    PanaSelector.attach(combo, o.sprints || SPRINTS, o.sprint || '003', function (v) { if (o.onSprint) o.onSprint(v); });
    var addBtn = toolbar.querySelector('[data-kb-add]');
    if (addBtn && o.onAdd) addBtn.addEventListener('click', function () {
      var it = o.onAdd(items); if (it) { items = items.concat([it]); changed(); }
    });
    render();
    return {getItems: function () { return items.slice(); }, setItems: function (x) { items = x.slice(); render(); }, moveItem: moveItem};
  }
  window.PanaKanban = {mount: mount, INITIAL_ITEMS: INITIAL_ITEMS, COLUMNS: COLUMNS};
})();
