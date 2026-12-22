/* NumberInput: ArrowUp/Down step by data-step (default 1, Shift x10), clamp to aria-valuemin/max on keys and blur, keep aria-valuenow in sync. Fires "change". */
(function () {
  function bounds(t) {
    var mn = t.getAttribute('aria-valuemin'), mx = t.getAttribute('aria-valuemax');
    return [mn === null ? -Infinity : +mn, mx === null ? Infinity : +mx];
  }
  function commit(t, v) {
    var b = bounds(t);
    v = Math.min(b[1], Math.max(b[0], v));
    var dp = (String(t.dataset.step || 1).split('.')[1] || '').length;
    var s = dp ? v.toFixed(dp) : String(Math.round(v * 1e6) / 1e6);
    if (t.value !== s) { t.value = s; t.dispatchEvent(new Event('change', { bubbles: true })); }
    t.setAttribute('aria-valuenow', s);
  }
  document.addEventListener('keydown', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('input[role=spinbutton]') || t.getAttribute('aria-disabled') === 'true') return;
    if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
    e.preventDefault();
    var step = (+t.dataset.step || 1) * (e.shiftKey ? 10 : 1);
    commit(t, (parseFloat(t.value) || 0) + (e.key === 'ArrowUp' ? step : -step));
  });
  document.addEventListener('focusout', function (e) {
    var t = e.target;
    if (!t.matches || !t.matches('input[role=spinbutton]')) return;
    var v = parseFloat(String(t.value).replace(/,/g, ''));
    if (isNaN(v)) { t.value = t.getAttribute('aria-valuenow') || ''; return; }
    commit(t, v);
  });
})();
