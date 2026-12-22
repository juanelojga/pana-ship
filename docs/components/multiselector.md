# MultiSelector

A field that picks several values from a list with checkboxes.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![multiselector light](../screenshots/multiselector-light.png) | ![multiselector dark](../screenshots/multiselector-dark.png) |

| | |
| --- | --- |
| Category | Inputs |
| Files | [`components/multiselector/multiselector.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/multiselector/multiselector.css), [`components/multiselector/multiselector.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/multiselector/multiselector.js) |
| Requires | [Icon](icon.md), [TextInput](textinput.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/multiselector.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/multiselector.html) |

## Spec

### Description

A compact field for selecting several values from a predefined list. The popup can include search, sections, and a Select all option.

### When to use and when not

#### Use when

Use it for assigning several technicians, choosing visible columns, or selecting tags from a fixed set when visible checkboxes would take too much space.

#### Use another component when

| Need | Use instead |
| --- | --- |
| A few options that can stay visible. | [CheckboxList](checkboxlist.md) |
| Exactly one value. | [Selector](selector.md) |
| Free-text entries or an open set (emails, new tags). | [Tokenizer](tokenizer.md) |

### Dependencies

- CSS: `components/multiselector/multiselector.css`, `components/icon/icon.css`, `components/textinput/textinput.css` (Field label and status); `components/badge/badge.css` for `data-display="badges"`.
- JS: `components/multiselector/multiselector.js`.

### Example

```html
<div class="pana-field" style="width: 300px">
  <label class="pana-field__label" for="cols">Columns</label>
  <div class="pana-field__control">
    <div class="pana-multi-selector">
      <button class="pana-multi-selector__trigger" id="cols" type="button"
              data-options='["Name","Email","Role"]' data-value='["Name"]'
              data-placeholder="Select columns..." data-select-all data-search></button>
    </div>
  </div>
</div>

<script>
  document.getElementById('cols').addEventListener('pana-change', (e) => console.log(e.detail.value));
</script>
```

### Variants and states

- Variants: input (default), `pana-multi-selector--secondary`, `--ghost` (hugs its content).
- Sizes: `--sm` (28px), md (32px), `--lg` (36px); list rows follow.
- `data-display`: `count` ("2 selected", default), `labels` ("A, B, +2", `data-max-labels`), `badges` (`data-max-badges`, default 3).
- List: `data-select-all` (`data-select-all-label`), `data-search` (`data-search-placeholder`), `data-empty-text`, `data-indicator="end"`. Options are strings, `{value, label, disabled}` or `{type: "section", title, options}`.
- Status: `pana-multi-selector--error | --warning | --success` plus a `pana-field__status` message.
- Disabled: `aria-disabled="true"` on the trigger. Hidden label: `pana-field__label--hidden`.

### Behavior and accessibility

- Auto-wired from `data-options`; or `PanaMultiSelector.attach(trigger, options?, value?)` returns `{open, close, value, setValue, el}`.
- Enter, Space, ArrowDown or ArrowUp open; arrows, Home, End move; Enter or Space toggles; Escape closes and returns focus; Tab closes and moves on.
- Focus stays on the trigger (or the search box) with `aria-activedescendant`. The list opens below, or above when there is no room.
- Each change fires a bubbling `pana-change` on the trigger with `{detail: {value}}`.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### MultiSelector

#### Showcase

```html

<div class="pana-field" style="width: 300px"><label class="pana-field__label" for="ms1">Columns</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms1" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[]" data-placeholder="Select columns..."></button></div></div></div>
```

#### Searchable

```html

<div class="pana-field" style="width: 300px"><label class="pana-field__label" for="ms2">Countries</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms2" type="button" data-options="[&quot;United States&quot;, &quot;United Kingdom&quot;, &quot;Canada&quot;, &quot;Australia&quot;, &quot;Germany&quot;, &quot;France&quot;, &quot;Japan&quot;, &quot;Brazil&quot;, &quot;India&quot;, &quot;Mexico&quot;]" data-value="[]" data-placeholder="Select countries..." data-select-all="" data-search=""></button></div></div></div>
```

#### Sectioned

