/* TextArea autosize: textarea[data-pana-autosize] grows to fit (max via CSS max-height). */
(function () {
  function fit(t) { t.style.height = 'auto'; t.style.height = t.scrollHeight + 'px'; }
  document.addEventListener('input', function (e) { if (e.target.matches('textarea[data-pana-autosize]')) fit(e.target); });
  window.PanaTextArea = { fit: fit };
})();
