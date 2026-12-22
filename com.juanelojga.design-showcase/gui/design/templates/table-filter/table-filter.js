/*
 * Table-filter template, vanilla port.
 * State lives here; every control is a Pana component. Filters are plain
 * {field, operator, value} clauses that the filter row reads and writes, and
 * a saved view is the whole screen
 * (filters + columns, density, sticky edges, grouping).
 */
(function () {
  'use strict';
  // ---------------------------------------------------------------- icons (Huge Icons, stroke-rounded)
  var L = {
    search: '<path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    chevronDown: '<path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    bookmark: '<path d="M4.5 18.212V8.23515C4.5 5.53157 4.5 4.17979 5.32376 3.33989C6.14752 2.5 7.47335 2.5 10.125 2.5H13.875C16.5267 2.5 17.8525 2.5 18.6762 3.33989C19.5 4.17979 19.5 5.53158 19.5 8.23515V18.212C19.5 20.1274 19.5 21.0852 18.8987 21.4076C18.2975 21.7301 17.5234 21.1875 15.9753 20.1024L14.1245 18.805C13.0964 18.0843 12.5824 17.724 12 17.724C11.4176 17.724 10.9036 18.0843 9.87552 18.805L8.02469 20.1024C6.47657 21.1875 5.70252 21.7301 5.10126 21.4076C4.5 21.0852 4.5 20.1274 4.5 18.212Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M10 7H14" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    bookmarkPlus: '<path d="M19 12V18.212C19 20.1274 19 21.0852 18.3987 21.4076C17.7975 21.7301 17.0234 21.1875 15.4753 20.1024L13.6245 18.805C12.5964 18.0843 12.0824 17.724 11.5 17.724C10.9176 17.724 10.4036 18.0843 9.37552 18.805L7.52469 20.1024C5.97657 21.1875 5.20252 21.7301 4.60126 21.4076C4 21.0852 4 20.1274 4 18.212V8.23515C4 5.53157 4 4.17979 4.82376 3.33989C5.64752 2.5 6.97335 2.5 9.625 2.5H11.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M17 2.5V5.5M17 5.5V8.5M17 5.5H14M17 5.5H20" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    columns: '<path d="M20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M8.5 2.5V21.5" stroke="currentColor" stroke-width="1.5"/><path d="M15.5 2.5V21.5" stroke="currentColor" stroke-width="1.5"/>',
    table: '<path d="M20 10C20 10 22.375 11.8222 21.375 14.6667C20.375 17.5111 21.375 19.4074 22 20M20 10H4M20 10V4M4 10C4 10 1.625 11.8222 2.625 14.6667C3.625 17.5111 2.625 19.4074 2 20M4 10V4M22 4H20.75H20M2 4H3.25H4M4 4H20" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M11 7H13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    pin: '<path d="M3 21L8 16" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M13.2585 18.8714C9.51516 18.0215 5.97844 14.4848 5.12853 10.7415C4.99399 10.1489 4.92672 9.85266 5.12161 9.37197C5.3165 8.89129 5.55457 8.74255 6.03071 8.44509C7.10705 7.77265 8.27254 7.55888 9.48209 7.66586C11.1793 7.81598 12.0279 7.89104 12.4512 7.67048C12.8746 7.44991 13.1622 6.93417 13.7376 5.90269L14.4664 4.59604C14.9465 3.73528 15.1866 3.3049 15.7513 3.10202C16.316 2.89913 16.6558 3.02199 17.3355 3.26771C18.9249 3.84236 20.1576 5.07505 20.7323 6.66449C20.978 7.34417 21.1009 7.68401 20.898 8.2487C20.6951 8.8134 20.2647 9.05346 19.4039 9.53358L18.0672 10.2792C17.0376 10.8534 16.5229 11.1406 16.3024 11.568C16.0819 11.9955 16.162 12.8256 16.3221 14.4859C16.4399 15.7068 16.2369 16.88 15.5555 17.9697C15.2577 18.4458 15.1088 18.6839 14.6283 18.8786C14.1477 19.0733 13.8513 19.006 13.2585 18.8714Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    table2: '<path d="M3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M2.5 9L21.5 9" stroke="currentColor" stroke-width="1.5"/><path d="M2.5 13L21.5 13" stroke="currentColor" stroke-width="1.5"/><path d="M2.5 17L21.5 17" stroke="currentColor" stroke-width="1.5"/><path d="M12 21.5L12 9" stroke="currentColor" stroke-linecap="round" stroke-width="1.5"/>',
    grip: '<path d="M16 6C16 6.55228 15.5523 7 15 7C14.4477 7 14 6.55228 14 6C14 5.44772 14.4477 5 15 5C15.5523 5 16 5.44772 16 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M10 6C10 6.55228 9.55228 7 9 7C8.44772 7 8 6.55228 8 6C8 5.44772 8.44772 5 9 5C9.55228 5 10 5.44772 10 6Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M16 18C16 18.5523 15.5523 19 15 19C14.4477 19 14 18.5523 14 18C14 17.4477 14.4477 17 15 17C15.5523 17 16 17.4477 16 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M16 12C16 12.5523 15.5523 13 15 13C14.4477 13 14 12.5523 14 12C14 11.4477 14.4477 11 15 11C15.5523 11 16 11.4477 16 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M10 18C10 18.5523 9.55228 19 9 19C8.44772 19 8 18.5523 8 18C8 17.4477 8.44772 17 9 17C9.55228 17 10 17.4477 10 18Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M10 12C10 12.5523 9.55228 13 9 13C8.44772 13 8 12.5523 8 12C8 11.4477 8.44772 11 9 11C9.55228 11 10 11.4477 10 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    x: '<path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    plus: '<path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    userPlus: '<path d="M3 20.5002C3.28417 16.8058 6.3 13.7193 10.0008 13.5379C10.3134 13.5226 10.6446 13.5097 11 13.5L11.995 13.5663C12.6939 13.6129 13.3665 13.7543 14 13.9777" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 15.5V21.5M21 18.5L15 18.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><circle cx="11" cy="6.5" r="4" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    calendar: '<path d="M16 2V6M8 2V6" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M13 4H11C7.22876 4 5.34315 4 4.17157 5.17157C3 6.34315 3 8.22876 3 12V14C3 17.7712 3 19.6569 4.17157 20.8284C5.34315 22 7.22876 22 11 22H13C16.7712 22 18.6569 22 19.8284 20.8284C21 19.6569 21 17.7712 21 14V12C21 8.22876 21 6.34315 19.8284 5.17157C18.6569 4 16.7712 4 13 4Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M3 10H21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M12.1258 14H12.0008M12.1258 18H12.0008M7.625 14H7.5M7.625 18H7.5M16.625 14H16.5M12.2508 14C12.2508 14.1381 12.1389 14.25 12.0008 14.25C11.8628 14.25 11.7508 14.1381 11.7508 14C11.7508 13.8619 11.8628 13.75 12.0008 13.75C12.1389 13.75 12.2508 13.8619 12.2508 14ZM12.2508 18C12.2508 18.1381 12.1389 18.25 12.0008 18.25C11.8628 18.25 11.7508 18.1381 11.7508 18C11.7508 17.8619 11.8628 17.75 12.0008 17.75C12.1389 17.75 12.2508 17.8619 12.2508 18ZM7.75 14C7.75 14.1381 7.63807 14.25 7.5 14.25C7.36193 14.25 7.25 14.1381 7.25 14C7.25 13.8619 7.36193 13.75 7.5 13.75C7.63807 13.75 7.75 13.8619 7.75 14ZM7.75 18C7.75 18.1381 7.63807 18.25 7.5 18.25C7.36193 18.25 7.25 18.1381 7.25 18C7.25 17.8619 7.36193 17.75 7.5 17.75C7.63807 17.75 7.75 17.8619 7.75 18ZM16.75 14C16.75 14.1381 16.6381 14.25 16.5 14.25C16.3619 14.25 16.25 14.1381 16.25 14C16.25 13.8619 16.3619 13.75 16.5 13.75C16.6381 13.75 16.75 13.8619 16.75 14Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    circleX: '<path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M14.9994 15L12 12.0003M12 12.0003L9 9M12 12.0003L9.00064 15M12 12.0003L15 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/>',
    image: '<circle cx="7.5" cy="7.5" r="1.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z" stroke="currentColor" stroke-width="1.5"/><path d="M5 21C9.37246 15.775 14.2741 8.88406 21.4975 13.5424" stroke="currentColor" stroke-width="1.5"/>'
  };
  function ic(name, cls, filled) {
    return '<svg class="pana-icon pana-icon--sm' + (cls ? ' ' + cls : '') + '" viewBox="0 0 24 24" fill="' + (filled ? 'currentColor' : 'none') + '" aria-hidden="true">' + L[name] + '</svg>';
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function $(s, r) { return (r || document).querySelector(s); }

  // ---------------------------------------------------------------- data
  var STATUS_META = { scheduled: ['Scheduled', 'blue'], in_progress: ['In progress', 'teal'], on_hold: ['On hold', 'neutral'], overdue: ['Overdue', 'red'], completed: ['Completed', 'green'] };
  var PRIORITY_META = { urgent: ['Urgent', 'error'], high: ['High', 'warning'], normal: ['Normal', 'neutral'] };
  var NEXT_ACTION = { scheduled: 'Dispatch technician', in_progress: 'Mark complete', on_hold: 'Check parts order', overdue: 'Reschedule', completed: 'Create follow-up' };
  var DAY = 86400000, NOW = Date.now();
  var seed = window.SEED_JOBS;
  var SHIFT = NOW + 21 * DAY - Math.max.apply(null, seed.map(function (j) { return Date.parse(j.scheduledAt); }));
  function statusFor(a, when) {
    if (when > NOW) return 'scheduled';
    var recent = when > NOW - 45 * DAY;
    if (a === 'scheduled') return recent ? 'overdue' : 'completed';
    if (a === 'in_progress' && !recent) return 'completed';
    return a;
  }
  var JOBS = [];
  for (var cycle = 0; cycle < 5; cycle++) seed.forEach(function (j, i) {
    var cd = cycle === 0 ? 0 : cycle * 37 + ((i * 13) % 29);
    var when = Date.parse(j.scheduledAt) + SHIFT - cd * DAY, d = new Date(when);
    JOBS.push(Object.assign({}, j, {
      id: cycle === 0 ? j.id : 'SJ-' + (1999 - (cycle - 1) * seed.length - i),
      status: statusFor(j.status, when), scheduledAt: d.toISOString(), scheduledOn: d.toISOString().slice(0, 10),
      quoted: cycle === 0 ? j.quoted : j.quoted + ((i * 17) % 9) * 10
    }));
  });
  function uniq(k) { return JOBS.map(function (j) { return j[k]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(); }
  var TECHS = uniq('technician'), CUSTOMERS = uniq('customer');
  var MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  function fTime(iso) { var d = new Date(iso), h = d.getUTCHours(), m = String(d.getUTCMinutes()).padStart(2, '0'); return (h % 12 === 0 ? 12 : h % 12) + ':' + m + (h < 12 ? 'am' : 'pm'); }
  function fDate(iso, y) { var d = new Date(iso); return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + (y ? ', ' + d.getUTCFullYear() : ''); }
  function money(n) { return '$' + n.toLocaleString('en-US'); }
  var QMIN = 0, QMAX = Math.ceil(Math.max.apply(null, JOBS.map(function (j) { return j.quoted; })) / 500) * 500, QSTEP = 100;
  var opts = function (o) { return Object.keys(o).map(function (k) { return { value: k, label: o[k][0] }; }); };
  var list = function (a) { return a.map(function (v) { return { value: v, label: v }; }); };
  var FIELDS = [
    { key: 'summary', type: 'string', label: 'Summary' },
    { key: 'customer', type: 'enum', label: 'Customer', values: list(CUSTOMERS) },
    { key: 'technician', type: 'enum', label: 'Technician', values: list(TECHS) },
    { key: 'status', type: 'enum', label: 'Status', values: opts(STATUS_META) },
    { key: 'priority', type: 'enum', label: 'Priority', values: opts(PRIORITY_META) },
    { key: 'quoted', type: 'number', label: 'Quote', format: money },
    { key: 'scheduledOn', type: 'date', label: 'Scheduled' }
  ];
  var MULTI = [['status', 'Status', opts(STATUS_META)], ['customer', 'Customer', list(CUSTOMERS)], ['technician', 'Technician', list(TECHS)]];
  var TODAY = new Date(NOW).toISOString().slice(0, 10);
  var PRESETS = [{ key: 'upcoming', label: 'Upcoming', filter: { field: 'scheduledOn', operator: 'after', value: TODAY } }];
  var COLS = { summary: 'Job', customer: 'Customer', technician: 'Technician', status: 'Status', priority: 'Priority', scheduledAt: 'Scheduled', quoted: 'Quote', equipment: 'Equipment', address: 'Address' };
  var ALL_COLS = Object.keys(COLS), DEFAULT_COLS = ['summary', 'customer', 'technician', 'status', 'priority', 'scheduledAt', 'quoted'];
  var LOCKED = 'summary', LOCKED_MSG = 'Job names every row, so it cannot be removed.';
  var WIDTH = { summary: ['2fr', 240], customer: ['1fr', 180], technician: ['200px'], status: ['150px'], priority: ['120px'], scheduledAt: ['160px'], quoted: ['110px'], equipment: ['1fr', 200], address: ['1fr', 200] };
  var SORT_RANKS = { priority: { urgent: 0, high: 1, normal: 2 }, status: { overdue: 0, on_hold: 1, in_progress: 2, scheduled: 3, completed: 4 } };
  var GROUP_ORDERS = { status: ['Overdue', 'On hold', 'In progress', 'Scheduled', 'Completed'], priority: ['Urgent', 'High', 'Normal'], technician: TECHS, customer: CUSTOMERS };
  var VIEW_SECTIONS = [['columns', 'Columns', 'columns'], ['density', 'Density', 'table'], ['sticky', 'Sticky Columns', 'pin'], ['grouping', 'Grouping', 'table2']];
  var PAGE = 15;
  var COMPACT = matchMedia('(max-width: 768px), (max-width: 1024px) and (pointer: coarse) and (hover: none)');
  var INITIAL_VIEW = { columnKeys: DEFAULT_COLS, density: 'balanced', stickyStart: 'one', stickyEnd: 'none', grouping: 'customer' };
  var INITIAL_FILTERS = [{ field: 'status', operator: 'is_any_of', value: Object.keys(STATUS_META).filter(function (s) { return s !== 'completed'; }) }];

  // ---------------------------------------------------------------- state
  var S = {
    filters: INITIAL_FILTERS.slice(), query: '', view: Object.assign({}, INITIAL_VIEW), sort: { key: 'priority', dir: 'ascending' },
    selected: {}, collapsed: {}, active: null, savedBar: false, pages: 1, loading: false, viewSection: 'columns',
    saved: [
      { id: 'needs-dispatch', name: 'Needs dispatch', filters: [{ field: 'status', operator: 'is', value: 'scheduled' }], view: INITIAL_VIEW },
      { id: 'luis-open', name: "Owen's jobs", filters: [{ field: 'technician', operator: 'is', value: 'Owen Hale' }], view: Object.assign({}, INITIAL_VIEW, { columnKeys: DEFAULT_COLS.filter(function (k) { return k !== 'technician'; }), grouping: 'status' }) },
      { id: 'high-value', name: 'High value', filters: [{ field: 'quoted', operator: 'greater_than_or_equal', value: 1000 }], view: Object.assign({}, INITIAL_VIEW, { density: 'compact', stickyEnd: 'one' }) }
    ],
    savedId: null
  };
  function selectedCount() { return Object.keys(S.selected).length; }
  function results() {
    var rows = applyFilters(S.filters, JOBS);
    var q = S.query.trim().toLowerCase();
    if (q) rows = rows.filter(function (j) { return j.summary.toLowerCase().indexOf(q) >= 0 || j.customer.toLowerCase().indexOf(q) >= 0 || j.id.toLowerCase().indexOf(q) >= 0; });
    var g = S.view.grouping;
    if (!S.sort && g === 'none') return rows;
    return rows.slice().sort(function (a, b) {
      if (g !== 'none') { var o = GROUP_ORDERS[g], c = o.indexOf(groupKey(a)) - o.indexOf(groupKey(b)); if (c) return c; }
      if (!S.sort) return 0;
      var k = S.sort.key, x = a[k], y = b[k];
      if (SORT_RANKS[k]) { x = SORT_RANKS[k][x]; y = SORT_RANKS[k][y]; }
      var r = typeof x === 'number' ? x - y : String(x).localeCompare(String(y));
      return S.sort.dir === 'ascending' ? r : -r;
    });
  }
  function groupKey(j) { var g = S.view.grouping, v = j[g]; return g === 'status' ? STATUS_META[v][0] : g === 'priority' ? PRIORITY_META[v][0] : v; }
  function hasFilters() { return S.filters.length > 0 || S.query !== ''; }
  var loadTimer;
  function changed(keepSaved) {
    if (!keepSaved) S.savedId = null;
    S.pages = 1;
    S.loading = true;
    clearTimeout(loadTimer);
    loadTimer = setTimeout(function () { S.loading = false; renderProgress(); }, 450);
    renderProgress();
    renderToolbar();
    renderTable();
  }

  // ---------------------------------------------------------------- filter clauses
  var OP_LABELS = { is: 'is', is_any_of: 'is any of', after: 'is after', greater_than_or_equal: '≥', less_than_or_equal: '≤' };
  function fieldFor(key) { return FIELDS.filter(function (x) { return x.key === key; })[0]; }
  function testClause(f, c, rv) {
    var v = c.value;
    switch (c.operator) {
      case 'is': return rv === v;
      case 'is_any_of': return v.indexOf(rv) >= 0;
      case 'after': return String(rv).slice(0, 10) > v;
      case 'greater_than_or_equal': return +rv >= +v;
      case 'less_than_or_equal': return +rv <= +v;
    }
    return true;
  }
  function applyFilters(filters, rows) {
    return rows.filter(function (r) { return filters.every(function (c) { var f = fieldFor(c.field); return !f || testClause(f, c, r[f.key]); }); });
  }
  function valueText(f, v) {
    var one = function (x) {
      if (f.values) { var e = f.values.filter(function (o) { return o.value === x; })[0]; if (e) return e.label; }
      if (f.format) return f.format(x);
      if (f.type === 'date') return new Date(x + 'T00:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
      return String(x);
    };
    if (!Array.isArray(v)) return one(v);
    return v.length <= 2 ? v.map(one).join(', ') : v.length + ' items';
  }

  // ---------------------------------------------------------------- header
  function renderProgress() { $('#tf-progress').hidden = !S.loading; }
  var toolbarRefreshPending = false;
  function renderToolbar() {
    var host = $('#tf-toolbar');
    var n = results().length;
    if (host.querySelector('[data-filter-overflow][aria-expanded="true"]')) {
      toolbarRefreshPending = true;
      var count = $('.tf-filter-meta small', host);
      if (count) count.textContent = n + ' ' + (n === 1 ? 'result' : 'results');
      return;
    }
    toolbarRefreshPending = false;
    if (selectedCount() > 0) {
      host.innerHTML = '<div class="tf-bulk"><div class="tf-bulk__actions">' +
        [['assign', 'Assign', 'userPlus'], ['reschedule', 'Reschedule', 'calendar'], ['cancel', 'Cancel', 'circleX']].map(function (a) {
          return '<button type="button" class="pana-button pana-button--ghost pana-button--sm" data-bulk="' + a[0] + '">' + ic(a[2]) + a[1] + '</button>';
        }).join('') + '</div><div class="tf-bulk__count"><span>' + selectedCount() + ' ' + (selectedCount() === 1 ? 'job' : 'jobs') + ' selected</span><span class="tf-dot">•</span><button type="button" class="pana-button pana-button--ghost pana-button--sm" id="tf-unselect">Unselect All</button></div></div>';
      return;
    }
    var primary = S.savedBar ? savedBarHtml() : filterBarHtml(n);
    var end = '<div class="tf-toolbar__end">' +
      (S.savedBar ? '' : '<button type="button" class="pana-button pana-button--ghost pana-button--sm" id="tf-view-btn" aria-haspopup="dialog" aria-expanded="false">View options' + ic('chevronDown') + '</button>' +
        '<button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button" id="tf-create" aria-label="Create saved view" data-pana-tooltip="Create saved view">' + ic('bookmarkPlus') + '</button>') +
      '<button type="button" class="pana-button pana-button--sm pana-toggle-button pana-icon-button" id="tf-saved-toggle" aria-pressed="' + S.savedBar + '" aria-label="Saved views" data-pana-tooltip="Saved views">' + ic('bookmark', 'pana-toggle-button__off') + ic('bookmark', 'pana-toggle-button__on', true) + '</button></div>';
    host.innerHTML = '<div class="tf-toolbar"><div class="tf-toolbar__primary">' + primary + '</div>' + end + '</div>';
    if (!S.savedBar) wireFilterBar();
  }
  function multiValue(key) { var f = S.filters.filter(function (x) { return x.field === key && (x.operator === 'is_any_of' || x.operator === 'is'); })[0]; return f ? (Array.isArray(f.value) ? f.value : [f.value]) : []; }
  function quoteRange() {
    var lo = QMIN, hi = QMAX;
    S.filters.forEach(function (f) { if (f.field !== 'quoted') return; if (f.operator === 'greater_than_or_equal' || f.operator === 'greater_than') lo = f.value; if (f.operator === 'less_than_or_equal' || f.operator === 'less_than') hi = f.value; });
    return [lo, hi];
  }
  // Clear action on the filter selectors: a 20px ghost x between the value and the chevron while the clause is set
  function clearBtn(field, label) { return '<button type="button" class="tf-clause-clear" data-clear-field="' + field + '" aria-label="' + label + '">' + ic('x') + '</button>'; }
  function chev() { return ic('chevronDown', 'pana-icon--secondary tf-quote__chevron'); }
  function filterBarHtml(n) {
    var clauses = [];
    PRESETS.forEach(function (p) {
      var on = S.filters.some(function (f) { return JSON.stringify(f) === JSON.stringify(p.filter); });
      clauses.push('<button type="button" class="pana-button pana-button--ghost pana-button--sm pana-toggle-button pana-filter-chrome ' + (on ? 'pana-filter-label-value' : 'pana-filter-label-empty pana-filter-surface') + '" aria-pressed="' + on + '" data-preset="' + p.key + '"><span class="pana-toggle-button__label" data-label="' + p.label + '">' + p.label + '</span></button>');
    });
    MULTI.forEach(function (m) {
      var v = multiValue(m[0]);
      clauses.push('<div class="pana-multi-selector pana-multi-selector--sm pana-filter-chrome ' + (v.length ? 'pana-filter-fill tf-clearable' : 'pana-filter-surface') + '"><button class="pana-multi-selector__trigger" type="button" data-multi="' + m[0] + '" aria-label="' + m[1] + ' filter" data-placeholder="' + m[1] + '" data-display="labels" data-max-labels="1"></button>' + (v.length ? clearBtn(m[0], 'Clear all ' + m[1] + ' filter') : '') + '</div>');
    });
    var pr = S.filters.filter(function (f) { return f.field === 'priority' && f.operator === 'is'; })[0];
    clauses.push('<div class="pana-selector pana-selector--sm pana-filter-chrome ' + (pr ? 'pana-filter-fill' : 'pana-filter-surface') + '"><button id="tf-priority" class="pana-selector__value ' + (pr ? 'pana-filter-label-value' : 'pana-filter-label-empty') + '" type="button" role="combobox" aria-label="Priority filter"><span>' + (pr ? 'Priority is ' + PRIORITY_META[pr.value][0] : 'Priority') + '</span></button>' + (pr ? clearBtn('priority', 'Clear Priority filter') : '') + chev() + '</div>');
    var q = quoteRange(), hasQ = q[0] > QMIN || q[1] < QMAX;
    var qLabel = !hasQ ? 'Quote' : q[0] > QMIN && q[1] < QMAX ? 'Quote ' + money(q[0]) + ' – ' + money(q[1]) : q[0] > QMIN ? 'Quote over ' + money(q[0]) : 'Quote under ' + money(q[1]);
    clauses.push('<div class="pana-selector pana-selector--sm tf-quote pana-filter-chrome ' + (hasQ ? 'pana-filter-fill' : 'pana-filter-surface') + '"><button type="button" class="pana-selector__value tf-quote__trigger ' + (hasQ ? 'pana-filter-label-value' : 'pana-filter-label-empty') + '" aria-haspopup="dialog" aria-controls="tf-quote" aria-label="Quote filter"><span class="tf-quote__text">' + esc(qLabel) + '</span>' + chev() + '</button></div>');
    return '<div class="tf-filter-row">' +
      '<div class="tf-search"><div class="pana-text-input pana-text-input--sm">' + ic('search', 'pana-icon--secondary') + '<input class="pana-text-input__input" id="tf-q" placeholder="Job name" aria-label="Search jobs" value="' + esc(S.query) + '"></div></div>' +
      '<div class="tf-filter-slot"><div class="pana-overflow-list" id="tf-clauses" data-observe="parent" data-min-visible="' + (COMPACT.matches ? 0 : 1) + '" style="--pana-overflow-gap:8px">' + clauses.join('') +
      '<button type="button" class="pana-button pana-button--ghost pana-button--sm pana-filter-chrome pana-filter-surface" data-overflow-indicator data-filter-overflow data-label="+{n}"></button></div>' +
      '<div class="tf-filter-meta"><small>' + n + ' ' + (n === 1 ? 'result' : 'results') + '</small>' +
      (hasFilters() ? '<span class="tf-dot">•</span><button type="button" class="pana-link" id="tf-clear" style="font-size:12px">Clear all</button>' : '') + '</div></div></div>';
  }
  function setField(key, filter) {
    S.filters = S.filters.filter(function (f) { return f.field !== key; });
    if (filter) S.filters.push(filter);
    changed();
  }
  function wireFilterBar() {
    var q = $('#tf-q');
    q.addEventListener('input', function () { S.query = q.value; S.pages = 1; renderTable(); var c = $('.tf-filter-meta small'); var n = results().length; if (c) c.textContent = n + ' ' + (n === 1 ? 'result' : 'results'); });
    q.addEventListener('change', function () { changed(); var nq = $('#tf-q'); nq.focus(); nq.setSelectionRange(nq.value.length, nq.value.length); });
    document.querySelectorAll('[data-multi]').forEach(function (t) {
      var m = MULTI.filter(function (x) { return x[0] === t.dataset.multi; })[0];
      PanaMultiSelector.attach(t, m[2], multiValue(m[0]));
      t.addEventListener('pana-change', function (e) { var v = e.detail.value; setField(m[0], v.length ? { field: m[0], operator: 'is_any_of', value: v } : null); });
    });
    var pr = S.filters.filter(function (f) { return f.field === 'priority' && f.operator === 'is'; })[0];
    PanaSelector.attach($('#tf-priority'), opts(PRIORITY_META), pr ? pr.value : null, function (v) { setField('priority', v ? { field: 'priority', operator: 'is', value: v } : null); });
    PanaOverflowList.attach($('#tf-clauses'));
    var overflow = $('[data-filter-overflow]');
    PanaFilterOverflow.attach(overflow);
    overflow.addEventListener('pana-filter-overflow-close', function () {
      if (!toolbarRefreshPending) return;
      var restoreFocus = document.activeElement === overflow || document.activeElement === document.body;
      renderToolbar();
      var replacement = $('[data-filter-overflow]:not([hidden])') || $('#tf-q');
      if (restoreFocus && replacement) replacement.focus();
    });
    var trig = $('#tf-clauses .tf-quote__trigger');
    if (trig) PanaPopover && PanaPopover.attach && PanaPopover.attach(trig);
  }
  function savedBarHtml() {
    var chip = function (id, label, icon) {
      var on = S.savedId === id;
      return '<button type="button" class="pana-button pana-button--ghost pana-button--sm pana-toggle-button pana-filter-chrome ' + (on ? 'pana-filter-label-value' : 'pana-filter-label-empty pana-filter-surface') + '" aria-pressed="' + on + '" data-saved="' + (id || '') + '">' + (icon ? ic('bookmark') : '') + '<span class="pana-toggle-button__label" data-label="' + esc(label) + '">' + esc(label) + '</span></button>';
    };
    return '<div class="tf-saved-views" role="group" aria-label="Saved views" style="min-height:32px"><span class="tf-saved-views__label">Saved views:</span><div class="tf-saved-views__scroller">' + chip(null, 'All', false) + S.saved.map(function (v) { return chip(v.id, v.name, true); }).join('') + '</div></div>';
  }
  function applySaved(id) {
    S.savedId = id;
    if (id) { var v = S.saved.filter(function (x) { return x.id === id; })[0]; S.filters = v.filters.slice(); S.view = Object.assign({}, v.view); }
    else { S.filters = INITIAL_FILTERS.slice(); S.view = Object.assign({}, INITIAL_VIEW); }
    S.query = '';
    changed(true);
  }

  // Quote popover content (Popover off a Selector-looking trigger), built once
  function buildQuote() {
    var c = document.createElement('div');
    c.className = 'pana-popover tf-quote__content';
    c.id = 'tf-quote'; c.setAttribute('popover', 'auto'); c.setAttribute('role', 'dialog'); c.setAttribute('aria-label', 'Quote filter'); c.dataset.closeButton = 'false';
    c.style.width = '300px';
    document.body.appendChild(c);
    c.addEventListener('toggle', function (e) { if (e.newState === 'open') { var f = $('#tf-clauses .tf-quote'); if (f) c.style.minWidth = f.getBoundingClientRect().width + 'px'; fill(); } });
    function fill() {
      var r = quoteRange();
      c.innerHTML = '<div style="display:flex;flex-direction:column;gap:16px"><div style="display:flex;flex-direction:column"><span style="font-weight:500">Quote range</span><span style="font-weight:600;font-variant-numeric:tabular-nums" id="tf-qtxt">' + money(r[0]) + ' – ' + money(r[1]) + '</span></div>' +
        '<div style="display:flex;flex-direction:column;gap:4px"><span id="tf-qlab" class="pana-visually-hidden">Quote range</span><div class="pana-slider" id="tf-qs" aria-labelledby="tf-qlab" data-min="' + QMIN + '" data-max="' + QMAX + '" data-step="' + QSTEP + '" data-value="' + r.join(',') + '" data-min-steps="1" data-display="none" data-format="${v}"></div>' +
        '<div style="display:flex;justify-content:space-between"><small>' + money(QMIN) + '</small><small>' + money(QMAX) + '</small></div></div>' +
        '<hr><div style="display:flex;justify-content:space-between;gap:8px"><button type="button" class="pana-button pana-button--ghost pana-button--sm" id="tf-qclear"' + (r[0] > QMIN || r[1] < QMAX ? '' : ' disabled') + '>Clear</button><button type="button" class="pana-button pana-button--secondary pana-button--sm" data-quote-close>Done</button></div></div>';
      var sl = $('#tf-qs', c);
      PanaSlider.attach(sl);
      sl.addEventListener('pana-change', function (e) { $('#tf-qtxt').textContent = money(e.detail.value[0]) + ' – ' + money(e.detail.value[1]); });
      sl.addEventListener('pana-change-end', function (e) { commitQuote(e.detail.value); });
      $('#tf-qclear', c).addEventListener('click', function () { commitQuote([QMIN, QMAX]); fill(); });
      $('[data-quote-close]', c).addEventListener('click', function () { try { c.hidePopover(); } catch (err) {} var t = $('#tf-clauses .tf-quote__trigger'); if (t) t.focus(); });
    }
    function commitQuote(v) {
      S.filters = S.filters.filter(function (f) { return f.field !== 'quoted'; });
      if (v[0] > QMIN) S.filters.push({ field: 'quoted', operator: 'greater_than_or_equal', value: v[0] });
      if (v[1] < QMAX) S.filters.push({ field: 'quoted', operator: 'less_than_or_equal', value: v[1] });
      S.savedId = null; S.pages = 1;
      renderTable();
      var t = $('#tf-clauses .tf-quote');
      if (t) {
        var r = quoteRange(), has = r[0] > QMIN || r[1] < QMAX;
        t.classList.toggle('pana-filter-fill', has); t.classList.toggle('pana-filter-surface', !has);
        $('.tf-quote__trigger', t).classList.toggle('pana-filter-label-value', has); $('.tf-quote__trigger', t).classList.toggle('pana-filter-label-empty', !has);
        $('.tf-quote__text', t).textContent = !has ? 'Quote' : r[0] > QMIN && r[1] < QMAX ? 'Quote ' + money(r[0]) + ' – ' + money(r[1]) : r[0] > QMIN ? 'Quote over ' + money(r[0]) : 'Quote under ' + money(r[1]);
      }
      var cnt = $('.tf-filter-meta small'); var n = results().length; if (cnt) cnt.textContent = n + ' ' + (n === 1 ? 'result' : 'results');
    }
    c.addEventListener('toggle', function (e) { if (e.newState === 'closed') renderToolbar(); });
  }

  // ---------------------------------------------------------------- table
  var observer = null;
  function cellHtml(k, j) {
    var compact = S.view.density === 'compact', spacious = S.view.density === 'spacious';
    var one = compact ? ' class="tf-one-line"' : '';
    switch (k) {
      case 'summary':
        if (compact) return '<span class="tf-one-line" style="display:block">' + esc(j.summary) + '</span>';
        return '<div class="tf-job">' + (spacious ? '<span class="tf-job__media">' + ic('image', 'pana-icon--secondary') + '</span>' : '') + '<span class="tf-job__text"><span>' + esc(j.summary) + '</span><small>' + j.id + '</small></span></div>';
      case 'technician':
        var ini = j.technician.split(' ').map(function (w) { return w[0]; }).slice(0, 2).join('');
        return '<span class="tf-cell-row"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="' + esc(j.technician) + '"><span class="pana-avatar__initials">' + ini + '</span></span><span' + one + '>' + esc(j.technician) + '</span></span>';
      case 'status': return '<span class="pana-badge pana-badge--sm' + (STATUS_META[j.status][1] === 'neutral' ? '' : ' pana-badge--' + STATUS_META[j.status][1]) + '">' + STATUS_META[j.status][0] + '</span>';
      case 'priority': var p = PRIORITY_META[j.priority]; return '<span class="tf-cell-row"><span class="pana-status-dot pana-status-dot--' + p[1] + (j.priority === 'urgent' ? ' tf-status-dot--pulsing' : '') + '" role="img" aria-label="' + p[0] + '"></span><span' + one + '>' + p[0] + '</span></span>';
      case 'scheduledAt': return '<span' + one + '>' + fDate(j.scheduledAt) + ', ' + fTime(j.scheduledAt) + '</span>';
      case 'quoted': return '<span' + one + '>' + money(j.quoted) + '</span>';
      default: return '<span' + one + ' style="display:block">' + esc(j[k]) + '</span>';
    }
  }
  function renderTable() {
    var box = $('#tf-table');
    var rows = results(), cols = S.view.columnKeys;
    if (rows.length === 0) {
      box.innerHTML = '<div class="pana-empty-state" style="padding:48px 16px"><div class="pana-empty-state__icon" aria-hidden="true">' + ic('search', 'pana-icon--lg pana-icon--secondary').replace('pana-icon--sm ', '') + '</div><div class="pana-empty-state__text"><h3 class="pana-empty-state__title">No jobs match these filters</h3><p class="pana-empty-state__description">Try clearing a filter or widening the quote range.</p></div><div style="display:flex;gap:8px;justify-content:center;margin-top:16px"><button type="button" class="pana-button" id="tf-empty-clear">Clear all</button></div></div>';
      return;
    }
    var shown = rows.slice(0, S.pages * PAGE), more = rows.length > shown.length;
    var dens = S.view.density === 'balanced' ? '' : ' pana-table--' + S.view.density;
    var head = cols.map(function (k) {
      var w = WIDTH[k], ariaSort = S.sort && S.sort.key === k ? ' aria-sort="' + S.sort.dir + '"' : '';
      return '<th scope="col" data-key="' + k + '" data-width="' + w[0] + '"' + (w[1] ? ' data-min-width="' + w[1] + '"' : '') + (k === 'quoted' ? ' data-align="end"' : '') + (k !== 'equipment' && k !== 'address' ? ' data-sortable' : '') + ariaSort + '>' + COLS[k] + '</th>';
    }).join('');
    var body = '', lastGroup = null;
    shown.forEach(function (j) {
      if (S.view.grouping !== 'none') {
        var g = groupKey(j);
        if (g !== lastGroup) { lastGroup = g; var cnt = rows.filter(function (r) { return groupKey(r) === g; }).length; var col = !!S.collapsed[g]; body += '<tr data-group' + (col ? ' data-collapsed' : '') + '><th colspan="' + cols.length + '" scope="colgroup"><span class="pana-table__group-head"><button type="button" class="pana-table__group-toggle" data-group-toggle="' + esc(g) + '" aria-expanded="' + !col + '" aria-label="' + (col ? 'Expand' : 'Collapse') + ' group ' + esc(g) + '">' + ic('chevronDown') + '</button><span>' + esc(g) + ' <span class="pana-table__group-count">(' + cnt + ')</span></span></span></th></tr>'; }
        if (S.collapsed[g]) return;
      }
      body += '<tr data-key="' + j.id + '"' + (S.selected[j.id] ? ' aria-selected="true"' : '') + (S.active === j.id ? ' data-active' : '') + '>' + cols.map(function (k) { return '<td' + (k === 'quoted' ? ' data-align="end"' : '') + '>' + cellHtml(k, j) + '</td>'; }).join('') + '</tr>';
    });
    box.innerHTML = '<div class="tf-table-wrap pana-table-scroll"><table class="pana-table pana-table--hover pana-table--align-top' + dens + '" data-selectable data-select-width="48px" aria-label="Service jobs"><thead><tr>' + head + '</tr></thead><tbody>' + body + '</tbody></table></div>' +
      (more ? '<div class="tf-sentinel" id="tf-sentinel"></div>' : rows.length > PAGE ? '<div class="tf-sentinel"><small>All ' + rows.length + ' jobs loaded</small></div>' : '');
    var t = $('table', box);
    PanaTable.attach(t);
    sticky(t);
    t.addEventListener('pana-sort', function (e) { e.preventDefault(); S.sort = { key: e.detail.key, dir: e.detail.direction }; S.pages = 1; renderTable(); });
    t.addEventListener('pana-selection-change', function (e) {
      var vis = {}; shown.forEach(function (j) { vis[j.id] = 1; });
      Object.keys(S.selected).forEach(function (k) { if (vis[k]) delete S.selected[k]; });
      e.detail.keys.forEach(function (k) { S.selected[k] = 1; });
      renderToolbar();
    });
    t.tBodies[0].addEventListener('click', function (e) {
      var gt = e.target.closest('[data-group-toggle]');
      if (gt) { var gk = gt.getAttribute('data-group-toggle'), kb = gt.matches(':focus-visible'); if (S.collapsed[gk]) delete S.collapsed[gk]; else S.collapsed[gk] = 1; renderTable(); var nb = !kb || t.isConnected ? null : $('#tf-content [data-group-toggle="' + gk.replace(/"/g, '\\"') + '"]'); if (nb) nb.focus(); return; }
      if (e.target.closest('.pana-table__select, button, a')) return;
      var tr = e.target.closest('tr[data-key]'); if (!tr) return;
      S.active = tr.dataset.key; renderDetail();
      t.querySelectorAll('tr[data-active]').forEach(function (r) { r.removeAttribute('data-active'); }); tr.setAttribute('data-active', '');
    });
    if (observer) observer.disconnect();
    var sen = $('#tf-sentinel');
    if (sen && window.IntersectionObserver) {
      observer = new IntersectionObserver(function (en) {
        if (!en[0].isIntersecting || sen.dataset.loading) return;
        sen.dataset.loading = '1';
        sen.innerHTML = skeletonRows();
        setTimeout(function () { S.pages++; var sc = $('#tf-content').scrollTop; renderTable(); $('#tf-content').scrollTop = sc; }, 400);
      }, { root: $('#tf-content'), rootMargin: '200px' });
      observer.observe(sen);
    }
  }
  function skeletonRows() {
    var h = '';
    for (var r = 0; r < 5; r++) {
      h += '<div class="tf-skeleton-row">';
      S.view.columnKeys.forEach(function (k, i) { h += '<span><span class="pana-skeleton" style="--pana-skeleton-height:16px;--pana-skeleton-width:' + (60 + ((r * 7 + i * 13) % 35)) + '%;--pana-skeleton-index:' + (r * 2 + i) + '"></span></span>'; });
      h += '</div>';
    }
    return h;
  }
  function sticky(t) {
    if (COMPACT.matches) return;
    var n0 = { none: 0, one: 1, two: 2 }[S.view.stickyStart], n1 = { none: 0, one: 1, two: 2 }[S.view.stickyEnd];
    var ths = Array.prototype.slice.call(t.tHead.rows[0].cells);
    var startCount = n0 ? n0 + 1 : 0; // the selection column rides with the first columns
    var off = 0, starts = [];
    for (var i = 0; i < startCount && i < ths.length; i++) { starts.push([i, off]); off += ths[i].getBoundingClientRect().width; }
    var ends = []; off = 0;
    for (var e = 0; e < n1 && e < ths.length - startCount; e++) { var idx = ths.length - 1 - e; ends.push([idx, off]); off += ths[idx].getBoundingClientRect().width; }
    Array.prototype.forEach.call(t.rows, function (tr) {
      if (tr.hasAttribute('data-group')) return;
      starts.forEach(function (s, k) { var c = tr.cells[s[0]]; if (!c) return; c.classList.add('tf-sticky'); c.style.insetInlineStart = s[1] + 'px'; if (k === starts.length - 1) c.classList.add('tf-sticky--edge-start'); });
      ends.forEach(function (s, k) { var c = tr.cells[s[0]]; if (!c) return; c.classList.add('tf-sticky'); c.style.insetInlineEnd = s[1] + 'px'; if (k === ends.length - 1) c.classList.add('tf-sticky--edge-end'); });
    });
  }

  // ---------------------------------------------------------------- detail panel / sheet
  function detailHtml(j) {
    var p = PRIORITY_META[j.priority];
    var hist = JOBS.filter(function (x) { return x.customer === j.customer && x.id !== j.id; }).sort(function (a, b) { return b.scheduledAt.localeCompare(a.scheduledAt); });
    return '<div class="tf-detail-section"><div class="tf-detail-head"><div><div class="tf-cell-row"><span class="pana-badge pana-badge--' + STATUS_META[j.status][1] + '">' + STATUS_META[j.status][0] + '</span><span class="pana-status-dot pana-status-dot--' + p[1] + (j.priority === 'urgent' ? ' tf-status-dot--pulsing' : '') + '" role="img" aria-label="' + p[0] + ' priority"></span><small>' + p[0] + ' · ' + j.id + '</small></div><h2>' + esc(j.summary) + '</h2></div>' +
      '<button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button" data-close-detail aria-label="Close details">' + ic('x') + '</button></div>' +
      '<div class="tf-detail-actions"><button type="button" class="pana-button pana-button--sm">' + NEXT_ACTION[j.status] + '</button><button type="button" class="pana-button pana-button--secondary pana-button--sm">Edit job</button></div></div>' +
      '<hr>' +
      '<div class="tf-detail-section"><dl class="tf-meta">' +
      [['Customer', j.customer], ['Site address', j.address], ['Technician', j.technician], ['Scheduled', fDate(j.scheduledAt, true) + ', ' + fTime(j.scheduledAt)], ['Equipment', j.equipment], ['Quote', money(j.quoted)]].map(function (r) { return '<dt>' + r[0] + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') +
      '</dl></div><hr>' +
      '<div class="tf-detail-section" style="gap:8px"><h3>Site history</h3>' +
      (hist.length === 0 ? '<small>No other visits on file for this site.</small>' :
        '<div class="tf-history">' + hist.map(function (h) { return '<button type="button" class="tf-history-item" data-job="' + h.id + '"><span><span class="tf-clamp">' + esc(h.summary) + '</span><small>' + fDate(h.scheduledAt, true) + ' · ' + esc(h.technician) + '</small></span><span class="pana-badge pana-badge--' + STATUS_META[h.status][1] + '">' + STATUS_META[h.status][0] + '</span></button>'; }).join('') + '</div>') + '</div>';
  }
  function renderDetail() {
    var j = JOBS.filter(function (x) { return x.id === S.active; })[0];
    var panel = $('#tf-panel'), sheet = $('#tf-detail-sheet');
    if (!j) { panel.hidden = true; if (sheet.open) PanaSheet.close(sheet); return; }
    var html = detailHtml(j);
    if (PanaSheet.compact.matches) {
      panel.hidden = true;
      $('.pana-bottom-sheet__body', sheet).innerHTML = html.replace('class="tf-detail-section"', 'class="tf-detail-section" style="padding-top:0"');
      if (!sheet.open) PanaSheet.open(sheet);
    } else {
      if (sheet.open) PanaSheet.close(sheet);
      panel.hidden = false;
      $('#tf-panel-body').innerHTML = html;
    }
  }

  // ---------------------------------------------------------------- view options
  function viewBody(inSheet) {
    var v = S.view, sec = S.viewSection;
    if (sec === 'columns') {
      var shown = v.columnKeys, avail = ALL_COLS.filter(function (k) { return shown.indexOf(k) < 0; });
      return '<span id="tf-reorder-hint" class="pana-visually-hidden">Press Space or Enter to pick up a column. Use the arrow keys to move it, Space or Enter to drop, or Escape to cancel.</span><div class="tf-transfer">' +
        '<section role="group" aria-labelledby="tf-displayed"><header><span class="pana-field__label" id="tf-displayed">Displayed columns</span><button type="button" class="pana-button pana-button--ghost pana-button--sm" data-view-act="restore">Restore</button></header>' +
        (shown.length === 0 ? '<div class="tf-empty"><small>No columns are displayed.</small></div>' :
          '<ul data-pana-reorder id="tf-col-order">' + shown.map(function (k) {
            var locked = k === LOCKED;
            return '<li data-reorder-key="' + k + '" data-reorder-label="' + COLS[k] + '"><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button pana-reorder__grip" aria-label="Reorder ' + COLS[k] + '" aria-describedby="tf-reorder-hint">' + ic('grip') + '</button><span>' + COLS[k] + '</span>' +
              '<button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button" data-view-act="remove" data-col="' + k + '" aria-label="Remove ' + COLS[k] + '"' + (locked ? ' aria-disabled="true" data-pana-tooltip="' + LOCKED_MSG + '"' : '') + '>' + ic('x') + '</button></li>';
          }).join('') + '</ul>') + '</section>' +
        '<section role="group" aria-labelledby="tf-available"><header><span class="pana-field__label" id="tf-available">Available columns</span><button type="button" class="pana-button pana-button--ghost pana-button--sm" data-view-act="all"' + (avail.length ? '' : ' disabled') + '>Select all</button></header>' +
        (avail.length === 0 ? '<div class="tf-empty"><small>All columns are displayed.</small></div>' :
          '<ul>' + avail.map(function (k) { return '<li><span>' + COLS[k] + '</span><button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button" data-view-act="add" data-col="' + k + '" aria-label="Add ' + COLS[k] + '">' + ic('plus') + '</button></li>'; }).join('') + '</ul>') + '</section></div>';
    }
    var radios = function (name, label, hidden, items, val, dis) {
      return '<div class="pana-field' + (dis ? ' pana-field--disabled' : '') + '" role="radiogroup" aria-labelledby="tf-' + name + '-l"><div class="pana-field__labels"><span class="pana-field__label' + (hidden ? ' pana-field__label--hidden' : '') + '" id="tf-' + name + '-l">' + label + '</span></div><div class="pana-radio-list">' +
        items.map(function (o) { return '<label class="pana-radio-list__item"><input type="radio" class="pana-radio" name="tf-' + name + '" value="' + o[0] + '"' + (o[0] === val ? ' checked' : '') + (dis ? ' disabled' : '') + ' data-view-radio="' + name + '"><span class="pana-radio-list__content"><span class="pana-radio-list__label">' + o[1] + '</span></span></label>'; }).join('') + '</div>' +
        (dis ? '<span class="pana-field__description">Freezing is off on a narrow screen: a pinned column would leave too little width to scroll the rest.</span>' : '') + '</div>';
    };
    if (sec === 'density') return '<div class="tf-view__padded">' + radios('density', 'Density', true, [['compact', 'Compact'], ['balanced', 'Balanced'], ['spacious', 'Spacious']], v.density) + '</div>';
    if (sec === 'sticky') return '<div class="tf-view__padded">' + radios('stickyStart', 'First columns', false, [['none', 'None'], ['one', 'First column'], ['two', 'First two columns']], COMPACT.matches ? 'none' : v.stickyStart, COMPACT.matches) + radios('stickyEnd', 'Last columns', false, [['none', 'None'], ['one', 'Last column'], ['two', 'Last two columns']], COMPACT.matches ? 'none' : v.stickyEnd, COMPACT.matches) + '</div>';
    return '<div class="tf-view__padded">' + radios('grouping', 'Group rows by', true, [['none', 'None'], ['status', 'Status'], ['priority', 'Priority'], ['technician', 'Technician'], ['customer', 'Customer']], v.grouping) + '</div>';
  }
  function renderViewPopover() {
    var pop = $('#tf-view');
    var title = VIEW_SECTIONS.filter(function (s) { return s[0] === S.viewSection; })[0][1];
    pop.innerHTML = '<div class="tf-view"><nav class="tf-view__rail" aria-label="View options sections">' + VIEW_SECTIONS.map(function (s) {
      return '<button type="button" class="pana-button pana-button--' + (S.viewSection === s[0] ? 'secondary' : 'ghost') + '" data-view-section="' + s[0] + '"' + (S.viewSection === s[0] ? ' aria-current="true"' : '') + '>' + ic(s[2]) + s[1] + '</button>';
    }).join('') + '</nav><div class="tf-view__pane"><div class="tf-view__title"><h3>' + title + '</h3></div><div class="tf-view__body">' + viewBody(false) + '</div></div></div>';
    wireReorder(pop);
  }
  function renderViewSheet() {
    var body = $('#tf-view-sheet .pana-bottom-sheet__body');
    body.innerHTML = '<nav class="pana-tabs pana-tabs--divider" aria-label="View options"><div class="pana-tabs__strip" role="tablist">' + VIEW_SECTIONS.map(function (s) {
      return '<button type="button" class="pana-tab" role="tab" id="tf-vtab-' + s[0] + '" aria-controls="tf-vpanel" aria-selected="' + (S.viewSection === s[0]) + '" tabindex="' + (S.viewSection === s[0] ? 0 : -1) + '" data-value="' + s[0] + '">' + ic(s[2], 'pana-tab__icon') + '<span class="pana-tab__label" data-label="' + s[1] + '">' + s[1] + '</span></button>';
    }).join('') + '</div></nav><div id="tf-vpanel" role="tabpanel" aria-labelledby="tf-vtab-' + S.viewSection + '" style="padding-top:12px">' + viewBody(true) + '</div>';
    var tabs = $('.pana-tabs', body);
    PanaTabs.attach(tabs);
    tabs.addEventListener('pana-change', function (e) { S.viewSection = e.detail.value; renderViewSheet(); var t = $('#tf-vtab-' + S.viewSection); if (t) t.focus(); });
    wireReorder(body);
  }
  function rerenderView() { if ($('#tf-view').matches(':popover-open')) renderViewPopover(); if ($('#tf-view-sheet').open) renderViewSheet(); }
  function wireReorder(root) {
    var l = $('[data-pana-reorder]', root);
    if (!l) return;
    PanaTable.reorderable(l);
    l.addEventListener('pana-reorder', function (e) { S.view = Object.assign({}, S.view, { columnKeys: e.detail.keys }); S.savedId = null; renderTable(); });
  }
  function updateView(fn) { S.view = Object.assign({}, S.view, fn(S.view)); S.savedId = null; renderTable(); rerenderView(); }

  // ---------------------------------------------------------------- saved view dialog
  function summaryHtml(view, filters) {
    var tk = function (t) { return '<span class="pana-token"><span class="pana-token__label">' + esc(t) + '</span></span>'; };
    var parts = filters.map(function (f) { var fd = fieldFor(f.field); return fd.label + ': ' + (OP_LABELS[f.operator] || f.operator) + ' ' + valueText(fd, f.value); });
    parts.push(view.columnKeys.length + ' columns', 'Density: ' + view.density[0].toUpperCase() + view.density.slice(1));
    if (view.grouping !== 'none') parts.push('Grouped by ' + view.grouping);
    if (view.stickyStart !== 'none' || view.stickyEnd !== 'none') parts.push('Sticky columns');
    return '<div class="tf-summary">' + parts.map(tk).join('') + '</div>';
  }
  function openCreate() {
    var d = $('#tf-create-dialog');
    $('#tf-create-summary').innerHTML = summaryHtml(S.view, S.filters);
    $('#tf-name').value = '';
    $('#tf-create-ok').disabled = true;
    PanaDialog.open(d);
    $('#tf-name').focus();
  }

  // ---------------------------------------------------------------- events
  document.addEventListener('click', function (e) {
    var t = e.target;
    if (t.closest('#tf-saved-toggle')) { S.savedBar = !S.savedBar; renderToolbar(); return; }
    var cf = t.closest('[data-clear-field]'); if (cf) { setField(cf.getAttribute('data-clear-field')); return; }
    if (t.closest('#tf-clear') || t.closest('#tf-empty-clear')) { S.filters = []; S.query = ''; changed(); return; }
    if (t.closest('#tf-unselect')) { S.selected = {}; renderToolbar(); renderTable(); return; }
    var bulk = t.closest('[data-bulk]'); if (bulk) { alert(bulk.textContent.trim() + ': ' + Object.keys(S.selected).join(', ')); return; }
    var pre = t.closest('[data-preset]');
    if (pre) { var p = PRESETS.filter(function (x) { return x.key === pre.dataset.preset; })[0], js = JSON.stringify(p.filter); var on = S.filters.some(function (f) { return JSON.stringify(f) === js; }); S.filters = S.filters.filter(function (f) { return JSON.stringify(f) !== js; }); if (!on) S.filters.push(p.filter); changed(); return; }
    var sv = t.closest('[data-saved]'); if (sv) { applySaved(sv.dataset.saved || null); return; }
    if (t.closest('#tf-create')) { openCreate(); return; }
    if (t.closest('#tf-view-btn')) {
      if (PanaSheet.compact.matches) { renderViewSheet(); PanaSheet.open($('#tf-view-sheet'), t.closest('button')); return; }
      var pop = $('#tf-view'), b = t.closest('button');
      if (pop.matches(':popover-open')) { pop.hidePopover(); return; }
      renderViewPopover();
      pop.showPopover({ source: b });
      var r = b.getBoundingClientRect(), w = Math.min(660, innerWidth - 16);
      pop.style.width = w + 'px'; pop.style.left = Math.max(8, Math.min(r.right - w, innerWidth - w - 8)) + 'px'; pop.style.top = (r.bottom + 4) + 'px'; pop.dataset.side = 'below';
      b.setAttribute('aria-expanded', 'true');
      return;
    }
    var vs = t.closest('[data-view-section]'); if (vs) { S.viewSection = vs.dataset.viewSection; renderViewPopover(); var nb = $('[data-view-section="' + S.viewSection + '"]'); if (nb) nb.focus(); return; }
    var va = t.closest('[data-view-act]');
    if (va && va.getAttribute('aria-disabled') !== 'true') {
      var k = va.dataset.col, act = va.dataset.viewAct;
      updateView(function (v) {
        if (act === 'restore') return { columnKeys: DEFAULT_COLS.slice() };
        if (act === 'all') return { columnKeys: v.columnKeys.concat(ALL_COLS.filter(function (c) { return v.columnKeys.indexOf(c) < 0; })) };
        if (act === 'remove') return { columnKeys: v.columnKeys.filter(function (c) { return c !== k; }) };
        return { columnKeys: v.columnKeys.concat([k]) };
      });
      return;
    }
    if (t.closest('[data-close-detail]')) { S.active = null; renderDetail(); document.querySelectorAll('tr[data-active]').forEach(function (r) { r.removeAttribute('data-active'); }); return; }
    var hj = t.closest('[data-job]'); if (hj) { S.active = hj.dataset.job; renderDetail(); return; }
    if (t.closest('#tf-create-ok')) {
      var name = $('#tf-name').value.trim(); if (!name) return;
      var id = 'v' + Date.now();
      S.saved.push({ id: id, name: name, filters: S.filters.slice(), view: Object.assign({}, S.view) });
      S.savedId = id; S.savedBar = true;
      PanaDialog.close($('#tf-create-dialog'));
      renderToolbar();
    }
  });
  document.addEventListener('change', function (e) {
    var r = e.target.closest('[data-view-radio]'); if (!r) return;
    var key = r.dataset.viewRadio, o = {}; o[key] = r.value;
    updateView(function () { return o; });
  });
  document.addEventListener('input', function (e) { if (e.target.id === 'tf-name') $('#tf-create-ok').disabled = e.target.value.trim() === ''; });
  $('#tf-view') && $('#tf-view').addEventListener('toggle', function (e) { if (e.newState === 'closed') { var b = $('#tf-view-btn'); if (b) b.setAttribute('aria-expanded', 'false'); } });
  $('#tf-detail-sheet').addEventListener('pana-open-change', function (e) { if (!e.detail.open && PanaSheet.compact.matches) S.active = null; });

  // Detail panel resize (Resizable, reversed: drag left to widen)
  (function () {
    var h = $('#tf-resize'), panel = $('#tf-panel');
    h.addEventListener('pointerdown', function (e) {
      h.setPointerCapture(e.pointerId); h.setAttribute('data-dragging', '');
      var x0 = e.clientX, w0 = panel.getBoundingClientRect().width;
      function mv(ev) { panel.style.setProperty('--tf-panel-width', Math.max(280, Math.min(innerWidth * 0.5, w0 - (ev.clientX - x0))) + 'px'); }
      function up() { h.removeAttribute('data-dragging'); h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); var t = $('#tf-table table'); if (t && t._panaTable) t._panaTable.layout(); }
      h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up);
    });
    h.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: 16, ArrowRight: -16 }[e.key]; if (!d) return; e.preventDefault();
      panel.style.setProperty('--tf-panel-width', Math.max(280, Math.min(innerWidth * 0.5, panel.getBoundingClientRect().width + d)) + 'px');
    });
  })();

  buildQuote();
  renderProgress();
  renderToolbar();
  renderTable();
  COMPACT.addEventListener('change', function () { renderToolbar(); renderTable(); });
  PanaSheet.compact.addEventListener('change', renderDetail);
  window.TF = S;
})();