```html

<div class="pana-field" style="width: 300px"><label class="pana-field__label" for="ms3">Permissions</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms3" type="button" data-options="[{&quot;type&quot;: &quot;section&quot;, &quot;title&quot;: &quot;Read&quot;, &quot;options&quot;: [{&quot;value&quot;: &quot;read_posts&quot;, &quot;label&quot;: &quot;Read posts&quot;}, {&quot;value&quot;: &quot;read_comments&quot;, &quot;label&quot;: &quot;Read comments&quot;}, {&quot;value&quot;: &quot;read_users&quot;, &quot;label&quot;: &quot;Read users&quot;}]}, {&quot;type&quot;: &quot;section&quot;, &quot;title&quot;: &quot;Write&quot;, &quot;options&quot;: [{&quot;value&quot;: &quot;write_posts&quot;, &quot;label&quot;: &quot;Write posts&quot;}, {&quot;value&quot;: &quot;write_comments&quot;, &quot;label&quot;: &quot;Write comments&quot;}]}]" data-value="[]" data-placeholder="Select permissions..."></button></div></div></div>
```

#### Form

```html

<div class="gallery-stack" style="gap:16px"><div class="pana-field" style="width: 300px"><div class="pana-field__labels"><label class="pana-field__label" for="ms4">Visible columns <span class="pana-field__marker">Required</span></label><span class="pana-field__description" id="ms4-d">Choose which columns to display in the table</span></div><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms4" type="button" data-options="[{&quot;value&quot;: &quot;name&quot;, &quot;label&quot;: &quot;Name&quot;}, {&quot;value&quot;: &quot;email&quot;, &quot;label&quot;: &quot;Email&quot;}, {&quot;value&quot;: &quot;role&quot;, &quot;label&quot;: &quot;Role&quot;}, {&quot;value&quot;: &quot;status&quot;, &quot;label&quot;: &quot;Status&quot;}, {&quot;value&quot;: &quot;created&quot;, &quot;label&quot;: &quot;Created at&quot;}]" data-value="[&quot;name&quot;, &quot;email&quot;]" data-display="labels" data-select-all="" aria-describedby="ms4-d"></button></div></div></div><div class="pana-field" style="width: 300px"><div class="pana-field__labels"><label class="pana-field__label" for="ms5">Status filter <span class="pana-field__marker">Optional</span></label><span class="pana-field__description" id="ms5-d">Filter by status</span></div><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms5" type="button" data-options="[&quot;Active&quot;, &quot;Inactive&quot;, &quot;Pending&quot;, &quot;Archived&quot;]" data-value="[]" data-placeholder="All statuses" data-display="badges" aria-describedby="ms5-d"></button></div></div></div></div>
```

#### Ghost toolbar

```html

<div class="gallery-row" style="align-items:center;gap:8px"><button type="button" class="pana-button pana-button--ghost">Refresh</button><label for="ms6" class="pana-field__label pana-field__label--hidden">Columns</label><div class="pana-multi-selector pana-multi-selector--ghost"><button class="pana-multi-selector__trigger" id="ms6" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]" data-placeholder="Columns" data-display="labels"></button></div><label for="ms7" class="pana-field__label pana-field__label--hidden">Status</label><div class="pana-multi-selector pana-multi-selector--ghost pana-multi-selector--warning"><button class="pana-multi-selector__trigger" id="ms7" type="button" data-options="[&quot;Active&quot;, &quot;Inactive&quot;, &quot;Pending&quot;, &quot;Archived&quot;]" data-value="[&quot;Active&quot;]" data-placeholder="Status" data-display="labels" aria-describedby="ms7-s"></button><span tabindex="0" role="img" aria-label="Some filters hide archived rows" data-pana-tooltip="Some filters hide archived rows" style="display:inline-flex"><svg class="pana-icon pana-icon--sm pana-icon--warning" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="alert-02"><path d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12 9V13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span></div><button type="button" class="pana-button pana-button--ghost">Export</button></div>
```

#### Column visibility

