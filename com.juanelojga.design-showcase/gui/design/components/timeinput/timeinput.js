/* TimeInput: parses typed times ("14:05", "2:05 pm", "9", "930a") on blur / Enter and
   formats them; ArrowUp/Down step by data-step minutes (default 1, Shift x15), wrapping
   at midnight. data-value holds 24h "HH:MM"; "change" fires on the input. */
(function () {
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  function parse(s) {
    s = s.trim().toLowerCase().replace(/\s+/g, ''); if (!s) return '';
    var m = s.match(/^(\d{1,2})(?::?(\d{2}))?(a|am|p|pm)?$/); if (!m) return null;
    var h = +m[1], mi = m[2] ? +m[2] : 0, ap = m[3];
    if (mi > 59) return null;
    if (ap) { if (h < 1 || h > 12) return null; h = h % 12 + (ap[0] === 'p' ? 12 : 0); }
    else if (h > 23) return null;
    return pad(h) + ':' + pad(mi);
  }
  function show(v, h24) {
    if (!v) return '';
    var p = v.split(':'), h = +p[0];
    return h24 ? v : ((h % 12) || 12) + ':' + p[1] + ' ' + (h < 12 ? 'AM' : 'PM');
  }
  function setup(box) {
    var input = box.querySelector('input'), h24 = box.dataset.hourFormat === '24';
    function set(v, quiet) { box.dataset.value = v || ''; input.value = show(v, h24); if (!quiet) input.dispatchEvent(new Event('change', { bubbles: true })); }
    set(box.dataset.value || parse(input.value) || '', true);
    function commit() { var v = parse(input.value); if (v === null) { set(box.dataset.value, true); return; } if (v !== box.dataset.value) set(v); }
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', function (e) {
      if (input.getAttribute('aria-disabled') === 'true') return;
      if (e.key === 'Enter') { e.preventDefault(); commit(); return; }
      if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') return;
      e.preventDefault(); commit();
      var cur = (box.dataset.value || '00:00').split(':'), step = (+box.dataset.step || 1) * (e.shiftKey ? 15 : 1);
      var t = ((+cur[0] * 60 + +cur[1] + (e.key === 'ArrowUp' ? step : -step)) % 1440 + 1440) % 1440;
      set(pad(Math.floor(t / 60)) + ':' + pad(t % 60));
    });
    box.panaTimeInput = { set: set, get: function () { return box.dataset.value; } };
  }
  window.PanaTimeInput = { setup: setup, parse: parse, format: show };
  function init() { document.querySelectorAll('.pana-time-input').forEach(function (b) { if (!b.panaTimeInput) setup(b); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
