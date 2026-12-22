/* ButtonGroup roving focus: one tab stop, arrows move, Home/End jump, wraps.
   PanaButtonGroup.attach(groupEl) or auto on [data-pana-roving]. */
(function () {
  function attach(group) {
    var vertical = group.classList.contains('pana-button-group--vertical');
    function items() { return Array.prototype.slice.call(group.querySelectorAll(':scope > button, :scope > a[href]')); }
    function setStop(el) { items().forEach(function (b) { b.tabIndex = b === el ? 0 : -1; }); }
    var list = items();
    setStop(list.filter(function (b) { return b.getAttribute('aria-pressed') === 'true' || b.getAttribute('aria-checked') === 'true'; })[0] || list[0]);
    group.addEventListener('focusin', function (e) { if (e.target.parentNode === group) setStop(e.target); });
    group.addEventListener('keydown', function (e) {
      var l = items(), i = l.indexOf(document.activeElement), n;
      if (i < 0) return;
      var next = vertical ? 'ArrowDown' : 'ArrowRight', prev = vertical ? 'ArrowUp' : 'ArrowLeft';
      if (e.key === next) n = (i + 1) % l.length;
      else if (e.key === prev) n = (i - 1 + l.length) % l.length;
      else if (e.key === 'Home') n = 0;
      else if (e.key === 'End') n = l.length - 1;
      else return;
      e.preventDefault();
      l[n].focus();
    });
  }
  window.PanaButtonGroup = { attach: attach };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-pana-roving]').forEach(attach);
  });
})();
