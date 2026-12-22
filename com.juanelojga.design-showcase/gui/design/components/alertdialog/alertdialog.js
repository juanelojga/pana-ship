/*
 * AlertDialog behavior.
 *
 * The native <dialog> already provides what an alert dialog needs:
 * showModal() makes the rest of the page inert, Escape closes it, the
 * [autofocus] button gets focus on open, and focus returns to the opener
 * on close. This file wires openers and keeps Tab cycling inside the
 * dialog (natively it would escape to the browser's address bar):
 *
 *   <button data-pana-alert-dialog-open="delete-board">Delete board</button>
 *
 * When it closes, the dialog fires "close"; dialog.returnValue is the
 * value of the button that closed it ("" for Escape).
 */
(function () {
  document.addEventListener('click', function (event) {
    var opener = event.target.closest('[data-pana-alert-dialog-open]');
    if (!opener) return;
    var dialog = document.getElementById(opener.dataset.panaAlertDialogOpen);
    if (dialog && !dialog.open) {
      dialog.returnValue = '';
      dialog.showModal();
    }
  });

  // A disabled or busy action (aria-disabled) must not close the dialog.
  document.addEventListener('submit', function (event) {
    var submitter = event.submitter;
    if (submitter && submitter.getAttribute('aria-disabled') === 'true') {
      event.preventDefault();
    }
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Tab') return;
    var dialog = document.querySelector('dialog.pana-dialog--alert[open]');
    if (!dialog) return;
    var focusable = dialog.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    if (!focusable.length) return;
    var first = focusable[0];
    var last = focusable[focusable.length - 1];
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });
})();
