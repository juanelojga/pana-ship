/* ToggleButtonGroup: manages aria-pressed across members and dispatches
   "pana-change" on the group with {detail: {value}} (string|null for single,
   string[] for multiple). Roving focus comes from buttongroup.js.
   PanaToggleButtonGroup.attach(el) or auto on .pana-toggle-button-group. */
(function () {
  function attach(group) {
    if (group._panaToggleGroup) return;
    group._panaToggleGroup = true;
    if (window.PanaButtonGroup) PanaButtonGroup.attach(group);
    function members() { return Array.prototype.slice.call(group.querySelectorAll(':scope > .pana-toggle-button')); }
    function value() {
      var on = members().filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })
        .map(function (b) { return b.value || b.textContent.trim(); });
      return group.dataset.type === 'multiple' ? on : (on[0] || null);
    }
    group.addEventListener('click', function (e) {
      var b = e.target.closest('.pana-toggle-button');
      if (!b || b.parentNode !== group) return;
      if (group.getAttribute('aria-disabled') === 'true' || b.disabled || b.getAttribute('aria-disabled') === 'true') return;
      var next = b.getAttribute('aria-pressed') !== 'true';
      if (group.dataset.type !== 'multiple') {
        members().forEach(function (m) { m.setAttribute('aria-pressed', 'false'); });
      }
      b.setAttribute('aria-pressed', String(next));
      group.dispatchEvent(new CustomEvent('pana-change', { bubbles: true, detail: { value: value() } }));
    });
    group.panaValue = value;
  }
  window.PanaToggleButtonGroup = { attach: attach };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.pana-toggle-button-group').forEach(attach);
  });
})();
