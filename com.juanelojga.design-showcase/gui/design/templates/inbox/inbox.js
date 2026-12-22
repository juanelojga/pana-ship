/* Inbox template behavior on fake data (data.js). */
(function () {
  var D = window.INBOX_DATA, PER = 15;
  var state = { folder: 'inbox', page: 1, open: null, query: '' };
  var $ = function (id) { return document.getElementById(id); };
  var trash = [];
  var CHEV = '<svg class="pana-collapsible__chevron" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function initials(n) { return n.split(' ').map(function (p) { return p[0]; }).join('').slice(0, 2); }
  function inline(s) {
    return esc(s).replace(/`([^`]+)`/g, '<code>$1</code>').replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
      .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>');
  }
  function markdown(src) {
    return src.split(/\n\n+/).map(function (b) {
      var lines = b.split('\n');
      if (lines.every(function (l) { return /^- /.test(l); })) return '<ul>' + lines.map(function (l) { return '<li>' + inline(l.slice(2)) + '</li>'; }).join('') + '</ul>';
      if (lines.every(function (l) { return /^\d+\. /.test(l); })) return '<ol>' + lines.map(function (l) { return '<li>' + inline(l.replace(/^\d+\. /, '')) + '</li>'; }).join('') + '</ol>';
      if (/^> /.test(b)) return '<blockquote>' + inline(b.replace(/^> /gm, '')) + '</blockquote>';
      return '<p>' + lines.map(inline).join('<br>') + '</p>';
    }).join('');
  }
  function inFolder(t) {
    if (t.deleted) return state.folder === 'trash';
    if (state.folder === 'starred') return t.starred;
    return t.folder === state.folder && !t.archived;
  }
  function visible() {
    var q = state.query.toLowerCase();
    return D.threads.filter(function (t) {
      return inFolder(t) && (!q || (t.subject + ' ' + t.from + ' ' + t.snippet).toLowerCase().indexOf(q) > -1);
    });
  }
  function counts() {
    document.querySelectorAll('[data-count]').forEach(function (el) {
      var f = el.dataset.count, n = D.threads.filter(function (t) { return !t.deleted && !t.archived && t.unread && (f === 'starred' ? t.starred : t.folder === f); }).length;
      el.textContent = f === 'inbox' || f === 'starred' ? (n || '') : '';
    });
  }
  function renderList() {
    var all = visible(), pages = Math.max(1, Math.ceil(all.length / PER));
    state.page = Math.min(state.page, pages);
    var start = (state.page - 1) * PER, rows = all.slice(start, start + PER), ul = $('threads');
    ul.textContent = '';
    if (!rows.length) { ul.innerHTML = '<li class="inbox__no-results">' + (state.query ? 'No conversations match “' + esc(state.query) + '”' : 'Nothing here') + '</li>'; }
    rows.forEach(function (t) {
      var li = document.createElement('li');
      li.className = 'pana-list__item' + (t.unread ? ' pana-list__item--unread' : '');
      li.tabIndex = 0; li.dataset.id = t.id; li.setAttribute('aria-label', t.from + ', ' + t.subject);
      if (state.open === t.id) li.setAttribute('aria-current', 'true');
      li.innerHTML = '<span class="pana-list__start"><span class="pana-avatar" role="img" aria-label="' + esc(t.from) + '"><span class="pana-avatar__initials">' + initials(t.from) + '</span></span></span>' +
        '<span class="pana-list__content"><span class="inbox__row-top"><span class="pana-list__title">' + esc(t.from) + '</span>' +
        '<time class="inbox__time" datetime="' + t.at + '">' + fmtTime(t.at, false) + '</time></span>' +
        '<span class="inbox__row-subject">' + esc(t.subject) + '</span><span class="pana-list__description">' + esc(t.snippet) + '</span></span>';
      PanaContextMenu.attach(li, [{ label: 'Open', value: 'open' }, { label: t.unread ? 'Mark as read' : 'Mark as unread', value: 'unread' },
        { label: t.starred ? 'Unstar' : 'Star', value: 'star' }, { label: 'Archive', value: 'archive' }, { type: 'divider' },
        { label: 'Delete', value: 'delete', destructive: true }], function (v) { act(v, t); });
      ul.appendChild(li);
    });
    var pager = $("pager"); pager.dataset.pages = pages; pager.dataset.page = state.page;
    pager.querySelector('.pana-pagination__input').max = pages;
    $('pager-total').textContent = 'of ' + pages;
    $('pager-summary').textContent = all.length ? (start + 1) + '–' + (start + rows.length) + ' of ' + all.length : '0 of 0';
    var steps = pager.querySelectorAll('.pana-pagination__step');
    steps[0].disabled = state.page <= 1; steps[1].disabled = state.page >= pages;
    pager.querySelector('.pana-pagination__input').value = state.page;
    counts();
  }
  function fmtTime(at, full) {
    var d = new Date(at); if (isNaN(d)) return '';
    var time = d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
    var date = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    if (full) return date + ', ' + time;
    return d.toDateString() === new Date().toDateString() ? time : date;
  }
  function find(id) { return D.threads.filter(function (t) { return t.id === id; })[0]; }
  function openThread(id) {
    var t = find(id); if (!t) return;
    state.open = id; t.unread = false;
    $('reader-empty').hidden = true; $('thread').hidden = false;
    $('subject').textContent = t.subject;
    $('people').innerHTML = t.participants.slice(0, 3).map(function (p) {
      return '<span class="pana-avatar" role="img" aria-label="' + esc(p) + '"><span class="pana-avatar__initials">' + initials(p) + '</span></span>';
    }).join('') + (t.participants.length > 3 ? '<span class="pana-avatar-group__more" role="img" aria-label="' + (t.participants.length - 3) + ' more">+' + (t.participants.length - 3) + '</span>' : '');
    $('messages').innerHTML = t.messages.map(function (m, i) {
      var last = i === t.messages.length - 1;
      return '<details class="pana-collapsible pana-collapsible--sm"' + (last ? ' open' : '') + '><summary class="pana-collapsible__trigger"><span class="pana-collapsible__title inbox__msg-from"><b>' + esc(m.from) + '</b><span class="inbox__msg-email">' + esc(m.email) + '</span></span>' +
        '<time class="inbox__time" datetime="' + m.at + '">' + fmtTime(m.at, true) + '</time>' + CHEV + '</summary>' +
        '<div class="pana-collapsible__content"><div class="pana-markdown" role="document">' + markdown(m.body) + '</div></div></details>';
    }).join('');
    var box = $('reply-tokens');
    box.querySelectorAll('.pana-token').forEach(function (x) { x.remove(); });
    PanaTokenizer.add(box, t.email);
    document.body.dataset.view = 'thread';
    $('reader').scrollTop = 0;
    renderList();
  }
  function closeThread() {
    state.open = null; $('thread').hidden = true; $('reader-empty').hidden = false;
    document.body.dataset.view = 'list'; renderList();
  }
  function remove(t, how) {
    t[how] = true;
    var wasOpen = state.open === t.id;
    if (wasOpen) closeThread(); else renderList();
    PanaToast.show({ message: how === 'deleted' ? 'Conversation moved to Trash' : 'Conversation archived', action: 'Undo',
      onAction: function () { t[how] = false; renderList(); if (wasOpen) openThread(t.id); PanaToast.show({ message: 'Restored', duration: 2500 }); } });
  }
  var pendingDelete = null;
  function act(v, t) {
    if (v === 'open') openThread(t.id);
    else if (v === 'unread') { t.unread = !t.unread; renderList(); }
    else if (v === 'star') { t.starred = !t.starred; renderList(); }
    else if (v === 'archive') remove(t, 'archived');
    else if (v === 'delete') { pendingDelete = t; $('confirm-delete').returnValue = ''; $('confirm-delete').showModal(); }
  }
  $('confirm-delete').addEventListener('close', function () {
    var t = pendingDelete || (state.open && find(state.open));
    pendingDelete = null;
    if (this.returnValue === 'confirm' && t) remove(t, 'deleted');
  });
  $('archive').addEventListener('click', function () { if (state.open) remove(find(state.open), 'archived'); });
  $('back').addEventListener('click', closeThread);
  $('threads').addEventListener('click', function (e) { var li = e.target.closest('.pana-list__item[data-id]'); if (li) openThread(li.dataset.id); });
  $('threads').addEventListener('keydown', function (e) {
    var li = e.target.closest('.pana-list__item[data-id]'); if (!li) return;
    if (e.key === 'Enter') openThread(li.dataset.id);
    else if (e.key === 'ArrowDown' && li.nextElementSibling) { e.preventDefault(); li.nextElementSibling.focus(); }
    else if (e.key === 'ArrowUp' && li.previousElementSibling) { e.preventDefault(); li.previousElementSibling.focus(); }
  });
  $('pager').addEventListener('pana-page', function (e) { if (e.detail.page !== state.page) { state.page = e.detail.page; renderList(); $('threads').scrollTop = 0; } });
  document.querySelectorAll('[data-folder]').forEach(function (a) {
    a.addEventListener('click', function (e) {
      e.preventDefault(); state.folder = a.dataset.folder; state.page = 1;
      document.querySelectorAll('[data-folder]').forEach(function (b) { if (b.dataset.folder === state.folder) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
      $('folder-title').textContent = a.querySelector('.pana-side-nav__text').textContent;
      var d = $('nav-drawer'); if (d.open) d.close();
      closeThread();
    });
  });
  var searchInput = document.querySelector('#search .pana-typeahead__input');
  var searchToggle = $('search-toggle'), searchOpen = $('search-open');
  function setSearch(open) {
    if (open) searchToggle.setAttribute('data-open', ''); else searchToggle.removeAttribute('data-open');
    searchOpen.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open) searchInput.focus(); else searchOpen.focus();
  }
  searchOpen.addEventListener('click', function () { setSearch(true); });
  searchInput.addEventListener('keydown', function (e) {
    if (e.key === 'Escape' && !searchInput.value) setSearch(false);
  });
  searchInput.addEventListener('blur', function () {
    setTimeout(function () { if (!searchInput.value && !searchToggle.contains(document.activeElement)) { searchToggle.removeAttribute('data-open'); searchOpen.setAttribute('aria-expanded', 'false'); } }, 150);
  });
  PanaTypeahead.attach($('search'), function (q) {
    q = q.toLowerCase(); var seen = {};
    return D.threads.filter(function (t) { return !t.deleted && (t.subject + ' ' + t.from).toLowerCase().indexOf(q) > -1 && !seen[t.subject] && (seen[t.subject] = 1); })
      .slice(0, 6).map(function (t) { return { label: t.subject, description: t.from, id: t.id }; });
  }, function (it) { openThread(it.id); });
  searchInput.addEventListener('input', function () { state.query = searchInput.value.trim(); state.page = 1; renderList(); });
  $('refresh').addEventListener('click', function () {
    var l = $('loading'); l.hidden = false; $('threads').setAttribute('aria-busy', 'true');
    setTimeout(function () { l.hidden = true; $('threads').removeAttribute('aria-busy'); renderList(); PanaToast.show({ message: 'Inbox is up to date', duration: 2500 }); }, 900);
  });
  $('reply').addEventListener('submit', function (e) {
    e.preventDefault();
    var body = $('reply-body');
    if (!body.value.trim()) { body.focus(); return; }
    body.value = ''; PanaTextArea.fit(body);
    var files = this.querySelector('.pana-file-input__files'); if (files) files.textContent = '';
    this.querySelector('[data-pana-file-input]')._files = [];
    PanaToast.show({ message: 'Reply sent (demo, nothing left this page)', duration: 3000 });
  });
  window.addEventListener('resize', function () { if (innerWidth >= 768) { var d = $('nav-drawer'); if (d.open) d.close(); } });
  renderList();
  if (innerWidth >= 768) openThread(D.threads[0].id);
})();
