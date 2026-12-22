// Design Showcase GUI: every design system component, rendered live next to its
// markup. Read-only and GUI-only, so there is no SDK, query or event.
// Routes are hash based, so each detail is a history entry and Pana shows Back:
//   #                     home (all components)
//   #component/<id>       examples and spec of one component
//   #foundation/<id>      tokens or base
//   #template/<id>        a full-screen template
const view = document.getElementById('view');
const icon = (name, cls = 'pana-icon pana-icon--sm') => window.PanaIcons.svg(name, cls);
const esc = (s) =>
  String(s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c],
  );

// Overlays need room inside their frame to open.
const TALL = new Set([
  'alertdialog',
  'bottomsheet',
  'calendar',
  'commandpalette',
  'contextmenu',
  'dateinput',
  'dialog',
  'dropdown',
  'filteroverflow',
  'infotip',
  'multiselector',
  'popover',
  'selector',
  'timeinput',
  'toast',
  'tooltip',
  'typeahead',
]);

let data = null;
let loadError = null;
let filter = { category: 'All', query: '' };
const frames = new Set();

export function start() {
  window.onPanaTheme = (theme) =>
    frames.forEach((f) => {
      try {
        f.contentDocument.documentElement.dataset.theme = theme;
      } catch {
        /* not loaded yet */
      }
    });
  window.addEventListener('hashchange', () => {
    render();
    view.focus({ preventScroll: true });
    window.scrollTo(0, 0);
  });
  render();
  load();
}

async function load() {
  try {
    const r = await fetch('catalog.json', { cache: 'no-cache' });
    if (!r.ok) throw new Error(`Could not load the catalog (${r.status})`);
    data = await r.json();
    loadError = null;
  } catch (err) {
    loadError = err.message || String(err);
  }
  render();
}

