# Tabs

A row of tabs for navigation or panels, with an overflow TabMenu.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![tabs light](../screenshots/tabs-light.png) | ![tabs dark](../screenshots/tabs-dark.png) |

| | |
| --- | --- |
| Category | Controls |
| Files | [`components/tabs/tabs.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/tabs/tabs.css), [`components/tabs/tabs.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/tabs/tabs.js) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/tabs.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/tabs.html) |

## Spec

### Description

A row of labelled destinations for switching between related sections or content panels. It supports page navigation or panels within the page, with an overflow menu when needed.

### When to use and when not

#### Use when

Use it for related sections such as Overview / Activity / Settings on a project, or Details / History on a record.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Switching the view mode of the same content (Board / List), compact and inside a toolbar. | [SegmentedControl](segmentedcontrol.md) |
| App-level navigation with many destinations. | [SideNav](sidenav.md) |
| Optional sections stacked vertically. | [Collapsible](collapsible.md) |

### Dependencies

- CSS: `components/tabs/tabs.css`; `components/icon/icon.css` for icons; `components/dropdown/dropdown.css` for a TabMenu.
- JS: `components/tabs/tabs.js`; `components/dropdown/dropdown.js` for a TabMenu.

### Example

```html
<nav class="pana-tabs pana-tabs--divider" aria-label="Sections">
  <div class="pana-tabs__strip">
    <button type="button" class="pana-tab" aria-current="true" data-value="home"><span class="pana-tab__label" data-label="Home">Home</span></button>
    <button type="button" class="pana-tab" data-value="activity"><span class="pana-tab__label" data-label="Activity">Activity</span></button>
  </div>
</nav>

<div class="pana-tabs">
  <div class="pana-tabs__strip" role="tablist" aria-label="Project">
    <button id="tb-overview" type="button" role="tab" class="pana-tab" data-value="overview" aria-selected="true" aria-controls="pn-overview"><span class="pana-tab__label" data-label="Overview">Overview</span></button>
    <button id="tb-settings" type="button" role="tab" class="pana-tab" data-value="settings" aria-controls="pn-settings"><span class="pana-tab__label" data-label="Settings">Settings</span></button>
  </div>
</div>
<div id="pn-overview" role="tabpanel" aria-labelledby="tb-overview">Overview panel</div>
<div id="pn-settings" role="tabpanel" aria-labelledby="tb-settings" hidden>Settings panel</div>
```

### Variants and states

- Sizes: `pana-tabs--sm` (28px), md (32px), `--lg` (36px). Layout: hug (default), `--fill` (tabs stretch).
- `pana-tabs--divider`: bottom border with the indicator sitting on it.
- Selected: `aria-current="true"` (navigation) or `aria-selected="true"` (tablist): primary semibold label with an accent indicator. The `data-label` on `pana-tab__label` reserves the semibold width so the row never shifts.
- Extras: leading `svg.pana-tab__icon`, `pana-tab__end` for a Badge or StatusDot, `pana-tabs__end` for actions.
- TabMenu: a `pana-tab` with `aria-haspopup="menu"` and a chevron, wired with `PanaMenu.attach`; skipped for selection.
- Overflowing strips scroll horizontally without a scrollbar.

### Behavior and accessibility

- Navigation: clicking a tab moves `aria-current`. Use links for real page navigation.
- Tablist: roving `tabindex`, ArrowLeft/Right (mirrored in RTL), Home, End; the `aria-controls` panel shows and the others hide.
- Fires `pana-change` on `.pana-tabs` with `{detail: {value}}` (`data-value` or text).
- Label the `nav` or tablist with `aria-label`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Tabs

#### Showcase

```html

<nav class="pana-tabs" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="home" aria-current="true"><span class="pana-tab__label" data-label="Home">Home</span></button><button type="button" class="pana-tab" data-value="projects"><span class="pana-tab__label" data-label="Projects">Projects</span></button><button type="button" class="pana-tab" data-value="settings"><span class="pana-tab__label" data-label="Settings">Settings</span></button></div></nav>
```

#### Fill layout

```html

<div style="width:500px;max-width:100%"><nav class="pana-tabs pana-tabs--fill pana-tabs--divider" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="home" aria-current="true"><span class="pana-tab__label" data-label="Home">Home</span></button><button type="button" class="pana-tab" data-value="projects"><span class="pana-tab__label" data-label="Projects">Projects</span></button><button type="button" class="pana-tab" data-value="settings"><span class="pana-tab__label" data-label="Settings">Settings</span></button></div></nav></div>
```

#### With actions (lg)

