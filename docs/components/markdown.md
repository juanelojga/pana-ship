# Markdown

Typography for rendered markdown / rich text.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![markdown light](../screenshots/markdown-light.png) | ![markdown dark](../screenshots/markdown-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/markdown/markdown.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/markdown/markdown.css) |
| Requires | nothing |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/markdown.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/markdown.html) |

## Spec

### Description

Styles for already-rendered rich text, including headings, paragraphs, lists, links, quotes, code, and tables. It does not parse Markdown or sanitize HTML.

### When to use and when not

#### Use when

Use it around rendered notes, documentation, or rich-text message bodies that contain headings, lists, links, quotes, or code.

#### Use another component when

| Need | Use instead |
| --- | --- |
| Ordinary interface headings and labels rather than rich-text content. | Native `h1`–`h6`, `p`, and `small`, styled by the shared tokens |
| A conversation needs message bubbles and a composer as well as rich text. | [Chat](chat.md), whose bubbles already style message bodies |

### Dependencies

- CSS: `components/markdown/markdown.css`. No JS.

### Example

```html
<div class="pana-markdown" role="document">
  <h2>Heading</h2>
  <p>Text with <code>code</code> and <a href="#">links</a>.</p>
  <ul><li>Item</li></ul>
  <blockquote>Quote</blockquote>
  <pre><code>block</code></pre>
</div>
```

### Variants and states

- Line length caps at `--pana-markdown-measure` (72ch); override it on the element.
- No modifiers; everything comes from the HTML elements inside.

### Behavior and accessibility

- Static. Keep the renderer's semantic HTML (real headings, lists, `<code>`). Sanitize untrusted HTML before inserting it.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Markdown

#### Document

```html

<div class="pana-markdown" role="document"><h2>Q4 planning</h2><p>Hi team, the <strong>numbers</strong> are in. See the <a href="#">dashboard</a> and run <code>make report</code>.</p><ul><li>Revenue up 12%</li><li>Churn flat</li></ul><blockquote>Ship less, finish more.</blockquote><pre><code>total = sum(q.revenue for q in quarters)</code></pre></div>
```
