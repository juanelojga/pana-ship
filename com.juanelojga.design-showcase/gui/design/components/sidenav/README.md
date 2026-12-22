# SideNav

Gallery: [gallery/sidenav.html](../../gallery/sidenav.html)

## Description

A vertical navigation area for moving between an app’s sections or folders, with optional icons, counts, grouping, and a collapsed mode.

## When to use and when not

### Use when

Use it in a standalone app with several destinations or folders, such as Inbox, Sent, and Archive. Official Pana tricks use the host’s navigation instead.

### Use another component when

| Need | Use instead |
| --- | --- |
| You are building an official trick screen. Do not recreate the app’s navigation chrome; see [GUI rules](../../../docs/design.md). | Pana’s host navigation |
| Switching between a few views of one page. | [Tabs](../tabs/README.md) |
| Navigation needs a dismissible surface on narrow screens; put SideNav inside it rather than replacing the navigation. | [BottomSheet](../bottomsheet/README.md) |
| Content rows, not navigation. | [List](../list/README.md) |

## Dependencies

- CSS: `components/sidenav/sidenav.css`; `components/icon/icon.css` if you use other icon classes. No JS.

## Example

```html
<nav class="pana-side-nav" aria-label="Mail">
  <div class="pana-side-nav__heading">Pana Mail</div>
  <div class="pana-side-nav__section">
    <span class="pana-side-nav__label">Folders</span>
    <a class="pana-side-nav__item" href="#" aria-current="page">
      <svg class="pana-side-nav__icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="inbox"><path d="M2.5 12C2.5 7.52166 2.5 5.28249 3.89124 3.89124C5.28249 2.5 7.52166 2.5 12 2.5C16.4783 2.5 18.7175 2.5 20.1088 3.89124C21.5 5.28249 21.5 7.52166 21.5 12C21.5 16.4783 21.5 18.7175 20.1088 20.1088C18.7175 21.5 16.4783 21.5 12 21.5C7.52166 21.5 5.28249 21.5 3.89124 20.1088C2.5 18.7175 2.5 16.4783 2.5 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M21.5 13.5H16.5743C15.7322 13.5 15.0706 14.2036 14.6995 14.9472C14.2963 15.7551 13.4889 16.5 12 16.5C10.5111 16.5 9.70373 15.7551 9.30054 14.9472C8.92942 14.2036 8.26777 13.5 7.42566 13.5H2.5" stroke="currentColor" stroke-linejoin="round" stroke-width="1.5"/></svg>
      <span class="pana-side-nav__text">Inbox</span>
      <span class="pana-side-nav__end">12</span>
    </a>
    <a class="pana-side-nav__item" href="#">
      <svg class="pana-side-nav__icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="sent"><path d="M21.0477 3.05293C18.8697 0.707363 2.48648 6.4532 2.50001 8.551C2.51535 10.9299 8.89809 11.6617 10.6672 12.1581C11.7311 12.4565 12.016 12.7625 12.2613 13.8781C13.3723 18.9305 13.9301 21.4435 15.2014 21.4996C17.2278 21.5892 23.1733 5.342 21.0477 3.05293Z" stroke="currentColor" stroke-width="1.5"/><path d="M11.4999 12.5L14.9999 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
      <span class="pana-side-nav__text">Sent</span>
    </a>
  </div>
</nav>
```

## Variants and states

- Width `--pana-side-nav-width` (260px); `pana-side-nav--collapsed` is icon-only (48px).
- Current item: `aria-current="page"`. Hover and pressed come from the shared state tokens.
- Parts: `__heading`, `__section`, `__label`, `__item`, `__icon`, `__text`, `__end` (count or badge), `__footer`.

## Behavior and accessibility

- Real links in a `<nav aria-label>`; Tab moves through them.
- Collapsed: the text is hidden, so give each item an `aria-label` (or keep `__text` visually hidden) and consider a Tooltip.
