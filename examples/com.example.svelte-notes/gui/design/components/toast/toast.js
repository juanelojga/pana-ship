/* Toast: PanaToast.show({message, action?, onAction?, duration?=5000}) -> {dismiss}. */
(function () {
  var region;
  function show(o) {
    if (!region) {
      region = document.createElement('div'); region.className = 'pana-toast-region';
      region.setAttribute('aria-live', 'polite'); document.body.appendChild(region);
    }
    var t = document.createElement('div'); t.className = 'pana-toast pana-toast--entering'; t.setAttribute('role', 'status');
    var m = document.createElement('span'); m.className = 'pana-toast__message'; m.textContent = o.message; t.appendChild(m);
    var timer, done = false;
    function dismiss() {
      if (done) return; done = true; clearTimeout(timer);
      t.classList.add('pana-toast--leaving');
      setTimeout(function () { t.remove(); }, 250);
    }
    if (o.action) {
      var a = document.createElement('button'); a.type = 'button'; a.className = 'pana-toast__action'; a.textContent = o.action;
      a.onclick = function () { if (o.onAction) o.onAction(); dismiss(); };
      t.appendChild(a);
    }
    var x = document.createElement('button'); x.type = 'button'; x.className = 'pana-toast__close'; x.setAttribute('aria-label', 'Dismiss');
    x.innerHTML = '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-01"><path d="M18.9991 19L5 5.00098" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 5L5.00092 18.999" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>';
    x.onclick = dismiss; t.appendChild(x);
    function arm() { timer = setTimeout(dismiss, o.duration || 5000); }
    t.addEventListener('mouseenter', function () { clearTimeout(timer); });
    t.addEventListener('mouseleave', arm);
    region.appendChild(t);
    requestAnimationFrame(function () { requestAnimationFrame(function () { t.classList.remove('pana-toast--entering'); }); });
    arm();
    return { dismiss: dismiss, el: t };
  }
  window.PanaToast = { show: show };
})();
