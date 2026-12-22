/* Dismiss the frame and move focus to the next banner action, as in the static kit. */
document.addEventListener('click', function (event) {
  var button = event.target.closest('[data-pana-banner-dismiss]');
  if (!button) return;
  var frame = button.closest('.pana-banner-frame');
  if (!frame) return;
  var next = frame.nextElementSibling;
  frame.remove();
  if (next) next.querySelector('button')?.focus();
});