```html

<nav class="pana-tabs pana-tabs--lg pana-tabs--divider" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="all" aria-current="true"><span class="pana-tab__label" data-label="All items">All items</span></button><button type="button" class="pana-tab" data-value="active"><span class="pana-tab__label" data-label="Active">Active</span></button><button type="button" class="pana-tab" data-value="archived"><span class="pana-tab__label" data-label="Archived">Archived</span></button></div><div class="pana-tabs__end"><button type="button" class="pana-button pana-button--ghost pana-button--lg pana-icon-button" aria-label="Filter"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="filter"><path d="M8.85746 12.5061C6.36901 10.6456 4.59564 8.59915 3.62734 7.44867C3.3276 7.09253 3.22938 6.8319 3.17033 6.3728C2.96811 4.8008 2.86701 4.0148 3.32795 3.5074C3.7889 3 4.60404 3 6.23433 3H17.7657C19.396 3 20.2111 3 20.672 3.5074C21.133 4.0148 21.0319 4.8008 20.8297 6.37281C20.7706 6.83191 20.6724 7.09254 20.3726 7.44867C19.403 8.60062 17.6261 10.6507 15.1326 12.5135C14.907 12.6821 14.7583 12.9567 14.7307 13.2614C14.4837 15.992 14.2559 17.4876 14.1141 18.2442C13.8853 19.4657 12.1532 20.2006 11.226 20.8563C10.6741 21.2466 10.0043 20.782 9.93278 20.1778C9.79643 19.0261 9.53961 16.6864 9.25927 13.2614C9.23409 12.9539 9.08486 12.6761 8.85746 12.5061Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button><button type="button" class="pana-button pana-button--primary pana-button--lg"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="add-01"><path d="M12.001 4.00101V20.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M20.001 12.001L4.00098 12.001" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg>New item</button></div></nav>
```

#### With badge

```html

<nav class="pana-tabs" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="inbox" aria-current="true"><span class="pana-tab__label" data-label="Inbox">Inbox</span><span class="pana-tab__end"><span class="pana-badge pana-badge--neutral">5</span></span></button><button type="button" class="pana-tab" data-value="sent"><span class="pana-tab__label" data-label="Sent">Sent</span></button><button type="button" class="pana-tab" data-value="drafts"><span class="pana-tab__label" data-label="Drafts">Drafts</span><span class="pana-tab__end"><span class="pana-badge pana-badge--neutral">2</span></span></button></div></nav>
```

#### With icons

```html

<nav class="pana-tabs" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="home" aria-current="true"><svg class="pana-tab__icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="home-01"><path d="M3 11.9896V14.5C3 17.7998 3 19.4497 4.02513 20.4749C5.05025 21.5 6.70017 21.5 10 21.5H14C17.2998 21.5 18.9497 21.5 19.9749 20.4749C21 19.4497 21 17.7998 21 14.5V11.9896C21 10.3083 21 9.46773 20.6441 8.74005C20.2882 8.01237 19.6247 7.49628 18.2976 6.46411L16.2976 4.90855C14.2331 3.30285 13.2009 2.5 12 2.5C10.7991 2.5 9.76689 3.30285 7.70242 4.90855L5.70241 6.46411C4.37533 7.49628 3.71179 8.01237 3.3559 8.74005C3 9.46773 3 10.3083 3 11.9896Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg><span class="pana-tab__label" data-label="Home">Home</span></button><button type="button" class="pana-tab" data-value="settings"><svg class="pana-tab__icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="settings-01"><path d="M3.95631 10.5829L3.03254 9.07084C2.74505 8.60024 2.7389 8.00978 3.01652 7.5333L3.63533 6.47124C3.90953 6.00064 4.41721 5.71571 4.96162 5.7269L6.69131 5.76245C6.92616 5.76728 7.15379 5.68727 7.34333 5.54846C7.79531 5.21745 8.28334 4.93276 8.80042 4.70139C9.01191 4.60675 9.19222 4.45165 9.30469 4.24903L10.1203 2.77965C10.3847 2.30328 10.8865 2.00781 11.4312 2.00781H12.6937C13.2384 2.00781 13.7403 2.30329 14.0047 2.77966L14.8202 4.24902C14.9327 4.45165 15.113 4.60675 15.3245 4.70139C15.8416 4.93274 16.3296 5.2174 16.7815 5.54838C16.9711 5.68718 17.1987 5.76718 17.4336 5.76235L19.1634 5.72676C19.7078 5.71557 20.2155 6.00049 20.4897 6.47111L21.1085 7.53314C21.3862 8.00963 21.38 8.60009 21.0925 9.07068L20.1687 10.5828C20.0481 10.7803 20.002 11.0134 20.0235 11.2439C20.0707 11.7486 20.0707 12.267 20.0235 12.7717C20.002 13.0022 20.0481 13.2353 20.1687 13.4329L21.0924 14.9448C21.3799 15.4154 21.3861 16.0058 21.1084 16.4823L20.4896 17.5444C20.2154 18.015 19.7077 18.2999 19.1633 18.2887L17.4338 18.2531C17.1989 18.2483 16.9713 18.3283 16.7817 18.4671C16.3297 18.7982 15.8416 19.0829 15.3245 19.3142C15.113 19.4089 14.9327 19.564 14.8202 19.7666L14.0047 21.236C13.7403 21.7123 13.2384 22.0078 12.6937 22.0078H11.4312C10.8866 22.0078 10.3847 21.7123 10.1203 21.236L9.30468 19.7665C9.19222 19.5639 9.01191 19.4088 8.80042 19.3142C8.28329 19.0828 7.79519 18.798 7.34316 18.467C7.15362 18.3282 6.92597 18.2482 6.69111 18.253L4.96175 18.2886C4.41733 18.2998 3.90963 18.0148 3.63543 17.5442L3.01663 16.4822C2.739 16.0057 2.74515 15.4152 3.03264 14.9446L3.95631 13.4327C4.07699 13.2351 4.12309 13.002 4.10154 12.7715C4.05437 12.267 4.05438 11.7486 4.10154 11.244C4.12308 11.0135 4.07699 10.7805 3.95631 10.5829Z" stroke="currentColor" stroke-width="1.5"></path><circle cx="12.0625" cy="12.0078" r="3.5" stroke="currentColor" stroke-width="1.5"></circle></svg><span class="pana-tab__label" data-label="Settings">Settings</span></button></div></nav>
```

