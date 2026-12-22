// Gallery theme: ?theme=light|dark forces a theme; otherwise the choice saved
// by the gallery header toggle (localStorage); otherwise follow the system.
(function () {
  var theme = new URLSearchParams(location.search).get('theme');
  if (theme !== 'light' && theme !== 'dark') {
    try { theme = localStorage.getItem('pana-gallery-theme'); } catch (e) { theme = null; }
  }
  if (theme === 'light' || theme === 'dark') document.documentElement.dataset.theme = theme;
})();
