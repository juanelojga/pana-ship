/* DateInput: keeps the text field, its Calendar popover and a hidden ISO value in sync.
   The field takes typed dates ("Nov 18 2026", "2026-11-18", "11/18/2026") on blur / Enter;
   a bad entry reverts and is announced. Picking a day fills the field and closes the popover.
   The current value lives on the box as data-value (ISO); "change" fires on the input. */
(function () {
  var fmt = new Intl.DateTimeFormat(undefined, { month: 'long', day: 'numeric', year: 'numeric' });
  function parseTyped(s) {
    s = s.trim(); if (!s) return '';
    var m = s.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/), d;
    if (m) d = new Date(+m[1], +m[2] - 1, +m[3]);
    else if ((m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/))) d = new Date(+m[3], +m[1] - 1, +m[2]);
    else { var t = Date.parse(s); if (isNaN(t)) return null; d = new Date(t); }
    return isNaN(d) ? null : PanaCalendar.iso(d);
  }
  function setup(box) {
    var input = box.querySelector('input'), toggle = box.querySelector('.pana-date-input__toggle');
    var pop = toggle && document.getElementById(toggle.getAttribute('aria-controls'));
    var cal = pop && pop.querySelector('.pana-calendar');
    var live = document.createElement('div');
    live.setAttribute('role', 'alert'); live.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)';
    box.appendChild(live);
    function set(v, quiet) {
      box.dataset.value = v || '';
      input.value = v ? fmt.format(PanaCalendar.parse(v)) : '';
      if (cal) { cal.dataset.value = v || ''; if (v) cal.dataset.focus = v; delete cal.dataset.view; PanaCalendar.render(cal); }
      if (!quiet) input.dispatchEvent(new Event('change', { bubbles: true }));
    }
    set(box.dataset.value || parseTyped(input.value) || '', true);
    function commit() {
      var v = parseTyped(input.value);
      if (v === null) { live.textContent = 'Invalid date, kept ' + (box.dataset.value ? fmt.format(PanaCalendar.parse(box.dataset.value)) : 'empty'); set(box.dataset.value, true); return; }
      if (v !== box.dataset.value) set(v);
    }
    input.addEventListener('blur', commit);
    input.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') { e.preventDefault(); commit(); }
      if (e.key === 'ArrowDown' && e.altKey && toggle) { e.preventDefault(); toggle.click(); }
    });
    if (pop) {
      pop.addEventListener('toggle', function (e) {
        var open = e.newState === 'open';
        input.setAttribute('aria-expanded', open); toggle.setAttribute('aria-expanded', open);
        if (open) { delete cal.dataset.view; PanaCalendar.render(cal); var b = cal.querySelector('.pana-calendar__day[tabindex="0"]'); if (b) b.focus(); }
      });
      cal.addEventListener('pana-calendar-select', function (e) { set(e.detail.date); pop.hidePopover(); input.focus(); });
    }
    box.panaDateInput = { set: set, get: function () { return box.dataset.value; } };
  }
  window.PanaDateInput = { setup: setup, parse: parseTyped };
  function init() { document.querySelectorAll('.pana-date-input').forEach(function (b) { if (!b.panaDateInput) setup(b); }); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
