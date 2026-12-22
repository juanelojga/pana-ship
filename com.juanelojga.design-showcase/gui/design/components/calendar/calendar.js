/* Calendar: renders every .pana-calendar (and any passed to PanaCalendar.render).
   Arrows move a day / week, PageUp/Down a month (Shift a year), Home/End the week,
   Enter/Space selects. Fires "pana-calendar-select" with {detail: {date} | {start, end}}.
   Dates are ISO yyyy-mm-dd strings in local time. */
(function () {
  var pad = function (n) { return (n < 10 ? '0' : '') + n; };
  function iso(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parse(s) { if (!s) return null; var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function addDays(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function addMonths(d, n) { var r = new Date(d.getFullYear(), d.getMonth() + n, 1); r.setDate(Math.min(d.getDate(), new Date(r.getFullYear(), r.getMonth() + 1, 0).getDate())); return r; }
  function isoWeek(d) { var t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate())); var day = t.getUTCDay() || 7; t.setUTCDate(t.getUTCDate() + 4 - day); var y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1)); return Math.ceil(((t - y) / 864e5 + 1) / 7); }
  var CHEV = { prev: '<path d="M15 6C15 6 9.00001 10.4189 9 12C8.99999 13.5812 15 18 15 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>', next: '<path d="M9.00005 6C9.00005 6 15 10.4189 15 12C15 13.5812 9 18 9 18" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>' };
  function svg(p) { return '<svg viewBox="0 0 24 24" fill="none" aria-hidden="true">' + p + '</svg>'; }

  function render(el) {
    var ds = el.dataset, mode = ds.mode || 'single', months = +ds.months || 1, ws = +ds.weekStart || 0;
    var today = iso(new Date()), min = ds.min, max = ds.max;
    var start = mode === 'range' ? ds.start : ds.value, end = mode === 'range' ? ds.end : ds.value;
    var focus = parse(ds.focus || start || today);
    var view = ds.view ? parse(ds.view + '-01') : new Date(focus.getFullYear(), focus.getMonth(), 1);
    var fmtM = new Intl.DateTimeFormat(undefined, { month: 'long', year: 'numeric' });
    var fmtW = new Intl.DateTimeFormat(undefined, { weekday: 'short' });
    var fmtL = new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' });
    var h = '<div class="pana-calendar__header"><button type="button" class="pana-calendar__nav" data-nav="-1" aria-label="Previous month">' + svg(CHEV.prev) + '</button>';
    h += '<span class="pana-calendar__title" aria-live="polite">' + fmtM.format(view) + (months > 1 ? ' – ' + fmtM.format(addMonths(view, months - 1)) : '') + '</span>';
    h += '<button type="button" class="pana-calendar__nav" data-nav="1" aria-label="Next month">' + svg(CHEV.next) + '</button></div><div class="pana-calendar__months">';
    for (var m = 0; m < months; m++) {
      var first = addMonths(view, m), mi = first.getMonth();
      h += '<div class="pana-calendar__month">' + (months > 1 ? '<p class="pana-calendar__month-title">' + fmtM.format(first) + '</p>' : '');
      h += '<div class="pana-calendar__grid" role="grid" aria-label="' + fmtM.format(first) + '"><div class="pana-calendar__row" role="row">';
      if ('weekNumbers' in ds) h += '<div class="pana-calendar__weekday" role="columnheader"><span class="pana-visually-hidden" style="position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)">Week</span></div>';
      for (var w = 0; w < 7; w++) h += '<div class="pana-calendar__weekday" role="columnheader">' + fmtW.format(new Date(2026, 1, 1 + ((w + ws) % 7))) + '</div>';
      h += '</div>';
      var d = addDays(first, -((first.getDay() - ws + 7) % 7));
      for (var r = 0; r < 6; r++) {
        if (r && d.getMonth() !== mi) break;
        h += '<div class="pana-calendar__row" role="row">';
        if ('weekNumbers' in ds) h += '<div class="pana-calendar__weeknum" role="rowheader">' + isoWeek(d) + '</div>';
        for (var c = 0; c < 7; c++, d = addDays(d, 1)) {
          var s = iso(d), out = d.getMonth() !== mi;
          if (out && months > 1) { h += '<div class="pana-calendar__cell" role="gridcell"></div>'; continue; }
          var sel = start && (s === start || s === end), inR = mode === 'range' && start && end && s >= start && s <= end;
          var dis = (min && s < min) || (max && s > max);
          var band = '';
          if (inR && start !== end) {
            var cls = 'pana-calendar__band';
            if (s === start) cls += ' pana-calendar__band--start'; else if (c === 0) cls += ' pana-calendar__band--row-start';
            if (s === end) cls += ' pana-calendar__band--end'; else if (c === 6) cls += ' pana-calendar__band--row-end';
            band = '<div class="' + cls + '" aria-hidden="true"></div>';
          }
          h += '<div class="pana-calendar__cell" role="gridcell">' + band + '<button type="button" class="pana-calendar__day" data-date="' + s + '" tabindex="' + (s === iso(focus) ? 0 : -1) + '"' +
            (s === today ? ' data-today' : '') + (out ? ' data-outside' : '') + (inR ? ' data-in-range' : '') + (dis ? ' aria-disabled="true"' : '') +
            ' aria-selected="' + !!sel + '" aria-label="' + fmtL.format(d) + (sel ? ', selected' : '') + '">' + d.getDate() + '</button></div>';
        }
        h += '</div>';
      }
      h += '</div></div>';
    }
    el.innerHTML = h + '</div>';
    el.dataset.view = iso(view).slice(0, 7);
  }

  function moveFocus(el, date, keep) {
    var v = parse(el.dataset.view + '-01'), months = +el.dataset.months || 1;
    if (date < v || date >= addMonths(v, months)) el.dataset.view = iso(new Date(date.getFullYear(), date.getMonth(), 1)).slice(0, 7);
    el.dataset.focus = iso(date);
    render(el);
    var b = el.querySelector('[data-date="' + iso(date) + '"]');
    if (b && keep) b.focus();
  }
  function select(el, s) {
    var ds = el.dataset, detail;
    if (ds.mode === 'range') {
      if (!ds.start || ds.end) { ds.start = s; delete ds.end; detail = { start: s, end: null }; }
      else { if (s < ds.start) { ds.end = ds.start; ds.start = s; } else ds.end = s; detail = { start: ds.start, end: ds.end }; }
    } else { ds.value = s; detail = { date: s }; }
    ds.focus = s; render(el);
    var b = el.querySelector('[data-date="' + s + '"]'); if (b) b.focus();
    el.dispatchEvent(new CustomEvent('pana-calendar-select', { bubbles: true, detail: detail }));
  }

  document.addEventListener('click', function (e) {
    var el = e.target.closest && e.target.closest('.pana-calendar'); if (!el) return;
    var nav = e.target.closest('.pana-calendar__nav');
    if (nav) { el.dataset.view = iso(addMonths(parse(el.dataset.view + '-01'), +nav.dataset.nav)).slice(0, 7); el.dataset.focus = el.dataset.view + '-01'; render(el); el.querySelector('[data-nav="' + nav.dataset.nav + '"]').focus(); return; }
    var day = e.target.closest('.pana-calendar__day');
    if (day && day.getAttribute('aria-disabled') !== 'true') select(el, day.dataset.date);
  });
  document.addEventListener('keydown', function (e) {
    var day = e.target.closest && e.target.closest('.pana-calendar__day'); if (!day) return;
    var el = day.closest('.pana-calendar'), d = parse(day.dataset.date), ws = +el.dataset.weekStart || 0, n = null;
    var rtl = getComputedStyle(el).direction === 'rtl' ? -1 : 1;
    switch (e.key) {
      case 'ArrowLeft': n = addDays(d, -rtl); break;
      case 'ArrowRight': n = addDays(d, rtl); break;
      case 'ArrowUp': n = addDays(d, -7); break;
      case 'ArrowDown': n = addDays(d, 7); break;
      case 'PageUp': n = addMonths(d, e.shiftKey ? -12 : -1); break;
      case 'PageDown': n = addMonths(d, e.shiftKey ? 12 : 1); break;
      case 'Home': n = addDays(d, -((d.getDay() - ws + 7) % 7)); break;
      case 'End': n = addDays(d, 6 - ((d.getDay() - ws + 7) % 7)); break;
      default: return;
    }
    e.preventDefault(); moveFocus(el, n, true);
  });

  window.PanaCalendar = { render: render, iso: iso, parse: parse };
  function init() { document.querySelectorAll('.pana-calendar').forEach(render); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
})();
