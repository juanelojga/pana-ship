# Bundled fonts

| File | Family | Source | License |
|---|---|---|---|
| inter-latin*.woff2 | Inter (variable, 400–700 used) | Google Fonts | SIL Open Font License 1.1 |
| jetbrainsmono-latin*.woff2 | JetBrains Mono 400 | Google Fonts | SIL Open Font License 1.1 |

Subsets: latin + latin-ext, split by unicode-range so browsers fetch only what a page uses.

## Not bundled (placeholder)

| Family | Used by | Why not here | How to get it |
|---|---|---|---|
| Zodiak (variable) | `--pana-font-family-serif` | Fontshare / Indian Type Foundry "ITF Free Font License"; redistribution in a public repository not verified | Download from https://www.fontshare.com/fonts/zodiak and add a `@font-face` for `zodiak-variable.woff2` in your own build |

Without Zodiak, the serif token renders with `Georgia, serif`.
