/* Chat behaviour (layout, message list, composer, input, and send button). Vanilla, no model behind it:
   - Composer: Enter sends, Shift+Enter is a new line, the placeholder hides once there is text,
     Send is aria-disabled while empty. Sending fires "pana-chat-send" {detail:{text, html}} on the
     composer and clears it. Pasted content is inserted as plain text.
   - Layout: the scroll button shows once you are more than 80px above the bottom; clicking it
     scrolls down. While you are at the bottom the view stays pinned as content grows
     (ResizeObserver). PanaChat.append(log, node) adds a message and stays pinned to the bottom if you were.
 */
(function () {
  'use strict';
  var NEAR = 80;
  function q(r, s) { return r.querySelector(s); }
  function layoutOf(el) { return el.closest('.pana-chat-layout'); }
  function atBottom(l) { return l.scrollHeight - l.scrollTop - l.clientHeight <= NEAR; }
  function syncScroll(l) {
    var b = q(l, '.pana-chat-layout__scroll'); if (!b) return;
    if (atBottom(l)) { b.removeAttribute('data-visible'); b.removeAttribute('data-new'); b.setAttribute('inert', ''); }
    else { b.setAttribute('data-visible', ''); b.removeAttribute('inert'); }
  }
  function scrollDown(l, smooth) {
    l._stuck = true;
    var reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
    l.scrollTo({ top: l.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  }
  function fieldOf(c) { return q(c, '.pana-chat-composer-input__field'); }
  function text(f) { return f.innerText.replace(/ /g, ' ').replace(/\n$/, ''); }
  function syncComposer(c) {
    var f = fieldOf(c); if (!f) return;
    var empty = !text(f).trim();
    if (empty && f.innerHTML !== '') f.innerHTML = '';
    var box = f.parentNode; if (empty) box.setAttribute('data-empty', ''); else box.removeAttribute('data-empty');
    var s = q(c, '.pana-chat-send-button');
    if (s && s.dataset.state !== 'stop') s.setAttribute('aria-disabled', empty ? 'true' : 'false');
  }
  function send(c) {
    var f = fieldOf(c); if (!f) return;
    var t = text(f).trim(); if (!t) return;
    if (c.getAttribute('aria-disabled') === 'true') return;
    var html = f.innerHTML;
    c.dispatchEvent(new CustomEvent('pana-chat-send', { bubbles: true, detail: { text: t, html: html } }));
    f.innerHTML = ''; syncComposer(c); f.focus();
  }
  function append(log, node) {
    var l = layoutOf(log), stick = !l || atBottom(l);
    (q(log, '.pana-chat-message-list__items') || log).appendChild(node);
    if (l) { if (stick) scrollDown(l, false); else { var b = q(l, '.pana-chat-layout__scroll'); if (b) b.setAttribute('data-new', ''); } syncScroll(l); }
    return node;
  }

  document.addEventListener('keydown', function (e) {
    var f = e.target.closest && e.target.closest('.pana-chat-composer-input__field'); if (!f) return;
    if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(f.closest('.pana-chat-composer')); }
  });
  document.addEventListener('input', function (e) {
    var c = e.target.closest && e.target.closest('.pana-chat-composer'); if (c) syncComposer(c);
  });
  document.addEventListener('paste', function (e) {
    var f = e.target.closest && e.target.closest('.pana-chat-composer-input__field'); if (!f) return;
    e.preventDefault(); document.execCommand('insertText', false, (e.clipboardData || window.clipboardData).getData('text/plain'));
  });
  document.addEventListener('click', function (e) {
    var s = e.target.closest('.pana-chat-send-button');
    if (s) { if (s.getAttribute('aria-disabled') === 'true') return; var c = s.closest('.pana-chat-composer');
      if (s.dataset.state === 'stop') { c.dispatchEvent(new CustomEvent('pana-chat-stop', { bubbles: true })); return; }
      send(c); return; }
    var sb = e.target.closest('.pana-chat-layout__scroll button'); if (sb) { scrollDown(layoutOf(sb), true); return; }
    var surf = e.target.closest('.pana-chat-composer__surface');
    if (surf && !e.target.closest('button, a, [contenteditable="true"]')) { var fl = fieldOf(surf); if (fl) fl.focus(); }
  });
  function init() {
    document.querySelectorAll('.pana-chat-layout').forEach(function (l) {
      /* Stay pinned while content grows (images, fonts, streaming) as long as the reader was at the bottom */
      /* Only a scroll toward the top unpins; growth and anchoring only ever push scrollTop down */
      l._stuck = true; l._top = 0;
      l.addEventListener('scroll', function () {
        if (atBottom(l)) l._stuck = true; else if (l.scrollTop < l._top - 1) l._stuck = false;
        l._top = l.scrollTop; syncScroll(l);
      }, { passive: true });
      var inner = q(l, '.pana-chat-layout__inner');
      if (inner && window.ResizeObserver) new ResizeObserver(function () { if (l._stuck) l.scrollTop = l.scrollHeight; syncScroll(l); }).observe(inner);
      scrollDown(l, false); syncScroll(l);
    });
    document.querySelectorAll('.pana-chat-composer').forEach(syncComposer);
  }
  window.PanaChat = { append: append, send: send, sync: syncComposer, scrollToBottom: scrollDown };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
