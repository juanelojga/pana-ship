/*
 * Drawer behavior: [data-inbox-drawer-open="id"] opens the dialog modal,
 * [data-inbox-drawer-close] or a backdrop click closes it. Escape and focus
 * return come from the native <dialog>.
 */
(function () {
  document.addEventListener('click', function (e) {
    var opener = e.target.closest('[data-inbox-drawer-open]');
    if (opener) {
      var d = document.getElementById(opener.dataset.inboxDrawerOpen);
      if (d && !d.open) d.showModal();
      return;
    }
    if (e.target.closest('[data-inbox-drawer-close]')) {
      var open = e.target.closest('dialog.inbox-drawer');
      if (open) open.close();
      return;
    }
    if (e.target.matches && e.target.matches('dialog.inbox-drawer[open]')) e.target.close();
  });
})();
