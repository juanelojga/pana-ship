/* Pana base behaviors. Load on every page that uses the design system, before any
 * component script: `studio design` always puts it first in a trick's design/pana.js.
 *  - Input modality guard (window.PanaInput): sets data-pana-input="touch|mouse|keyboard"
 *    on <html> and data-pana-pressed on touch, which component CSS uses for hover and press.
 *  - Haptics (window.PanaHaptics): asks the Pana app for press feedback. The app owns
 *    native capabilities; a trick never vibrates itself. Put data-pana-haptic="press" on a
 *    button that commits something (Save, Done, Delete), or call PanaHaptics.press().
 * No framework, no build step.
 */

/* Shared input modality guard. Load once alongside component CSS.
 * CSS capability queries provide the no-JS baseline; pointer events distinguish
 * touch from mouse on hybrids without compatibility mouse-event sticky hover.
 */
(function () {
  'use strict';
  if (window.PanaInput) return;
  window.PanaInput = true;
  var root = document.documentElement, touch = null, pressed = [];
  function clearPress() {
    pressed.forEach(function (el) { el.removeAttribute('data-pana-pressed'); });
    pressed = [];
  }
  function cancel() {
    clearPress();
    if (touch) root.setAttribute('data-pana-touch-cancelled', '');
  }
  function modality(e) {
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      root.setAttribute('data-pana-input', 'touch');
    } else if (e.pointerType === 'mouse' && !touch) {
      root.setAttribute('data-pana-input', 'mouse');
    }
  }
  document.addEventListener('pointerdown', function (e) {
    clearPress();
    modality(e);
    root.removeAttribute('data-pana-touch-cancelled');
    if (e.pointerType === 'touch' || e.pointerType === 'pen') {
      touch = {id: e.pointerId, x: e.clientX, y: e.clientY};
      // Mirror the native active ancestry; never capture or prevent scrolling.
      for (var el = e.target; el && el !== root; el = el.parentElement) {
        el.setAttribute('data-pana-pressed', '');
        pressed.push(el);
      }
    }
  }, {capture: true, passive: true});
  document.addEventListener('pointermove', function (e) {
    modality(e);
    if (touch && e.pointerId === touch.id && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > 8) cancel();
  }, {capture: true, passive: true});
  document.addEventListener('pointercancel', function (e) {
    if (touch && e.pointerId === touch.id) { cancel(); touch = null; }
  }, true);
  document.addEventListener('pointerup', function (e) {
    if (touch && e.pointerId === touch.id) { cancel(); touch = null; }
  }, true);
  document.addEventListener('scroll', cancel, {capture: true, passive: true});
  document.addEventListener('keydown', function (e) {
    root.removeAttribute('data-pana-touch-cancelled');
    // Hardware keyboard navigation brings focus rings back on touch devices.
    if (/^(Tab|Arrow|Enter$| $|Escape$|Home$|End$)/.test(e.key) && !touch) root.setAttribute('data-pana-input', 'keyboard');
  }, true);
  window.addEventListener('blur', function () { cancel(); touch = null; });
}());

/* Haptics. Outside the Pana app (a plain browser tab) it does nothing. */
(function () {
  'use strict';
  if (window.PanaHaptics) return;
  function press() {
    if (window.parent === window) return;
    // The message type is the app's protocol; it predates the pana- names.
    window.parent.postMessage({ type: 'paco:haptic', feedback: 'press' }, '*');
  }
  window.PanaHaptics = { press: press };
  // Capture phase, before an async action disables its button. Never delays the action.
  document.addEventListener('click', function (event) {
    var button = event.target.closest && event.target.closest('[data-pana-haptic="press"]');
    if (!button || button.disabled || button.getAttribute('aria-disabled') === 'true') return;
    press();
  }, true);
}());