```html

<div style="width:300px"><label for="msX" class="pana-field__label pana-field__label--hidden">Columns</label><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="msX" type="button" data-options="[{&quot;value&quot;: &quot;name&quot;, &quot;label&quot;: &quot;Name&quot;}, {&quot;value&quot;: &quot;email&quot;, &quot;label&quot;: &quot;Email&quot;}, {&quot;value&quot;: &quot;role&quot;, &quot;label&quot;: &quot;Role&quot;}, {&quot;value&quot;: &quot;status&quot;, &quot;label&quot;: &quot;Status&quot;}, {&quot;value&quot;: &quot;created&quot;, &quot;label&quot;: &quot;Created&quot;}, {&quot;value&quot;: &quot;updated&quot;, &quot;label&quot;: &quot;Updated&quot;}, {&quot;value&quot;: &quot;actions&quot;, &quot;label&quot;: &quot;Actions&quot;}]" data-value="[&quot;name&quot;,&quot;email&quot;,&quot;role&quot;,&quot;status&quot;]" data-placeholder="Columns" data-select-all="" data-search=""></button></div></div>
```

#### Open list (static preview: search, select all mixed, hover on Email)

```html

<div class="pana-multi-selector-layer" data-static="" aria-hidden="true" style="width:300px"><div class="pana-multi-selector-search"><div class="pana-multi-selector-search__field"><svg class="pana-icon pana-icon--sm pana-icon--secondary" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="search-01"><path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg><input class="pana-multi-selector-search__input" tabindex="-1" placeholder="Search..."></div></div><div class="pana-multi-selector-list pana-multi-selector-list--md"><div class="pana-multi-selector-option pana-multi-selector-option--select-all" role="option" aria-selected="true" data-state="mixed"><span class="pana-multi-selector-checkbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-multi-selector-option__label">Select all</span></div><div class="pana-multi-selector-divider"></div><div class="pana-multi-selector-option" role="option" aria-selected="true"><span class="pana-multi-selector-checkbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-multi-selector-option__label">Name</span></div><div class="pana-multi-selector-option" role="option" aria-selected="true" data-highlight=""><span class="pana-multi-selector-checkbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-multi-selector-option__label">Email</span></div><div class="pana-multi-selector-option" role="option" aria-selected="true"><span class="pana-multi-selector-checkbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-multi-selector-option__label">Role</span></div><div class="pana-multi-selector-option" role="option" aria-selected="true"><span class="pana-multi-selector-checkbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-multi-selector-option__label">Status</span></div><div class="pana-multi-selector-option" role="option" aria-selected="false"><span class="pana-multi-selector-checkbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-multi-selector-option__label">Created</span></div><div class="pana-multi-selector-option" role="option" aria-selected="false"><span class="pana-multi-selector-checkbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-multi-selector-option__label">Updated</span></div><div class="pana-multi-selector-option" role="option" aria-selected="false"><span class="pana-multi-selector-checkbox"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-02"><path d="M5 14L8.5 17.5L19 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-multi-selector-option__label">Actions</span></div></div></div>
```

#### variant=input × size (sm, md, lg)

```html

<div class="gallery-row" style="gap:12px;align-items:flex-end"><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms8">sm</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--sm"><button class="pana-multi-selector__trigger" id="ms8" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms9">md</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms9" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms10">lg</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--lg"><button class="pana-multi-selector__trigger" id="ms10" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div></div>
```

#### variant=secondary × size (sm, md, lg)

```html

<div class="gallery-row" style="gap:12px;align-items:flex-end"><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms11">sm</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--secondary pana-multi-selector--sm"><button class="pana-multi-selector__trigger" id="ms11" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms12">md</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--secondary"><button class="pana-multi-selector__trigger" id="ms12" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms13">lg</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--secondary pana-multi-selector--lg"><button class="pana-multi-selector__trigger" id="ms13" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div></div>
```

#### variant=ghost × size (sm, md, lg)

```html

<div class="gallery-row" style="gap:12px;align-items:flex-end"><div class="pana-field"><label class="pana-field__label" for="ms14">sm</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--ghost pana-multi-selector--sm"><button class="pana-multi-selector__trigger" id="ms14" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div><div class="pana-field"><label class="pana-field__label" for="ms15">md</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--ghost"><button class="pana-multi-selector__trigger" id="ms15" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div><div class="pana-field"><label class="pana-field__label" for="ms16">lg</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--ghost pana-multi-selector--lg"><button class="pana-multi-selector__trigger" id="ms16" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;]"></button></div></div></div></div>
```

