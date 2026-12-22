# Markdown

Gallery: [gallery/markdown.html](../../gallery/markdown.html)

## Description

Styles for already-rendered rich text, including headings, paragraphs, lists, links, quotes, code, and tables. It does not parse Markdown or sanitize HTML.

## When to use and when not

### Use when

Use it around rendered notes, documentation, or rich-text message bodies that contain headings, lists, links, quotes, or code.

### Use another component when

| Need | Use instead |
| --- | --- |
| Ordinary interface headings and labels rather than rich-text content. | Native `h1`–`h6`, `p`, and `small`, styled by the shared tokens |
| A conversation needs message bubbles and a composer as well as rich text. | [Chat](../chat/README.md), whose bubbles already style message bodies |

## Dependencies

- CSS: `components/markdown/markdown.css`. No JS.

## Example

```html
<div class="pana-markdown" role="document">
  <h2>Heading</h2>
  <p>Text with <code>code</code> and <a href="#">links</a>.</p>
  <ul><li>Item</li></ul>
  <blockquote>Quote</blockquote>
  <pre><code>block</code></pre>
</div>
```

## Variants and states

- Line length caps at `--pana-markdown-measure` (72ch); override it on the element.
- No modifiers; everything comes from the HTML elements inside.

## Behavior and accessibility

- Static. Keep the renderer's semantic HTML (real headings, lists, `<code>`). Sanitize untrusted HTML before inserting it.
