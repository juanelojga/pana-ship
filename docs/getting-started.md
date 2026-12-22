# Getting started: build a trick with the Pana Design System

> **Fastest path:** [Build a trick, start to finish](build-a-trick.md) scaffolds a Svelte GUI plus a Python backend, generates every handler in all the files that name it (`npm run trick:add`), and checks them (`npm run trick:check`). This page is the plain HTML/JS path with no build step, and the background both paths share.

A **trick** is an app that runs inside Pana: a folder with a manifest, a skill doc for the agent and a GUI that Pana shows in an iframe next to the chat. The **Pana Design System** is the UI kit tricks use so they look and behave like Pana: tokens, base CSS, 56 components, icons and templates. It is plain HTML, CSS and vanilla JS, with no build step. To write the GUI in Svelte and TypeScript instead, start from the template in [Svelte, Vite and TypeScript tricks](svelte.md): it compiles to the same plain files. Run `npm run format` before committing and `npm run check` to lint everything ([code style](svelte.md#6-develop-and-test)).

Sources: [`design/DESIGN.md`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/DESIGN.md) (which component to pick), [`docs/design.md`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/docs/design.md) (rules for trick GUIs), the starter in [`studio/template/gui/`](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0/studio/template/gui), and Pana's own answers about the trick platform (Dec 2026). Read those for the full text; this page is the short path.

## 1. The trick folder

```
com.you.mytrick/            folder name == manifest id
  manifest.json
  SKILL.md                  what the agent (Pana) can do with the trick
  install.sh                must exist and be executable
  uninstall.sh              must exist and be executable
  gui/
    index.html              entrypoint
    app.css                 your layout only
    app.js
    design/                 the design system files the trick uses
```

`manifest.json` needs `id`, `name` and `version`. A GUI trick adds `icon` (a Huge Icons name, `"hugeicons:<name>"`) and `entrypoint` (defaults to `gui/index.html`, must stay inside `gui/`). Tricks with a backend add `queries`, `events`, `app_support_dir` and `links`. See [Building a trick backend](backend.md). A GUI-only trick needs no handlers, and its `install.sh` / `uninstall.sh` can just `exit 0`. See [`com.juanelojga.design-showcase/`](../com.juanelojga.design-showcase/) for a working GUI-only example.

## 2. Bring in the design system

Official tricks use the private `studio` CLI (`studio design <id> --add list,toast`), which writes a bundled `gui/design/pana.css` and `pana.js` with only the components the trick uses. Without it, copy the files yourself:

1. Copy `design/css/`, `design/fonts/` and `design/js/` from the [pinned release](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0/design) into `gui/design/`.
2. For each component you use, copy `design/components/<name>/` too, plus the components it **requires** (listed on every [component page](README.md)).
3. Link them in this order: component CSS, then your `app.css`, then `js/pana-base.js` and the component JS. Each component CSS file `@import`s tokens, fonts, reset and base, so you need nothing else.

```html
<link rel="stylesheet" href="design/components/button/button.css">
<link rel="stylesheet" href="design/components/list/list.css">
<link rel="stylesheet" href="app.css">
<script src="design/js/pana-base.js"></script>
<script src="design/components/list/list.js"></script>
```

Never edit files in `gui/design/`. A change goes into the design system and reaches the trick in a new version.

## 3. Page setup and theme

The trick's iframe does not inherit Pana's theme. Boot it from `?theme=`, fall back to the system, and follow `pana:theme` messages from the app (from the starter):

```html
<script>
  function applyTheme(theme) {
    document.documentElement.dataset.theme = theme === 'dark' ? 'dark' : 'light';
  }
  (function bootTheme() {
    let theme = new URLSearchParams(location.search).get('theme');
    if (theme !== 'light' && theme !== 'dark') {
      theme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
    }
    applyTheme(theme);
    window.addEventListener('message', event => {
      if (event.source === parent && event.data && event.data.type === 'pana:theme') applyTheme(event.data.theme);
    });
    parent.postMessage({ type: 'pana:theme-request' }, '*');
  })();
</script>
```

Tricks with a backend talk to it through the SDK (`import { Trick } from '{{CP_BASE_URL}}/sdk/trick.v3.js'`, then `trick.query('items')` and events). The control-plane placeholder is only replaced in `.html` files. [Building a trick GUI](frontend.md) covers the SDK, refreshing, navigation and the iframe in depth; the handlers behind those calls are in [backend.md](backend.md).

## 4. Build screens from components

Five rules from `DESIGN.md`:

1. **Prefer native HTML** (`<button>`, `<dialog>`, `<input>`, `<table>`, headings). There is no Heading or Text component.
2. **Reuse components** with their documented markup: copy the Example from the component page and change only content, ids and documented modifiers. Keep `role`, `aria-*` and `data-*` attributes.
3. **Use tokens** for every color, space, radius, font size, shadow and motion: see [Tokens](tokens.md).
4. **Keep components intact.** Your CSS lays things out (grid, flex, gaps, widths) and may set documented custom properties such as `--pana-dialog-width`. It never restyles a component.
5. **Icons are Huge Icons only.** Use `PanaIcons.svg('name', 'pana-icon pana-icon--sm')` from `js/pana-icons.js`, or the inline SVGs in the examples.

Picking between look-alikes: Selector picks one value from a short list, Typeahead searches a long list, MultiSelector picks many. Toast reacts to what the person just did and goes away; Banner describes the page and stays. Dialog on wide screens, BottomSheet on narrow ones. The full guide is in [`DESIGN.md`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/DESIGN.md#component-selection-guide).

## 5. Trick GUI rules (`docs/design.md`)

**Rules** (blockers in review):
- Outward actions (send, post, pay, delete, anything automated) need the user's OK for that exact action.
- Secrets go in a password field, are verified on save, stored with mode 600 and never shown again.

**Defaults:**
- **Pana owns the chrome.** No trick-name heading, back, close, share or refresh button, and no chat box. Detail views push history so Pana shows Back.
- **Both themes, phone and desktop.** On desktop the trick starts at half the space beside Pana's rail and can be dragged wider or expanded.
- **Every state is designed:** a skeleton while loading, an empty state with a next step, an error with a retry.
- **Anything the trick does can be done from chat.** Input comes from the chat composer, not from Add forms.
- **Layout:** lists, settings and detail pages use one centered column, `max-width: 624px`, 16px sides on phones and 32px from 600px up, 24px top, **112px bottom** (the composer fade). Sections are 24px apart. Boards, canvases and games may use the full width.
- English on screen by default, with optional `gui/i18n/` tables picked from the browser language.

## 6. Install it on your Pana

Pana installs tricks from GitHub through the **Backstage** trick:

- The trick folder sits at the **root** of the repo Backstage watches, named exactly like the manifest `id`.
- Branch `main` installs on the Production channel, `release/next` on Development, any other branch on Preview.
- Update by pushing; with autoupdate on, merges reach your Pana within about 30 minutes.
- Backstage does not follow git submodules, so `gui/design/` must hold real files.
- Backstage watches **one repo**, set globally. If it points at another repo, either switch it (which affects every trick installed from that repo) or copy the trick folder into the watched repo.

Zip files you make by hand are refused, and installing from a raw git URL is not supported.

## 7. Test locally

Serve `gui/` with any static server and open it with `?theme=light` or `?theme=dark`, at phone (375px) and desktop widths. This repo has a launch config for it:

```bash
python3 -m http.server 8765 --directory com.juanelojga.design-showcase/gui
```

A trick made with `npm run new-trick` has two better loops: `npm run trick:dev -- <folder>` (the GUI on a mock SDK, with hot reload) and `npm run trick:preview -- <folder>` (the built `gui/` with the real handlers, served under `/tricks/<id>/` like Pana). See [Build a trick §9](build-a-trick.md#9-test-preview-and-check).

For handlers, validation, logs, the install loop and Backstage test builds, see [Testing a trick](testing.md).