#### triggerDisplay: count, labels, badges (maxBadges 3)

```html

<div class="gallery-row" style="gap:12px;align-items:flex-end"><div class="pana-field" style="width: 260px"><label class="pana-field__label" for="ms17">count</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms17" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;]"></button></div></div></div><div class="pana-field" style="width: 260px"><label class="pana-field__label" for="ms18">labels</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms18" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;]" data-display="labels"></button></div></div></div><div class="pana-field" style="width: 260px"><label class="pana-field__label" for="ms19">badges</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms19" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;]" data-display="badges"></button></div></div></div></div>
```

#### status: error, warning, success; disabled

```html

<div class="gallery-row" style="gap:12px;align-items:flex-start"><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms20">error</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--error"><button class="pana-multi-selector__trigger" id="ms20" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;]" aria-describedby="ms20-s" aria-invalid="true"></button><svg class="pana-icon pana-icon--error" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="cancel-circle"><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M14.9994 15L12 12.0003M12 12.0003L9 9M12 12.0003L9.00064 15M12 12.0003L15 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-field__status pana-field__status--error" id="ms20-s">Error message</div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms21">warning</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--warning"><button class="pana-multi-selector__trigger" id="ms21" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;]" aria-describedby="ms21-s"></button><svg class="pana-icon pana-icon--warning" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="alert-02"><path d="M13.9248 21H10.0752C5.44476 21 3.12955 21 2.27636 19.4939C1.42317 17.9879 2.60736 15.9914 4.97574 11.9985L6.90057 8.75333C9.17559 4.91778 10.3131 3 12 3C13.6869 3 14.8244 4.91777 17.0994 8.75332L19.0243 11.9985C21.3926 15.9914 22.5768 17.9879 21.7236 19.4939C20.8704 21 18.5552 21 13.9248 21Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12 9V13" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M12.125 16.75H12M12.25 16.75C12.25 16.8881 12.1381 17 12 17C11.8619 17 11.75 16.8881 11.75 16.75C11.75 16.6119 11.8619 16.5 12 16.5C12.1381 16.5 12.25 16.6119 12.25 16.75Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-field__status pana-field__status--warning" id="ms21-s">Warning message</div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms22">success</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--success"><button class="pana-multi-selector__trigger" id="ms22" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;]" aria-describedby="ms22-s"></button><svg class="pana-icon pana-icon--success" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="checkmark-circle-02"><path d="M22 12C22 6.47715 17.5228 2 12 2C6.47715 2 2 6.47715 2 12C2 17.5228 6.47715 22 12 22C17.5228 22 22 17.5228 22 12Z" stroke="currentColor" stroke-width="1.5"></path><path d="M8 12.5L10.5 15L16 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></div><div class="pana-field__status pana-field__status--success" id="ms22-s">Success message</div></div></div><div class="pana-field pana-field--disabled" style="width: 200px"><label class="pana-field__label" for="ms23">Disabled</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms23" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;]" aria-disabled="true"></button></div></div></div></div>
```

#### indicatorPosition=end, empty options, list size sm/lg

```html

<div class="gallery-row" style="gap:12px;align-items:flex-end"><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms24">Indicator end</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms24" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[&quot;Name&quot;]" data-indicator="end"></button></div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms25">Empty</label><div class="pana-field__control"><div class="pana-multi-selector"><button class="pana-multi-selector__trigger" id="ms25" type="button" data-options="[]" data-value="[]" data-placeholder="Nothing to pick"></button></div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms26">Small list</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--sm"><button class="pana-multi-selector__trigger" id="ms26" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[]"></button></div></div></div><div class="pana-field" style="width: 200px"><label class="pana-field__label" for="ms27">Large list</label><div class="pana-field__control"><div class="pana-multi-selector pana-multi-selector--lg"><button class="pana-multi-selector__trigger" id="ms27" type="button" data-options="[&quot;Name&quot;, &quot;Email&quot;, &quot;Role&quot;, &quot;Status&quot;, &quot;Created&quot;]" data-value="[]"></button></div></div></div></div>
```
