/* List inline edit: one click anywhere on an editable row enters edit mode, caret at the click point.
   Mark rows with data-edit (and tabindex="0" for keyboard). On click / Enter / Space on the row
   (not on a button, link or field inside it), the row fires "pana-list-edit" (bubbles) with
   detail.offset = caret offset into the row's .pana-list__title text (null = end).
   The handler swaps the title for <textarea class="pana-list__edit"> and calls
   PanaList.focusEdit(textarea, offset) synchronously, inside the same click, so the caret lands. */
(function () {
  function caretOffset(title, x, y) {
    if (!title || x == null) return null;
    var node, off, p;
    if (document.caretPositionFromPoint) { p = document.caretPositionFromPoint(x, y); if (p) { node = p.offsetNode; off = p.offset; } }
    else if (document.caretRangeFromPoint) { p = document.caretRangeFromPoint(x, y); if (p) { node = p.startContainer; off = p.startOffset; } }
    if (!node || !title.contains(node)) return null;
    var r = document.createRange(); r.selectNodeContents(title); r.setEnd(node, off);
    return r.toString().length;
  }
  function focusEdit(field, offset) {
    var n = field.value.length, o = offset == null || offset > n ? n : Math.max(0, offset);
    field.focus({ preventScroll: true });
    field.setSelectionRange(o, o);
  }
  function rowOf(e) {
    var t = e.target;
    if (!(t instanceof Element)) return null;
    var li = t.closest('.pana-list__item[data-edit]');
    if (!li || li.classList.contains('pana-list__item--editing') || li.getAttribute('aria-disabled') === 'true') return null;
    var ctl = t.closest('button, a, input, textarea, select, [contenteditable="true"]');
    if (ctl && ctl !== li && li.contains(ctl)) return null;
    return li;
  }
  function fire(li, offset) { li.dispatchEvent(new CustomEvent('pana-list-edit', { bubbles: true, detail: { offset: offset } })); }
  // Keep the press from moving focus or starting a text selection: otherwise an open edit
  // blurs (saves, re-renders) on mousedown and the click lands on a detached row.
  document.addEventListener('mousedown', function (e) { if (e.button === 0 && rowOf(e)) e.preventDefault(); });
  document.addEventListener('click', function (e) {
    if (e.button !== 0 || e.defaultPrevented) return;
    var li = rowOf(e); if (!li) return;
    var open = document.activeElement;
    if (open && open.classList && open.classList.contains('pana-list__edit') && !li.contains(open)) {
      var list = li.parentElement, idx = Array.prototype.indexOf.call(list.children, li), x = e.clientX, y = e.clientY;
      var off0 = caretOffset(li.querySelector('.pana-list__title'), x, y);
      open.blur();
      if (!li.isConnected) {
        if (!list.id || !document.getElementById(list.id)) return;
        li = document.getElementById(list.id).children[idx];
        if (!li || !li.matches('[data-edit]')) return;
      }
      return fire(li, off0);
    }
    var sel = window.getSelection && window.getSelection();
    if (sel && !sel.isCollapsed && li.contains(sel.anchorNode)) sel.removeAllRanges();
    fire(li, caretOffset(li.querySelector('.pana-list__title'), e.clientX, e.clientY));
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    var li = rowOf(e); if (!li || e.target !== li) return;
    e.preventDefault(); fire(li, null);
  });
  window.PanaList = { caretOffset: caretOffset, focusEdit: focusEdit };
})();
