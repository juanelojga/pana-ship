/* TextInput: clicking anywhere in the box focuses the input; a __clear
   button empties it (firing a real "input" event) and hides while empty;
   aria-disabled inputs ignore typing. Auto-attaches to .pana-text-input,
   or call PanaTextInput.attach(el). */
(function () {
  function attach(box) {
    if (box._panaTextInput) return;
    box._panaTextInput = true;
    var input = box.querySelector('.pana-text-input__input');
    var clear = box.querySelector('.pana-text-input__clear');
    if (!input) return;
    function sync() {
      if (clear) clear.hidden = input.value === '' || input.getAttribute('aria-disabled') === 'true' || input.readOnly;
    }
    box.addEventListener('mousedown', function (e) {
      if (e.target === input || e.target.closest('button')) return;
      e.preventDefault();
      input.focus();
    });
    input.addEventListener('input', sync);
    if (clear) clear.addEventListener('click', function () {
      input.value = '';
      input.dispatchEvent(new Event('input', { bubbles: true }));
      input.focus();
    });
    sync();
  }
  window.PanaTextInput = { attach: attach };
  document.addEventListener('DOMContentLoaded', function () {
    document.querySelectorAll('.pana-text-input').forEach(attach);
  });
})();