function route() {
  const [kind, id] = location.hash.replace(/^#/, '').split('/');
  return { kind: kind || 'home', id };
}

function render() {
  frames.clear();
  if (loadError) return renderError();
  if (!data) return renderLoading();
  const r = route();
  if (r.kind === 'component') return renderComponent(data.components.find((c) => c.id === r.id));
  if (r.kind === 'foundation' && r.id === 'tokens') return renderTokens();
  if (r.kind === 'foundation' && r.id === 'base')
    return renderGalleryPage('base', 'Base', data.foundations[1].summary);
  if (r.kind === 'template') return renderTemplate(data.templates.find((t) => t.id === r.id));
  renderHome();
}

// ---------- states ----------

function renderLoading() {
  const row = (i) =>
    `<div class="pana-skeleton" aria-hidden="true" style="--pana-skeleton-width: 100%; --pana-skeleton-height: 48px; --pana-skeleton-index: ${i}"></div>`;
  view.innerHTML = `<div class="page page--narrow" aria-busy="true" aria-label="Loading components">
    <div class="skeleton-list">${[0, 1, 2, 3, 4, 5].map(row).join('')}</div></div>`;
}

function renderError() {
  view.innerHTML = `<div class="page page--narrow">
    <div class="pana-empty-state">
      <div class="pana-empty-state__icon" aria-hidden="true">${icon('alert-02', 'pana-icon pana-icon--lg pana-icon--secondary')}</div>
      <div class="pana-empty-state__text">
        <h3 class="pana-empty-state__title">The components did not load</h3>
        <p class="pana-empty-state__description">${esc(loadError)}</p>
      </div>
      <div class="pana-empty-state__actions"><button type="button" class="pana-button pana-button--primary" id="retry">Try again</button></div>
    </div></div>`;
  document.getElementById('retry').addEventListener('click', () => {
    loadError = null;
    render();
    load();
  });
}

function renderNotFound(what) {
  view.innerHTML = `<div class="page page--narrow">
    <div class="pana-empty-state">
      <div class="pana-empty-state__icon" aria-hidden="true">${icon('search-01', 'pana-icon pana-icon--lg pana-icon--secondary')}</div>
      <div class="pana-empty-state__text">
        <h3 class="pana-empty-state__title">No ${esc(what)} with that name</h3>
        <p class="pana-empty-state__description">It may have been renamed in a newer design system version.</p>
      </div>
      <div class="pana-empty-state__actions"><a class="pana-button pana-button--primary" href="#">See all components</a></div>
    </div></div>`;
}

// ---------- home ----------

function entries() {
  const all = [
    ...data.foundations.map((f) => ({
      ...f,
      category: 'Foundations',
      href: `#foundation/${f.id}`,
    })),
    ...data.components.map((c) => ({ ...c, href: `#component/${c.id}` })),
    ...data.templates.map((t) => ({ ...t, category: 'Templates', href: `#template/${t.id}` })),
  ];
  const q = filter.query.trim().toLowerCase();
  return all.filter(
    (e) =>
      (filter.category === 'All' || e.category === filter.category) &&
      (!q || `${e.title} ${e.id} ${e.summary}`.toLowerCase().includes(q)),
  );
}

function renderHome() {
  const tabs = ['All', ...data.categories];
  view.innerHTML = `<div class="page page--narrow">
    <div class="page__head">
      <p>${data.components.length} components, ${data.tokens.length} tokens and ${data.templates.length} templates from the Pana Design System <span class="pana-badge pana-badge--sm">${esc(data.tag)}</span>. Open one to see it live next to its markup.</p>
    </div>
    <div class="home__tools">
      <nav class="pana-tabs pana-tabs--divider home__tabs" aria-label="Categories">
        <div class="pana-tabs__strip">
          ${tabs.map((t) => `<button type="button" class="pana-tab" data-value="${esc(t)}"${t === filter.category ? ' aria-current="true"' : ''}><span class="pana-tab__label" data-label="${esc(t)}">${esc(t)}</span></button>`).join('')}
        </div>
      </nav>
      <div class="pana-field">
        <div class="pana-text-input">
          ${icon('search-01', 'pana-icon pana-icon--sm pana-icon--secondary')}
          <input class="pana-text-input__input" id="q" type="search" placeholder="Search components" aria-label="Search components" value="${esc(filter.query)}">
        </div>
      </div>
    </div>
    <div id="results"></div>
  </div>`;
  view.querySelectorAll('.pana-tab').forEach((tab) =>
    tab.addEventListener('click', () => {
      filter.category = tab.dataset.value;
      view
        .querySelectorAll('.pana-tab')
        .forEach((t) =>
          t === tab ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current'),
        );
      renderResults();
    }),
  );
  const q = document.getElementById('q');
  q.addEventListener('input', () => {
    filter.query = q.value;
    renderResults();
  });
  renderResults();
}

function renderResults() {
  const box = document.getElementById('results');
  const list = entries();
  if (!list.length) {
    box.innerHTML = `<div class="pana-empty-state">
      <div class="pana-empty-state__icon" aria-hidden="true">${icon('search-01', 'pana-icon pana-icon--lg pana-icon--secondary')}</div>
      <div class="pana-empty-state__text">
        <h3 class="pana-empty-state__title">Nothing matches “${esc(filter.query)}”</h3>
        <p class="pana-empty-state__description">Try a component name such as Button or Dialog.</p>
      </div></div>`;
    return;
  }
  const groups = data.categories
    .map((cat) => [cat, list.filter((e) => e.category === cat)])
    .filter(([, l]) => l.length);
  box.innerHTML = groups
    .map(
      ([cat, items]) => `<section class="pana-group" aria-labelledby="g-${esc(cat)}">
    <h2 class="pana-group__label" id="g-${esc(cat)}">${esc(cat)} · ${items.length}</h2>
    <div class="pana-group__card">
      ${items
        .map(
          (e) => `<a class="pana-group__row" href="${e.href}">
        <span class="row-text"><span>${esc(e.title)}</span><br><small class="row-summary">${esc(e.summary)}</small></span>
        ${icon('arrow-right-01', 'pana-icon pana-icon--sm pana-group__chevron')}
      </a>`,
        )
        .join('')}
    </div>
  </section>`,
    )
    .join('');
}

// ---------- component detail ----------

function renderComponent(c) {
  if (!c) return renderNotFound('component');
  const mode = sessionStorage.getItem('showcase-mode') || 'examples';
  const link = (id) =>
    `<a class="pana-link" href="#component/${id}">${esc(data.components.find((x) => x.id === id)?.title || id)}</a>`;
  view.innerHTML = `<div class="page">
    <div class="page__head">
      <h1>${esc(c.title)}</h1>
      <p>${esc(c.summary)}.</p>
      <div class="page__meta"><span class="pana-badge">${esc(c.category)}</span></div>
    </div>
    <dl class="facts">
      <dt>Files</dt><dd>${c.files.map((f) => `<code>${esc(f)}</code>`).join(' ') || '—'}</dd>
      <dt>Requires</dt><dd>${c.requires.map(link).join(', ') || 'nothing'}</dd>
      <dt>Used by</dt><dd>${c.usedBy.map(link).join(', ') || 'nothing'}</dd>
    </dl>
    <div class="pana-segmented" role="radiogroup" aria-label="Show">
      <button type="button" role="radio" class="pana-segmented__item" aria-checked="${mode === 'examples'}" tabindex="${mode === 'examples' ? 0 : -1}" data-value="examples">Examples</button>
      <button type="button" role="radio" class="pana-segmented__item" aria-checked="${mode === 'spec'}" tabindex="${mode === 'spec' ? 0 : -1}" data-value="spec">Spec</button>
    </div>
    <div id="panel"></div>
  </div>`;
  const panel = document.getElementById('panel');
  const show = (m) => {
    sessionStorage.setItem('showcase-mode', m);
    frames.clear();
    if (m === 'spec') {
      panel.innerHTML = `<div class="pana-markdown" role="document">${c.readme}</div>`;
    } else {
      panel.innerHTML = c.sections
        .map(
          (s, si) => `<section class="section">
        <h2>${esc(s.title)}</h2>
        ${s.intro ? `<p>${esc(s.intro)}</p>` : ''}
        ${s.examples.map((ex, ei) => exampleCard(c.id, s, ex, `${si}-${ei}`)).join('')}
        ${s.notes.map((n) => `<p>${esc(n)}</p>`).join('')}
      </section>`,
        )
        .join('');
      mountExamples(panel, c);
    }
  };
  view.querySelector('.pana-segmented').addEventListener('change', (e) => show(e.detail.value));
  wireSegmentedFallback(show);
  show(mode);
}

// segmentedcontrol.js dispatches `change`; keep clicks working if it ever does not.
function wireSegmentedFallback(show) {
  view.querySelectorAll('.pana-segmented__item').forEach((b) =>
    b.addEventListener('click', () => {
      if (sessionStorage.getItem('showcase-mode') === b.dataset.value) return;
      view.querySelectorAll('.pana-segmented__item').forEach((o) => {
        o.setAttribute('aria-checked', String(o === b));
        o.tabIndex = o === b ? 0 : -1;
      });
      show(b.dataset.value);
    }),
  );
}

function exampleCard(id, section, ex, key) {
  return `<article class="example" data-key="${key}" data-page="${esc(section.page)}">
    <div class="example__head">
      <span>${esc(ex.label)}</span>
      <button type="button" class="pana-button pana-button--ghost pana-button--sm" data-copy="${key}">${icon('clipboard')}Copy</button>
    </div>
    ${ex.note ? `<p class="example__note">${esc(ex.note)}</p>` : ''}
    <iframe class="example__frame" title="${esc(ex.label)} example" ${TALL.has(id) ? 'style="min-height: 360px"' : ''}></iframe>
    <pre class="example__code"><code>${esc(ex.html)}</code></pre>
  </article>`;
}

function mountExamples(panel, c) {
  const byKey = {};
  c.sections.forEach((s, si) =>
    s.examples.forEach((ex, ei) => {
      byKey[`${si}-${ei}`] = { ex, page: s.page };
    }),
  );
  panel
    .querySelectorAll('[data-copy]')
    .forEach((btn) => btn.addEventListener('click', () => copy(byKey[btn.dataset.copy].ex.html)));
  const io = new IntersectionObserver(
    (list) =>
      list.forEach((entry) => {
        if (!entry.isIntersecting) return;
        io.unobserve(entry.target);
        const { ex, page } = byKey[entry.target.dataset.key];
        loadFrame(entry.target.querySelector('iframe'), page, ex.html);
      }),
    { rootMargin: '400px 0px' },
  );
  panel.querySelectorAll('.example').forEach((el) => io.observe(el));
}

function frameDoc(page, body) {
  const assets = data.pages[page] || { head: '', scripts: '' };
  const base = new URL('design/gallery/', location.href).href;
  const theme = document.documentElement.dataset.theme;
  return `<!doctype html><html lang="en" data-theme="${theme}"><head><meta charset="utf-8">
<base href="${base}">
${assets.head}
<script>document.documentElement.dataset.theme = ${JSON.stringify(theme)};</script>
<style>html, body { background: transparent; } body { margin: 0; } main.gallery { margin: 0; padding: 16px; max-width: none; border: 0; box-shadow: none; background: transparent; }
main.gallery > .gallery-section { margin: 0; padding: 0; border: 0; border-radius: 0; box-shadow: none; background: transparent; }
main.gallery .gallery-example { margin: 0; }</style>
</head><body><main class="gallery"><section class="gallery-section"><div class="gallery-example">
${body}
</div></section></main>
${assets.scripts}
</body></html>`;
}

function loadFrame(frame, page, html) {
  frames.add(frame);
  frame.addEventListener(
    'load',
    () => {
      const doc = frame.contentDocument;
      if (!doc) return;
      // Links inside examples must not navigate the frame away.
      doc.addEventListener('click', (e) => {
        if (e.target.closest('a[href]')) e.preventDefault();
      });
      const fit = () => {
        frame.style.height = `${Math.max(doc.documentElement.scrollHeight, 80)}px`;
      };
      new ResizeObserver(fit).observe(doc.body);
      fit();
    },
    { once: true },
  );
  frame.srcdoc = frameDoc(page, html);
}

async function copy(text) {
  try {
    await navigator.clipboard.writeText(text);
    window.PanaToast?.show({ message: 'Markup copied', duration: 2500 });
  } catch {
    window.PanaToast?.show({
      message: 'Copy is blocked here. Select the code instead.',
      duration: 4000,
    });
  }
}

// ---------- foundations and templates ----------

function renderGalleryPage(page, title, summary) {
  view.innerHTML = `<div class="page">
    <div class="page__head"><h1>${esc(title)}</h1><p>${esc(summary)}.</p></div>
    <article class="example example--template">
      <iframe class="example__frame" title="${esc(title)}" src="design/gallery/${page}.html?theme=${document.documentElement.dataset.theme}"></iframe>
    </article>
  </div>`;
  watchFullFrame(view.querySelector('iframe'));
}

function renderTemplate(t) {
  if (!t) return renderNotFound('template');
  view.innerHTML = `<div class="page">
    <div class="page__head"><h1>${esc(t.title)}</h1><p>A whole screen built only from design system components, from <code>${esc(t.path.replace('design/', ''))}</code>.</p></div>
    <article class="example example--template">
      <div class="example__head"><span>Live</span>
        <button type="button" class="pana-button pana-button--ghost pana-button--sm" id="copy-page">${icon('clipboard')}Copy page</button></div>
      <iframe class="example__frame" title="${esc(t.title)} template" src="${t.path}?theme=${document.documentElement.dataset.theme}"></iframe>
      <pre class="example__code"><code>${esc(t.html)}</code></pre>
    </article>
  </div>`;
  document.getElementById('copy-page').addEventListener('click', () => copy(t.html));
  frames.add(view.querySelector('iframe'));
}

function watchFullFrame(frame) {
  frames.add(frame);
  frame.addEventListener(
    'load',
    () => {
      const doc = frame.contentDocument;
      const fit = () => {
        frame.style.height = `${doc.documentElement.scrollHeight}px`;
      };
      new ResizeObserver(fit).observe(doc.body);
      fit();
    },
    { once: true },
  );
}

function renderTokens() {
  const groups = {};
  for (const t of data.tokens) (groups[t.group] ||= []).push(t);
  const isColor = (v) => /^(#|rgb|hsl|color)/i.test(v || '');
  const value = (v) =>
    `<span class="tokens__value">${isColor(v) ? `<span class="swatch" style="background:${esc(v)}"></span>` : ''}<code>${esc(v)}</code></span>`;
  view.innerHTML = `<div class="page">
    <div class="page__head"><h1>Tokens</h1>
      <p>Every color, space, radius, font, shadow and motion value comes from one of these. Use the variable, never the raw value.</p></div>
    ${Object.entries(groups)
      .map(
        ([g, list]) => `<section class="section">
      <h2>${esc(g)} · ${list.length}</h2>
      <div class="tokens-wrap"><table class="tokens">
        <thead><tr><th>Token</th><th>Light</th><th>Dark</th></tr></thead>
        <tbody>${list
          .map(
            (t) => `<tr>
          <td><code>${esc(t.name)}</code></td>
          <td>${value(t.light)}</td>
          <td>${t.dark === t.light ? '<span class="row-summary">same</span>' : value(t.dark)}</td>
        </tr>`,
          )
          .join('')}</tbody>
      </table></div>
    </section>`,
      )
      .join('')}
  </div>`;
}