#### With menu (TabMenu)

```html

<nav class="pana-tabs" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="home" aria-current="true"><span class="pana-tab__label" data-label="Home">Home</span></button><button type="button" class="pana-tab" data-value="projects"><span class="pana-tab__label" data-label="Projects">Projects</span></button><button type="button" class="pana-tab" id="tabmenu" aria-haspopup="menu"><span class="pana-tab__label" data-label="More">More</span><svg class="pana-icon pana-icon--xsm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></nav>
```

#### With status dot

```html

<nav class="pana-tabs" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="production" aria-current="true"><span class="pana-tab__label" data-label="Production">Production</span><span class="pana-tab__end"><span class="pana-status-dot pana-status-dot--success" role="img" aria-label="Healthy"></span></span></button><button type="button" class="pana-tab" data-value="staging"><span class="pana-tab__label" data-label="Staging">Staging</span><span class="pana-tab__end"><span class="pana-status-dot pana-status-dot--warning" role="img" aria-label="Degraded"></span></span></button><button type="button" class="pana-tab" data-value="development"><span class="pana-tab__label" data-label="Development">Development</span></button></div></nav>
```

#### role="tablist" with panels (arrow keys)

```html

<div><nav class="pana-tabs pana-tabs--divider" aria-label="Tabs"><div class="pana-tabs__strip" role="tablist"><button id="tb-overview" type="button" class="pana-tab" data-value="overview" aria-selected="true" aria-controls="pn-overview"><span class="pana-tab__label" data-label="Overview">Overview</span></button><button id="tb-activity" type="button" class="pana-tab" data-value="activity" aria-controls="pn-activity"><span class="pana-tab__label" data-label="Activity">Activity</span></button><button id="tb-settings" type="button" class="pana-tab" data-value="settings" aria-controls="pn-settings"><span class="pana-tab__label" data-label="Settings">Settings</span></button></div></nav><div id="pn-overview" role="tabpanel" aria-labelledby="tb-overview" style="padding:12px 0" class="gallery-copy">Overview panel</div><div id="pn-activity" role="tabpanel" aria-labelledby="tb-activity" style="padding:12px 0" class="gallery-copy">Activity panel</div><div id="pn-settings" role="tabpanel" aria-labelledby="tb-settings" style="padding:12px 0" class="gallery-copy">Settings panel</div></div>
```

#### Sizes

```html

<nav class="pana-tabs pana-tabs--sm" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="home" aria-current="true"><span class="pana-tab__label" data-label="Home">Home</span></button><button type="button" class="pana-tab" data-value="projects"><span class="pana-tab__label" data-label="Projects">Projects</span></button></div></nav><nav class="pana-tabs pana-tabs--md" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="home" aria-current="true"><span class="pana-tab__label" data-label="Home">Home</span></button><button type="button" class="pana-tab" data-value="projects"><span class="pana-tab__label" data-label="Projects">Projects</span></button></div></nav><nav class="pana-tabs pana-tabs--lg" aria-label="Tabs"><div class="pana-tabs__strip"><button type="button" class="pana-tab" data-value="home" aria-current="true"><span class="pana-tab__label" data-label="Home">Home</span></button><button type="button" class="pana-tab" data-value="projects"><span class="pana-tab__label" data-label="Projects">Projects</span></button></div></nav>
```
