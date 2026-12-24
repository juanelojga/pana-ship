# Building a trick GUI

The [getting-started guide](getting-started.md) is the short path to a trick screen. [Building a trick backend](backend.md) covers the handlers behind it. This page goes deeper on the **frontend**: the page Pana shows in an iframe next to the chat. It covers how that page talks to Pana and to its backend, what the iframe can and cannot do, and the practices that make a GUI feel like part of Pana.

Use the [UI and UX standards](ui-ux-standards.md) for every new or changed trick screen. Start with [choosing a surface](ui-ux-standards.md#overlays) when a task might need a dialog, sheet or new view. A trick can have only one active modal.

**Sources.** The SDK source was read directly (`/sdk/trick.v3.js` on the staging control plane, Dec 5 2026). The rest comes from Pana's reading of the trick server, the validator and the built-in tricks (asked on staging the same day), from the app's DOM, and from the [pinned design system](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0). Each claim carries a tag:

| Tag | Meaning |
| --- | --- |
| **SDK** | Read in `trick.v3.js` itself |
| **SRV** | Read by Pana in the trick server code |
| **VAL** | Read by Pana in the trick validator (`validate_trick`, `check_links.py`) |
| **APP** | Seen in the Pana app's DOM on staging (Dec 5 2026). The app deploys on its own, so this can change. |
| **TRICKS** | Seen in built-in trick GUIs (Invites, Notepad, Settings, Routines…) |
| **DOC** | Written in the design system ([`docs/design.md`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/docs/design.md), [`DESIGN.md`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/DESIGN.md), the [starter](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0/studio/template/gui)) or the Trick Builder guide |
| **INF** | Inferred; not confirmed |

## Contents

1. [How a GUI fits](#1-how-a-gui-fits)
2. [The page skeleton](#2-the-page-skeleton)
3. [The SDK](#3-the-sdk)
4. [Data flow and freshness](#4-data-flow-and-freshness)
5. [Every state is designed](#5-every-state-is-designed)
6. [Navigation and Back](#6-navigation-and-back)
7. [Deep links](#7-deep-links)
8. [The postMessage contract](#8-the-postmessage-contract)
9. [Theme, layout and screen sizes](#9-theme-layout-and-screen-sizes)
10. [Using the design system](#10-using-the-design-system)
11. [Media](#11-media)
12. [What the iframe can do](#12-what-the-iframe-can-do)
13. [Security and privacy](#13-security-and-privacy)
14. [Accessibility, copy and languages](#14-accessibility-copy-and-languages)
15. [Performance](#15-performance)
16. [Local development with a mock SDK](#16-local-development-with-a-mock-sdk) (unit and end-to-end tests: [Testing a trick](testing.md#9-automated-tests-what-goes-where))
17. [Review checklist](#17-review-checklist)
18. [Open questions](#open-questions)

## 1. How a GUI fits

```
 Pana app (PWA)                                    trick iframe
 https://<instance>/index.html                     https://<instance-uuid>.<host>/tricks/<id>/
 ┌──────────────────────────────┐                  ┌────────────────────────────────────┐
 │ header: name, refresh,       │  postMessage     │ gui/index.html  (your page)        │
 │ expand, close, Back          │ ◄──────────────► │   design/ (CSS, JS, fonts)         │
 │ chat composer                │  token, theme,   │   app.js  ── Trick SDK ──┐         │
 └──────────────────────────────┘  history, ...    └──────────────────────────┼─────────┘
                                                                              │ fetch, Bearer token
                                                                              ▼
                                      /tricks/<id>/_api/queries/<name>   /_api/events/<name>
                                      (same handlers the agent calls from chat: see backend.md)
```

- The GUI is served from `/tricks/<id>/` on the instance's own origin, a subdomain separate from the app. [APP + SRV]
- The app hands the GUI a session token **by postMessage, never in the URL**. The SDK asks for it on load and again after a 401. [SDK]
- The GUI and the agent call the same queries and events, so the screen and chat never disagree. Make every change through an event. [DOC]
- Pana owns the window: its header shows the trick name, refresh, share, expand, close and Back; on phones the chat composer sits under the trick. [DOC]

## 2. The page skeleton

From the [starter](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/studio/template/gui/index.html), in this order:

```html
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>My trick</title>
  <script>/* 1. theme boot, before any CSS: see section 9 */</script>
  <link rel="stylesheet" href="design/components/list/list.css">  <!-- 2. components -->
  <link rel="stylesheet" href="app.css">                          <!-- 3. your layout -->
  <script src="design/js/pana-base.js"></script>                  <!-- 4. design JS -->
  <script src="design/components/list/list.js"></script>
</head>
<body>
  <main id="view" tabindex="-1"></main>
  <script type="module">
    // 5. The SDK import stays inline in the HTML.
    import { Trick } from '{{CP_BASE_URL}}/sdk/trick.v3.js';
    import { start } from './app.js';
    start(Trick({ id: location.pathname.split('/')[2] }));
  </script>
</body>
</html>
```

Why it is shaped like this:

- **`{{CP_BASE_URL}}` is only replaced in `.html` files.** That is why the import lives in `index.html` and `app.js` exports `start(trick)`. [DOC + SRV]
- **The server templates every HTML page:** it substitutes the placeholder, rewrites the SDK URL to a content-fingerprinted one with a `modulepreload`, and injects a small context responder (section 8). [SRV]
- **Never copy `trick.v3.js` into the trick.** One file is served to every trick and fixed in place; a copy misses token, history and media fixes. [SDK + DOC]
- **Keep the SDK import even if you call no handler.** Back, the toolbar and media tickets are side effects of importing it (sections 6, 8, 11). [SDK]
- `location.pathname.split('/')[2]` is the trick id (`/tricks/<id>/…`). `Trick()` throws without an id; it also accepts `data-trick-id` on the script tag. [SDK]

## 3. The SDK

`Trick({ id })` returns exactly four things. There is no subscribe, history, media or deep-link API. [SDK]

| Member | Call | Returns |
| --- | --- | --- |
| `id` | | The trick id |
| `query(name, params = {})` | `GET /tricks/<id>/_api/queries/<name>?<params>` | The handler's JSON, parsed |
| `sendEvent(name, payload = {})` | `POST /tricks/<id>/_api/events/<name>`, JSON body | The handler's JSON, parsed |
| `notify(msg, { spawnSession = true, showChat = false })` | `POST /tricks/<id>/_api/notify` | Nothing. Wakes the agent with `msg` (max 500 characters). A repeat within 1 s gets 429, which the SDK swallows. `showChat: true` asks the app to show the chat, which covers the trick on a phone. |

**Query params become strings** (`URLSearchParams`), so `{ id: 3 }` arrives as `"3"`. Declare query params as `string` in the manifest. [SDK + SRV]

### Two kinds of failure

| What happened | What your code sees |
| --- | --- |
| Non-2xx response | **Throws** `Error(body.error \|\| "Request failed: <status>")` [SDK] |
| 401 | The SDK asks the app for a fresh token and retries once before throwing. [SDK] |
| 410 (a shared trick whose share ended) | The SDK posts `mano-access-ended`; the app closes the trick with a notice. It still throws. [SDK] |
| Handler printed `{"ok": false, "error": "..."}` and exited 0 | **A normal 200 result.** Nothing throws. [SDK + SRV] |

Status codes from the server: 400 bad JSON or schema mismatch, 404 unknown trick, event or query, 413 body too large (the real limit is about 2 MB, because payloads travel in environment variables), 500 handler missing, non-zero exit or invalid JSON, 504 after 30 s. [SRV]

So check both. One small wrapper keeps every call site honest:

```js
// app.js
export async function call(request) {
  const r = await request;                       // throws on network errors and non-2xx
  if (r && r.ok === false) throw new Error(r.error || 'Something went wrong');
  return r;
}

// const { items } = await call(trick.query('items'));
// await call(trick.sendEvent('item_removed', { id }));
```

The thrown message is for the log. What the person reads is your own copy ("Couldn't load your notes. Try again"), not "Request failed: 504". See [Copy](#14-accessibility-copy-and-languages).

## 4. Data flow and freshness

The agent can change data from chat at any moment, and a routine can change it with the person offline. A GUI must assume its copy is stale.

**How a GUI learns data changed:**

1. **`mano-trick-data-changed`.** After a successful event the server broadcasts it to the app over server-sent events [SRV]; the app posts `{ type: 'mano-trick-data-changed', trick_id }` into the iframe [TRICKS: Invites listens for it; the relay itself is INF]. Not buffered: a missed one is not repeated. [SRV]
2. **Becoming visible.** Refetch on `visibilitychange` when the page shows again. Closing a trick hides its iframe without unmounting it, so the page keeps running in the background. [TRICKS: Invites' code comment]
3. **Light polling while visible**, as a safety net. Built-ins poll every 3 to 10 s and stop while `document.hidden`. [TRICKS]

```js
let trick, inflight = null, again = false;

export function start(sdk) {
  trick = sdk;
  window.addEventListener('message', (event) => {
    if (event.source !== window.parent) return;               // only the app
    const d = event.data;
    if (d?.type === 'mano-trick-data-changed' && d.trick_id === trick.id) refresh();
  });
  document.addEventListener('visibilitychange', () => { if (!document.hidden) refresh(); });
  setInterval(() => { if (!document.hidden) refresh(); }, 10_000);
  refresh();
}

// One load at a time; a request during a load runs once more after it.
function refresh() {
  if (inflight) { again = true; return inflight; }
  inflight = load().finally(() => {
    inflight = null;
    if (again) { again = false; refresh(); }
  });
  return inflight;
}
```

**Rendering new data without breaking the page:**

- **Skip unchanged data.** Compare the new payload with the last one (the starter compares `JSON.stringify` output) and do nothing when equal, so focus, scroll and open menus survive a poll. [DOC]
- **Keep showing the old data while refreshing.** Only the first load shows a skeleton; a failed refresh keeps the list and shows a quiet error, never an empty screen.
- **An item deleted elsewhere** while its detail is open: replace the route with the list (`replaceState`, not a new history entry). The starter does this. [DOC]

**Writing:**

- Every change goes through `sendEvent`, the same path Pana uses. No GUI-only state that chat cannot see. [DOC]
- Disable the control while the event is in flight, so a double tap does not send twice.
- Update the screen from the event's result or a refetch. Optimistic updates are fine for quick toggles, but roll back and say so if the event fails.
- Outward actions (send, post, pay, delete) need the person's OK for that exact action first. Use an [AlertDialog](components/alertdialog.md) that names what will go out. [DOC: a review blocker]

## 5. Every state is designed

Never a blank screen, an endless spinner, or a failure shown as empty. [DOC]

| State | Show | Component |
| --- | --- | --- |
| First load | Skeleton rows shaped like the content | [Skeleton](components/skeleton.md) |
| Empty | Icon, a title, and the exact thing to send Pana ("Ask Pana: *Save this link*") | [EmptyState](components/emptystate.md) |
| Error, nothing loaded | What failed in plain words, and **Try again** | [EmptyState](components/emptystate.md) with an action |
| Error, data already shown | Keep the data; a quiet notice with a retry | [Banner](components/banner.md) |
| Action succeeded | Show the changed result or a short message if it is offscreen | [Toast](components/toast.md) |
| Action failed | Keep the draft and show a persistent explanation with a safe next step | Field error or [Banner](components/banner.md) |
| Long work (up to the 30 s limit) | Progress in the control that started it | [Spinner](components/spinner.md), [ProgressBar](components/progressbar.md) |

Because a handler can take up to 30 s before a 504 [SRV], put a long job behind an event that returns at once and have the GUI poll a status query, rather than holding a spinner open.

## 6. Navigation and Back

Opening a distinct view (an item, a person, a settings page) is navigation; Pana shows Back in its header. [DOC]

1. `history.replaceState` to save the current view: filters, scroll position, focused element.
2. `history.pushState` with the new view's state, then render it.
3. On `popstate`, render from `history.state` only. Never push or go back from there.

How Back works underneath [SDK]:

- The SDK reports `mano-trick-history { canGoBack, url }` to the app whenever the current entry changes. `canGoBack` is true only when the previous entry is inside `/tricks/<id>/`.
- When the person taps Back, the app posts `mano-trick-back` and the SDK calls `navigation.back()`. **Don't handle `mano-trick-back` yourself.**
- It needs the browser's Navigation API. Where that is missing, Back stays disabled rather than guessing.
- **Never call `history.back()`.** It walks the whole tab's history and can leave the Pana app. When your own code needs to go back (after deleting the item on a detail page), use `navigation.back()` if `navigation.canGoBack`, else `replaceState` to the list. The starter does exactly this.

Pitfalls:

- Replacing `innerHTML` is not navigation: Pana will not show Back. [DOC]
- A dialog, sheet or menu is not a page. Don't push history for it.
- Back must restore the list exactly: filters, scroll and focus. Set `history.scrollRestoration = 'manual'` and restore them yourself after rendering, as the starter does.

## 7. Deep links

A deep link opens the trick at a specific view (`/tricks/<id>/?note=42`), for example from a message Pana sends.

- Every URL param the GUI reads **must be declared** in the manifest's `links`, as `{ "<param>": "what it is, from <query>" }`. [DOC + VAL]
- The validator scans `gui/**/*.html` and `gui/**/*.js` (skipping any `design/` folder) for `trickParams.x`, `trickParams['x']` and `URLSearchParams(location.search).get('x')`, and fails on any undeclared name. `theme` and `token` are exempt. [VAL]
- The Trick Builder scaffold's `readParams()` puts the query string on `window.trickParams`. Without the scaffold, read `new URLSearchParams(location.search)` yourself. [VAL]
- Treat params as untrusted input: look the id up with a query, and fall back to the default view with a short notice when it is not found.
- Open a deep link as a pushed view on top of the list (`replaceState` the list, then `pushState` the item), so Back lands somewhere sensible.

```json
"links": { "note": "a note id, from list_notes" }
```

The agent sends the link as a card that the person taps. It cannot force the screen open. [CODE, confirmed by Pana Dec 23 2026; tapping such a card is not checked yet]

```bash
send_trick.sh <id> --title "Groceries" --params '{"note":"42"}'
```

Outside Pana the same link is `https://app.heypana.ai/open/<id>?note=42`. A link should only open or select something, never change data.

## 8. The postMessage contract

Everything the app and the iframe say to each other. **Always check `event.source === window.parent`** before acting on a message: a trick may embed other frames, and any of them can post to you. The SDK does this for its own messages. [SDK]

| Message | Direction | Who handles it | What it does |
| --- | --- | --- | --- |
| `pana:theme-request` | trick → app | your theme boot | Ask for the current theme |
| `pana:theme { theme }` | app → trick | your theme boot | `'light'` or `'dark'`; also sent on every switch [DOC] |
| `mano-token-request` | trick → app | SDK | Ask for a session token |
| `mano-token { access }` | app → trick | SDK | A token, on request and after every refresh |
| `mano-logout` | app → trick | SDK | Drop the token |
| `mano-auth-changed` | app → trick | | Auth changed [TRICKS] |
| `mano-trick-data-changed { trick_id }` | app → trick | **you** | Data changed: refetch (section 4) |
| `mano-trick-history { canGoBack, url }` | trick → app | SDK | Drives the app's Back button |
| `mano-trick-history-request` | app → trick | SDK | Ask for a history report |
| `mano-trick-back` | app → trick | SDK | Go back one entry in the trick |
| `mano-trick-chrome { hidden }` | trick → app | SDK | Scroll intent: hide or show the app's toolbar |
| `mano-trick-open-palette` | trick → app | SDK | The SDK captures Cmd/Ctrl+K and opens the app's command palette |
| `mano-trick-show-chat` | trick → app | SDK (`notify` with `showChat`) | Show the chat |
| `mano-access-ended` | trick → app | SDK | A shared trick's share ended (410) |
| `mano-reconnect` | trick → app | **you**, by hand | Open the Claude reconnect screen |
| `paco:haptic { feedback: 'press' }` | trick → app | `pana-base.js` | Ask the app for haptic feedback (section 10) |
| `mano-trick-context-request { id }` | app → trick | injected responder | Ask what is on screen |
| `mano-trick-context { id, text, canvas }` | trick → app | injected responder | A text snapshot of what is visible; injected into every HTML page, no opt-in [SRV] |

Consequences:

- **Don't bind Cmd/Ctrl+K** in a trick: the SDK takes it for Pana's palette. [SDK]
- **Pana can read your screen** through the context responder. Label things the way a person would say them, so the agent understands what the person is looking at, and never show what the agent must not see (section 13). [SRV + INF]

## 9. Theme, layout and screen sizes

**Theme.** The iframe does not inherit the app's theme. Boot it before the stylesheets so the first paint is right [DOC]:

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

Anything drawn outside CSS (a canvas, a chart, an SVG with fixed colors) must redraw when `data-theme` changes. Read token values with `getComputedStyle(document.documentElement).getPropertyValue('--pana-…')` and watch the attribute with a `MutationObserver`.

**Layout** [DOC]:

- Lists, settings and detail pages: one centered column, `max-width: 624px`; 16px sides on phones, 32px from 600px up; 24px on top; **112px at the bottom**, so the composer's fade on phones hides nothing. Sections 24px apart.
- Boards, canvases, editors and games may use the full width.
- No trick-name heading, back, close, share or refresh button, and no chat box: Pana's header and composer already have them.
- Pana's toolbar hides as the person scrolls down and returns on scroll up (the SDK reports scroll intent, including in nested scrollers). Don't add a sticky header of your own that fights it. [SDK]

**Sizes.** On a phone the trick is full width. On desktop it starts at half the space beside Pana's rail, can be dragged to about three quarters, or expanded over everything with the chat hidden. Test 375px, and narrow, medium and wide desktop. [DOC]

## 10. Using the design system

The short version of [`DESIGN.md`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/DESIGN.md); the [component pages](README.md) have the markup.

- **Native HTML first**: `<button>`, `<dialog>`, `<input>`, `<table>`, headings.
- **Copy the documented markup** and change only content, ids and documented modifiers. Keep every `role`, `aria-*` and `data-*` attribute.
- When integrating [CheckboxList](components/checkboxlist.md), put its `role="group"` and `aria-labelledby` on the wrapper around the `ul`. This preserves the group name and gives each `li` a native list parent. See [Ship's model picker](../com.juanelojga.ship/ui/src/lib/Connections.svelte).
- **Tokens for everything**: color, space, radius, type, shadow, motion. No hex values. See [Tokens](tokens.md).
- **Your CSS lays out; it never restyles a component.** Set only documented custom properties such as `--pana-dialog-width`.
- **Never edit `gui/design/`.** Changes go into the design system and arrive with a new version.
- **Icons are Huge Icons**: `PanaIcons.svg('name', 'pana-icon pana-icon--sm')`, or the inline SVGs in the examples.
- **Haptics**: put `data-pana-haptic="press"` on a button. `pana-base.js` turns the tap into a `paco:haptic` message and the app vibrates; a trick never vibrates itself. Pana's own docs call the attribute `data-paco-haptic`; with this design system, use `data-pana-haptic`. [DOC + SDK]
- Don't nest buttons inside a clickable card; use the Card's `--clickable` variant or put actions outside it. [DOC]

## 11. Media

Images and files the person sent in chat live under `/api/media/`.

- Use the **absolute** path: `<img src="/api/media/photo.jpg">` or `<a href="/api/media/report.pdf">`. The SDK appends a short-lived, read-only `?ticket=` to same-origin `/api/media/` links, including elements added later (it watches the DOM), and renews the ticket when a load fails. [SDK]
- A **relative** `api/media/...` resolves to `/tricks/<id>/api/media/...` and is not stamped. [SDK]
- **Never add a token to a URL yourself.** The SDK ignores `?token=`, and credentials never go in URLs. [SDK]
- Files other than images, audio and video are served as attachments with `nosniff`. [SRV]
- Guests of a shared trick cannot reach the host's media. Ship shared images inside `gui/` with relative paths. [SRV]
- Size images for how they are shown (`width`, `height`, `loading="lazy"`), so a gallery does not shift as it loads.

## 12. What the iframe can do

| | Status |
| --- | --- |
| `sandbox` attribute | **None** on the trick iframe [APP] |
| `allow` | `microphone; camera; geolocation; autoplay; clipboard-write; web-share; display-capture` [APP]. Clipboard **read** is not in the list. |
| CSP | None; GUI files get only `Cache-Control: no-cache` [SRV] |
| External `fetch` and CDN scripts | Not blocked by Pana; normal CORS applies [SRV + INF]. See section 13 before using them. |
| `sessionStorage` / `localStorage` | Work. The SDK keeps its token in `sessionStorage` (`mano-trick-token`); Settings uses `localStorage` [SDK + TRICKS] |
| IndexedDB, cookies, downloads | Not verified |
| `window.open`, `target="_blank"` | Used by built-ins [INF: allowed] |
| ES modules, subfolders | Work; path traversal is rejected [SRV] |
| Entrypoint | Must resolve inside `gui/`, else 400 [SRV] |
| Caching | Every GUI file is `no-cache` with ETag revalidation: an update shows on the next load, no cache-busting file names needed [SRV] |
| GUI file size limit | Not found |

Keep durable data in the backend, not in browser storage. Browser storage is per device: what the person sees on the phone would differ from the desktop, and the agent cannot see it at all. Use it only for view state such as a collapsed section.

## 13. Security and privacy

With no sandbox and no CSP, the GUI runs with the person's session token in reach. Treat your GUI code as trusted and everything it displays as untrusted.

- **Don't load third-party scripts.** Any script in the frame can read the token in `sessionStorage` and call the trick's API, and Pana's media, as the person. Vendor what you need into `gui/` and review it.
- **Render data with `textContent`**, or a helper like the starter's `h()`, never by concatenating into `innerHTML`. Notes, names and titles can come from anyone the agent talked to. If you render Markdown, sanitize it.
- **Check `event.source === window.parent`** on every message you handle (section 8).
- **Secrets** go in a password field; the backend verifies them on save, stores them at mode 600 and never sends them back. The screen never shows a secret again, not even partly. [DOC: a review blocker]
- **The screen is visible to the agent** through the context responder, and chat is logged. Don't render anything you would not paste into chat. [SRV + DOC]
- **No credentials or personal data in URLs**, deep links included.
- **Outward actions need an explicit OK** for that exact action, with a confirm that says what goes out. [DOC: a review blocker]
- **Shared tricks**: a guest's GUI calls run against the host's data. Never trust a role or user id the GUI sends; the backend gets the real caller from `TRICK_CALLER_*` ([backend guide](backend.md#2-handlers-the-contract)).

## 14. Accessibility, copy and languages

**Accessibility:**

- Native elements first; when you make a row clickable, give it `role="button"`, `tabindex="0"` and handle Enter and Space (the starter's list does).
- Move focus on every view change: to the new view's heading on push, back to the opening row on Back.
- Errors use `role="alert"`; loading regions use `aria-busy="true"` and a label.
- Every icon-only button has an `aria-label`. Decorative icons are `aria-hidden="true"`.
- Motion comes from tokens, which respect reduced motion.

**Copy** [DOC]: say what the person gets, not how it is built.

| Moment | Avoid | Write |
| --- | --- | --- |
| Button | OK · Submit | Delete routine · Connect Gmail |
| Empty | No data found. | No routines yet. Ask Pana: "Every morning, summarize my inbox." |
| Error | Error 500: handler failed | Couldn't load your routines. Try again |
| Confirm | Are you sure? | Delete "Weekly review"? Pana will stop running it. |

Short, specific, calm: a title and one sentence, names and numbers, no exclamation marks, no internals (GUI, handler, API).

**Languages** [DOC]: English by default. A trick may ship tables in `gui/i18n/` and pick one from `navigator.languages`, with English as the fallback for any other language and any missing key. No language picker and no stored language. Format dates and numbers with `Intl` and `toLocaleString`.

## 15. Performance

- No build step and no framework are needed. Link only the components you use. If you want one, [Svelte, Vite and TypeScript tricks](svelte.md) compiles to plain files in `gui/` and keeps every rule on this page.
- Pause polling, animations and timers while `document.hidden`: the frame stays alive when closed (section 4).
- Update only what changed; skip a render when the data did not change.
- Ask the backend for what the screen shows (a page, a summary), not everything. The whole payload must fit in about 2 MB anyway. [SRV]
- Size and lazy-load images; prefer WebP for illustrations.

## 16. Local development with a mock SDK

A GUI served on its own (`python3 -m http.server`) has no Pana around it: the `{{CP_BASE_URL}}` import does not resolve and there is no token. A small mock with the same shape as the SDK lets the screen run locally, in every state.

Load the real SDK when Pana served the page, and the mock otherwise:

```html
<script type="module">
  import { start } from './app.js';
  // Pana rewrites this URL when it serves the page. Served any other way, it is left as is.
  const SDK_URL = '{{CP_BASE_URL}}/sdk/trick.v3.js';
  const { Trick } = await import(SDK_URL.includes('{{') ? './dev/mock-sdk.js' : SDK_URL);
  start(Trick({ id: location.pathname.split('/')[2] || 'com.you.mytrick' }));
</script>
```

Checking for the placeholder, rather than for a parent window, keeps the real SDK when an end-to-end test opens `localhost:8443/tricks/<id>/` directly on the host ([Testing a trick §13](testing.md#13-end-to-end-tests)). [INF]

```js
// gui/dev/mock-sdk.js: local development only, never loaded inside Pana.
// Same shape and failure modes as trick.v3.js. Pick a state in the console:
//   localStorage.mockMode = 'empty' | 'error' | 'slow' | ''   then reload.
const KEY = 'mock-trick-data';
const seed = () => ({
  items: [
    { id: 1, title: 'Call the plumber', note: 'Before Friday', created_at: Date.now() - 86_400_000 },
    { id: 2, title: 'Renew passport', note: '', created_at: Date.now() },
  ],
});

// Mirror your manifest: one function per query and event.
const handlers = {
  query: {
    items: (db) => ({ ok: true, items: db.items }),
  },
  event: {
    item_removed: (db, { id }) => {
      db.items = db.items.filter((i) => i.id !== id);
      return { ok: true };
    },
  },
};

const read = () => JSON.parse(localStorage.getItem(KEY) || 'null') || seed();
const write = (db) => localStorage.setItem(KEY, JSON.stringify(db));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export function Trick({ id } = {}) {
  async function run(kind, name, input) {
    const mode = localStorage.getItem('mockMode') || '';
    await wait(mode === 'slow' ? 3000 : 150);
    if (mode === 'error') throw new Error('Request failed: 500');  // what the SDK throws
    const fn = handlers[kind][name];
    if (!fn) throw new Error(`Request failed: 404`);              // unknown query or event
    const db = mode === 'empty' ? { items: [] } : read();
    const out = fn(db, input);
    if (kind === 'event' && mode !== 'empty') write(db);
    return structuredClone(out);
  }
  return {
    id,
    // Real query params arrive as strings; so do these.
    query: (name, params = {}) =>
      run('query', name, Object.fromEntries(Object.entries(params).map(([k, v]) => [k, String(v)]))),
    sendEvent: (name, payload = {}) => run('event', name, payload),
    notify: async (msg) => console.info('[mock notify]', msg),
  };
}
```

Notes:

- The mode switch lives in `localStorage`, not a URL param: the validator would require any param the GUI reads to be declared in `links` (section 7).
- The mock has no history bridge, toolbar or media tickets; check those on a real Pana.
- Install a Preview branch through Backstage to try the real thing without merging ([getting-started](getting-started.md#6-install-it-on-your-pana)).

Then open `http://localhost:8765/?theme=light` and `?theme=dark` at 375px and at desktop widths, and walk every state: loading (`slow`), empty, error, list, detail, Back.

## 17. Review checklist

For a UI change, run the [UI and UX review checklist](ui-ux-standards.md#review-checklist) alongside these platform checks. Resolve MUST violations and document any SHOULD exceptions before approval.

**Blockers** [DOC]

- [ ] Outward actions (send, post, pay, delete, anything automated) wait for an OK on that exact action, and the confirm says what goes out.
- [ ] Secrets are entered in a password field and never shown again.

**Platform**

- [ ] The SDK import is inline in `index.html`; `trick.v3.js` is not copied into the trick.
- [ ] Every call checks both a thrown error and `{ ok: false }`.
- [ ] The GUI refreshes on `mano-trick-data-changed` and on becoming visible, and stops polling while hidden.
- [ ] Detail views use `pushState`; Back restores filters, scroll and focus; no `history.back()`.
- [ ] Every URL param read is declared in `links`; unknown ids fall back to the default view.
- [ ] Every `message` handler checks `event.source === window.parent`.
- [ ] Media uses absolute `/api/media/` paths with no hand-added tokens.
- [ ] No third-party scripts; data is rendered as text.

**Defaults** [DOC]

- [ ] No duplicated chrome: no title heading, back, close, share or refresh button, no chat box.
- [ ] Light and dark, live switch included, at 375px and narrow, medium and wide desktop.
- [ ] Loading, empty (with what to send Pana) and error (with retry) states.
- [ ] Anything the screen does can be done from chat; new things come from the composer.
- [ ] 624px column with 112px bottom padding for list, settings and detail pages.
- [ ] `gui/design/` is untouched; only tokens and documented custom properties are used.

## Open questions

Confirm these on a real Pana before relying on them:

1. The iframe's missing `sandbox` and its `allow` list were read from the app's DOM on staging. They live in the app's code, which deploys separately and could change.
2. The code that turns the server's `trick_event` into `mano-trick-data-changed` was not read; only the receiving side was. Whether `trick_id` is the trick id or a share id for a shared trick is not confirmed.
3. IndexedDB, cookies, file downloads and `window.open` were not tested.
4. No size limit was found for GUI files.
5. The local mock pattern (dynamic import of the SDK) has been tested locally only; confirm on Pana that the server rewrites the SDK URL inside a string and that a dynamic import of it works (the stable URL redirects to the fingerprinted one, so it should).
