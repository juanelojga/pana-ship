# Typeahead

Gallery: [gallery/typeahead.html](../../gallery/typeahead.html)

## Description

A searchable input for selecting a single item from a large or dynamic dataset. Results appear as the user types.

## When to use and when not

### Use when

Use it to find a person in a large directory, look up a record, or select a destination from results returned as the person types.

### Use another component when

| Need | Use instead |
| --- | --- |
| A short fixed list; no typing needed. | [Selector](../selector/README.md) |
| Several values from a list. | [MultiSelector](../multiselector/README.md) with `data-search` |
| App-wide commands in a modal. | [CommandPalette](../commandpalette/README.md) |
| Plain text with no suggestions. | [TextInput](../textinput/README.md) |

## Dependencies

- CSS: `components/typeahead/typeahead.css`, `components/textinput/textinput.css` (Field label).
- JS: `components/typeahead/typeahead.js`.

## Example

```html
<label class="pana-field__label" for="ta-in">Search mail</label><div class="pana-typeahead" id="ta" style="width:360px">
  <svg class="pana-typeahead__icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="search-01"><path d="M17 17L21 21" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M19 11C19 6.58172 15.4183 3 11 3C6.58172 3 3 6.58172 3 11C3 15.4183 6.58172 19 11 19C15.4183 19 19 15.4183 19 11Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg>
  <input class="pana-typeahead__input" type="search" role="combobox" aria-expanded="false" aria-autocomplete="list" id="ta-in" placeholder=" ">

  <div class="pana-typeahead__list" role="listbox" aria-label="Suggestions" hidden></div>
</div>

<script>
  var P = [['Ana Thomas', 'ana@example.com'], ['Leo Grey', 'leo@example.com'], ['Quarterly numbers', 'Thread']];
  PanaTypeahead.attach(document.getElementById('ta'), function (q) {
    q = q.toLowerCase();
    return P.filter(function (p) { return p.join(' ').toLowerCase().indexOf(q) >= 0; })
            .map(function (p) { return {label: p[0], description: p[1], value: p[1]}; });
  }, function (item) { console.log(item.value); });
</script>
```

## Variants and states

- Rows: `pana-typeahead__option` with `__option-text` and `__option-description`; `pana-typeahead__empty` shows "No results".
- Label: a static Field label above (`pana-field__label`), or `pana-field__label--hidden` in toolbars.
- The search icon is optional.

## Behavior and accessibility

- `PanaTypeahead.attach(root, source, onSelect)`: `source(q)` returns `[{label, description?, value?}]`; picking fills the input with the label and calls `onSelect(item)`.
- ArrowDown/ArrowUp move through suggestions, Enter picks, Escape closes; focus stays in the input (`role="combobox"`, `aria-expanded`, `aria-activedescendant`).
- Give the listbox an `aria-label`.
