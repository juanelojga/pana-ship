/* Tokenizer behavior on [data-pana-tokenizer]. PanaTokenizer.add(el, value) / values(el). */
(function () {
  var X = '<svg width="12" height="12" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';
  function values(box) { return [].map.call(box.querySelectorAll('.pana-token__label'), function (l) { return l.textContent; }); }
  function emit(box) { box.dispatchEvent(new CustomEvent('pana-tokens', { bubbles: true, detail: { values: values(box) } })); }
  function add(box, v) {
    v = String(v).trim();
    if (!v || values(box).indexOf(v) > -1) return;
    var t = document.createElement('span');
    t.className = 'pana-token';
    var l = document.createElement('span'); l.className = 'pana-token__label'; l.textContent = v;
    var b = document.createElement('button'); b.type = 'button'; b.className = 'pana-token__remove';
    b.setAttribute('aria-label', 'Remove ' + v); b.innerHTML = X;
    t.append(l, b);
    box.insertBefore(t, box.querySelector('.pana-tokenizer__input'));
    emit(box);
  }
  document.addEventListener('keydown', function (e) {
    var input = e.target.closest && e.target.closest('.pana-tokenizer__input');
    if (!input) return;
    var box = input.closest('[data-pana-tokenizer]');
    if (!box) return;
    if ((e.key === 'Enter' || e.key === ',' || (e.key === 'Tab' && input.value)) && input.value.trim()) {
      e.preventDefault(); add(box, input.value); input.value = '';
    } else if (e.key === 'Backspace' && !input.value) {
      var toks = box.querySelectorAll('.pana-token');
      if (toks.length) { toks[toks.length - 1].remove(); emit(box); }
    }
  });
  document.addEventListener('click', function (e) {
    var rm = e.target.closest('[data-pana-tokenizer] .pana-token__remove');
    var box = e.target.closest('[data-pana-tokenizer]');
    if (!box) return;
    if (rm) { rm.closest('.pana-token').remove(); emit(box); }
    var input = box.querySelector('.pana-tokenizer__input');
    if (input) input.focus();
  });
  window.PanaTokenizer = { add: add, values: values };
})();
