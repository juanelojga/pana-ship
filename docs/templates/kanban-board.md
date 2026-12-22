# Sprint Board template (`kanban-board`)

A whole screen built only from design system components. Use it as a reference for layout and composition.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![template-kanban-board light](../screenshots/template-kanban-board-light.png) | ![template-kanban-board dark](../screenshots/template-kanban-board-dark.png) |

| | |
| --- | --- |
| Source | [`templates/kanban-board/`](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0/design/templates/kanban-board) |
| Components | [Icon](../components/icon.md), [Button](../components/button.md), [IconButton](../components/iconbutton.md), [Badge](../components/badge.md), [StatusDot](../components/statusdot.md), [Card](../components/card.md), [EmptyState](../components/emptystate.md), [TextInput](../components/textinput.md), [Selector](../components/selector.md), [Dropdown](../components/dropdown.md), [Tooltip](../components/tooltip.md), [Drag](../components/drag.md) |

## Page markup

```html
<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="color-scheme" content="light dark"><title>Sprint Board · Pana Kanban template</title>
<script>(function(){var t=new URLSearchParams(location.search).get('theme');if(t!=='light'&&t!=='dark')t=matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light';document.documentElement.dataset.theme=t;})();</script>
<link rel="stylesheet" href="../../css/tokens.css"><link rel="stylesheet" href="../../css/fonts.css"><link rel="stylesheet" href="../../css/reset.css"><link rel="stylesheet" href="../../css/base.css"><link rel="stylesheet" href="../../components/icon/icon.css">
<link rel="stylesheet" href="../../components/button/button.css"><link rel="stylesheet" href="../../components/iconbutton/iconbutton.css">
<link rel="stylesheet" href="../../components/badge/badge.css"><link rel="stylesheet" href="../../components/statusdot/statusdot.css">
<link rel="stylesheet" href="../../components/card/card.css"><link rel="stylesheet" href="../../components/emptystate/emptystate.css"><link rel="stylesheet" href="../../components/textinput/textinput.css">
<link rel="stylesheet" href="../../components/selector/selector.css"><link rel="stylesheet" href="../../components/dropdown/dropdown.css">
<link rel="stylesheet" href="../../components/tooltip/tooltip.css"><link rel="stylesheet" href="../../components/drag/drag.css">
<link rel="stylesheet" href="kanban.css">
</head><body>
<div id="kb-root" class="kb-viewport">
  <header class="kb-header">
    <div role="toolbar" aria-label="Board actions" class="kb-toolbar">
      <div class="kb-toolbar-lane">
        <h3>Sprint Board</h3>
        <span class="pana-badge pana-badge--sm" data-kb-total>7</span>
      </div>
      <div class="kb-toolbar-lane kb-toolbar-lane--end">
        <label class="pana-field__label pana-field__label--hidden" for="kb-sprint">Sprint</label><div class="pana-selector pana-selector--sm kb-sprint"><button id="kb-sprint" class="pana-selector__value" type="button" role="combobox"><span>Sprint 003</span></button><span data-icon-slot="arrow-down-01" data-icon-class="pana-icon pana-icon--sm pana-icon--secondary"></span></div>
        <hr class="pana-hr--vertical kb-toolbar-divider" aria-orientation="vertical">
        <div class="kb-toolbar-lane kb-toolbar-icons">
          <button type="button" class="pana-button pana-button--secondary pana-icon-button" aria-label="Sort" data-icon-slot="sorting-01"></button>
          <button type="button" class="pana-button pana-button--secondary pana-icon-button" aria-label="Filter" data-icon-slot="filter"></button>
          <button type="button" class="pana-button pana-button--secondary pana-icon-button" aria-label="Search" data-icon-slot="search-01"></button>
        </div>
        <button type="button" class="pana-button pana-button--primary" data-kb-add><span data-icon-slot="add-01"></span>Add task</button>
      </div>
    </div>
  </header>
  <main class="kb-board" data-kb-board></main>
</div>
<template data-kb-column-tpl>
  <section class="pana-card pana-card--muted kb-column">
    <header class="kb-column-header">
      <div class="kb-column-title"><span class="pana-status-dot" role="img"></span><h4 data-kb-title></h4><span class="kb-info" tabindex="0" data-icon-slot="information-circle" data-icon-class="pana-icon pana-icon--sm pana-icon--secondary"></span></div>
      <span class="pana-badge pana-badge--sm" data-kb-count></span>
    </header>
    <div class="kb-column-content" data-kb-host></div>
  </section>
</template>
<template data-kb-card-tpl>
  <article class="pana-card kb-card">
    <div class="kb-card-top">
      <div class="kb-card-tags"><small class="kb-card-ref" data-kb-ref></small><span class="pana-badge pana-badge--sm" data-kb-priority></span></div>
      <button type="button" class="pana-button pana-button--ghost pana-button--sm pana-icon-button" aria-haspopup="menu" aria-label="Work item actions" data-icon-slot="more-horizontal"></button>
    </div>
    <div class="kb-card-body">
      <h4 data-kb-title></h4>
      <p class="kb-card-desc" data-kb-desc></p>
    </div>
    <small data-kb-meta></small>
  </article>
</template>
<template data-kb-empty-tpl>
  <div class="pana-empty-state pana-empty-state--compact">
    <div class="pana-empty-state__icon" aria-hidden="true" data-icon-slot="inbox" data-icon-class="pana-icon pana-icon--lg pana-icon--secondary"></div>
    <div class="pana-empty-state__text"><h3 class="pana-empty-state__title"></h3><p class="pana-empty-state__description"></p></div>
  </div>
</template>
<script src="../../js/pana-icons.js"></script><script src="../../components/tooltip/tooltip.js"></script>
<script src="../../components/dropdown/dropdown.js"></script><script src="../../components/selector/selector.js"></script>
<script src="../../components/drag/drag.js"></script><script src="kanban.js"></script>
<script>PanaKanban.mount({root: document.getElementById('kb-root')});</script>
</body></html>

```
