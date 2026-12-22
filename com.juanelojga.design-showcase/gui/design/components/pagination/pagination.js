/*
 * Pagination behavior: <nav class="pana-pagination" data-pana-pagination data-pages="10">.
 * Keeps prev/next disabled at the ends, clamps the input and fires
 * "pana-page" (bubbles, detail.page) on the nav.
 */
(function () {
  function set(nav, page) {
    var max = +nav.dataset.pages || 1;
    page = Math.min(max, Math.max(1, page | 0 || 1));
    nav.dataset.page = page;
    var input = nav.querySelector('.pana-pagination__input');
    if (input) input.value = page;
    var steps = nav.querySelectorAll('.pana-pagination__step');
    if (steps[0]) steps[0].disabled = page <= 1;
    if (steps[1]) steps[1].disabled = page >= max;
    nav.querySelectorAll('.pana-pagination__dot').forEach(function (d, i) { d.setAttribute('aria-checked', String(i + 1 === page)); });
    nav.dispatchEvent(new CustomEvent('pana-page', { bubbles: true, detail: { page: page } }));
  }
  window.PanaPagination = { set: set };
  document.addEventListener('click', function (e) {
    var nav = e.target.closest('[data-pana-pagination]');
    if (!nav) return;
    var step = e.target.closest('.pana-pagination__step');
    var dot = e.target.closest('.pana-pagination__dot');
    var page = +nav.dataset.page || 1;
    if (step) set(nav, page + (step === nav.querySelectorAll('.pana-pagination__step')[0] ? -1 : 1));
    else if (dot) set(nav, [].indexOf.call(nav.querySelectorAll('.pana-pagination__dot'), dot) + 1);
  });
  document.addEventListener('change', function (e) {
    if (!e.target.matches('.pana-pagination__input')) return;
    var nav = e.target.closest('[data-pana-pagination]');
    if (nav) set(nav, +e.target.value);
  });
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('[data-pana-pagination]').forEach(function (n) { set(n, +n.dataset.page || 1); });
  });
})();
