/* FileInput: lists picked/dropped files after [data-pana-file-input]; fires "pana-files" (detail.files). */
(function () {
  function size(b) { return b < 1024 ? b + ' B' : b < 1048576 ? Math.round(b / 1024) + ' KB' : (b / 1048576).toFixed(1) + ' MB'; }
  function list(label) {
    var ul = label.nextElementSibling;
    if (!ul || !ul.classList.contains('pana-file-input__files')) {
      ul = document.createElement('ul'); ul.className = 'pana-file-input__files'; label.after(ul);
    }
    return ul;
  }
  function render(label) {
    var ul = list(label); ul.textContent = '';
    (label._files || []).forEach(function (f, i) {
      var li = document.createElement('li'); li.className = 'pana-file-input__file';
      var n = document.createElement('span'); n.textContent = f.name;
      var s = document.createElement('span'); s.className = 'pana-file-input__size'; s.textContent = size(f.size);
      var x = document.createElement('button'); x.type = 'button'; x.className = 'pana-file-input__remove';
      x.setAttribute('aria-label', 'Remove ' + f.name); x.textContent = '×';
      x.onclick = function () { label._files.splice(i, 1); render(label); };
      li.append(n, s, x); ul.appendChild(li);
    });
    label.dispatchEvent(new CustomEvent('pana-files', { bubbles: true, detail: { files: label._files || [] } }));
  }
  function addFiles(label, files) { label._files = (label._files || []).concat([].slice.call(files)); render(label); }
  document.addEventListener('change', function (e) {
    var label = e.target.closest('[data-pana-file-input]');
    if (label && e.target.files) { addFiles(label, e.target.files); e.target.value = ''; }
  });
  ['dragenter', 'dragover'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      var l = e.target.closest && e.target.closest('[data-pana-file-input]');
      if (l) { e.preventDefault(); l.classList.add('pana-file-input--dragover'); }
    });
  });
  ['dragleave', 'drop'].forEach(function (t) {
    document.addEventListener(t, function (e) {
      var l = e.target.closest && e.target.closest('[data-pana-file-input]');
      if (!l) return;
      l.classList.remove('pana-file-input--dragover');
      if (t === 'drop') { e.preventDefault(); addFiles(l, e.dataTransfer.files); }
    });
  });
  window.PanaFileInput = { add: addFiles };
})();
