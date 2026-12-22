# Tabs

Gallery: [gallery/tabs.html](../../gallery/tabs.html)

## Description

A row of labelled destinations for switching between related sections or content panels. It supports page navigation or panels within the page, with an overflow menu when needed.

## When to use and when not

### Use when

Use it for related sections such as Overview / Activity / Settings on a project, or Details / History on a record.

### Use another component when

| Need | Use instead |
| --- | --- |
| Switching the view mode of the same content (Board / List), compact and inside a toolbar. | [SegmentedControl](../segmentedcontrol/README.md) |
| App-level navigation with many destinations. | [SideNav](../sidenav/README.md) |
| Optional sections stacked vertically. | [Collapsible](../collapsible/README.md) |

## Dependencies

- CSS: `components/tabs/tabs.css`; `components/icon/icon.css` for icons; `components/dropdown/dropdown.css` for a TabMenu.
- JS: `components/tabs/tabs.js`; `components/dropdown/dropdown.js` for a TabMenu.

## Example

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

## Variants and states

- Sizes: `pana-tabs--sm` (28px), md (32px), `--lg` (36px). Layout: hug (default), `--fill` (tabs stretch).
- `pana-tabs--divider`: bottom border with the indicator sitting on it.
- Selected: `aria-current="true"` (navigation) or `aria-selected="true"` (tablist): primary semibold label with an accent indicator. The `data-label` on `pana-tab__label` reserves the semibold width so the row never shifts.
- Extras: leading `svg.pana-tab__icon`, `pana-tab__end` for a Badge or StatusDot, `pana-tabs__end` for actions.
- TabMenu: a `pana-tab` with `aria-haspopup="menu"` and a chevron, wired with `PanaMenu.attach`; skipped for selection.
- Overflowing strips scroll horizontally without a scrollbar.

## Behavior and accessibility

- Navigation: clicking a tab moves `aria-current`. Use links for real page navigation.
- Tablist: roving `tabindex`, ArrowLeft/Right (mirrored in RTL), Home, End; the `aria-controls` panel shows and the others hide.
- Fires `pana-change` on `.pana-tabs` with `{detail: {value}}` (`data-value` or text).
- Label the `nav` or tablist with `aria-label`.
