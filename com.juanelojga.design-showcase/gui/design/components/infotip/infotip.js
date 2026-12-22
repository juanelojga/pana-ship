/*
 * InfoTip: hover and keyboard focus preview the help (via PanaTooltip); a click,
 * Enter or Space pins it open until Escape, a second press, a press outside, or
 * focus leaving. The press stops at the button so a surrounding label/row is not
 * toggled. PanaInfoTip.init(root) wires every .pana-infotip[data-pana-infotip].
 */
(function () {
  function wire(btn) {
    if (btn._panaInfoTip) return;
    var pinned = false, api;
    function unpin() { pinned = false; btn.setAttribute('aria-expanded', 'false'); }
    // Registered before PanaTooltip.attach so they can veto its auto-hide while pinned.
    btn.addEventListener('pointerleave', function (e) { if (pinned) e.stopImmediatePropagation(); });
    btn.addEventListener('focusout', function (e) {
      if (pinned && !(e.relatedTarget && api.el.contains(e.relatedTarget))) { unpin(); api.hide(); }
      if (pinned) e.stopImmediatePropagation();
    });
    btn.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'touch') e.stopImmediatePropagation(); });
    btn.addEventListener('click', function (e) {
      e.preventDefault(); e.stopPropagation();
      if (pinned) { unpin(); api.hide(); } else { pinned = true; btn.setAttribute('aria-expanded', 'true'); api.show(); }
    });
    api = window.PanaTooltip.attach(btn, btn.getAttribute('data-pana-infotip'), { placement: btn.getAttribute('data-placement') || 'above' });
    btn.setAttribute('aria-expanded', 'false');
    document.addEventListener('pointerdown', function (e) { if (pinned && !btn.contains(e.target) && !api.el.contains(e.target)) { unpin(); api.hide(); } });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && pinned) { unpin(); api.hide(); } }, true);
    btn._panaInfoTip = api;
  }
  window.PanaInfoTip = { init: function (root) { (root || document).querySelectorAll('.pana-infotip[data-pana-infotip]').forEach(wire); }, wire: wire };
})();
