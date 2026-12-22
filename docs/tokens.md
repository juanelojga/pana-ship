# Tokens

Every color, space, radius, font size, shadow and motion value in a trick comes from a `--pana-*` custom property defined in [`css/tokens.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/css/tokens.css). Never use a raw hex, px radius or ad-hoc shadow. Theme is set with `<html data-theme="light|dark">`; without it the page follows the system.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

175 tokens in 16 groups. Values are computed in a browser, so aliases show their final value.

| Light | Dark |
| --- | --- |
| ![tokens light](screenshots/tokens-light.png) | ![tokens dark](screenshots/tokens-dark.png) |

## color

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-color-background-body`<br><sub>Color: surfaces</sub> | `#F9F8F6` | `#262422` |
| `--pana-color-background-surface` | `#FEFEFC` | `#322F2C` |
| `--pana-color-background-secondary` | `#1B23301A` | `#F3EADF38` |
| `--pana-color-backdrop` | `#00000017` | `#0000008C` |
| `--pana-color-border`<br><sub>~9% black, no blur</sub> | `#1B23301A` | `#F3EADF38` |
| `--pana-color-border-subtle` | `#1B23300D` | `#F3EADF1F` |
| `--pana-color-text-primary`<br><sub>Color: text</sub> | `#1B2330` | `#F3EADF` |
| `--pana-color-text-secondary` | `#60656D` | `#BFB6AB` |
| `--pana-color-accent`<br><sub>Color: intent</sub> | `#1B2330` | `#9EC0E0` |
| `--pana-color-on-accent` | `#F9F8F6` | `#262422` |
| `--pana-color-danger` | `#9D3432` | `#E3918A` |
| `--pana-color-on-danger` | `#FFFFFF` | `#262422` |
| `--pana-color-state-hover` | `#5F412111` | `#06020026` |
| `--pana-color-state-pressed` | `#5F412120` | `#06020055` |
| `--pana-color-state-selected` | `#5F41211C` | `#0602003C` |
| `--pana-color-fill-hover`<br><sub>hover family, one shade deeper: marks the current row while another is hovered</sub> | `#5F412111` | `#06020026` |
| `--pana-color-fill-pressed` | `#5F412120` | `#06020055` |
| `--pana-color-overlay-hover` | `#5F412111` | `#06020026` |
| `--pana-color-overlay-pressed` | `#5F412120` | `#06020055` |
| `--pana-color-focus-ring` | `#2C5A86` | `#9EC0E0` |
| `--pana-color-background-card` | `light-dark(#FEFEFC, #322F2C)` | same |
| `--pana-color-background-popover` | `light-dark(#FEFEFC, #322F2C)` | same |
| `--pana-color-background-muted` | `light-dark(#F2F0EC, #322F2C)` | same |
| `--pana-color-background-card-muted`<br><sub>Card--muted: recessed, between body and card in both themes (dark muted otherwise equals card)</sub> | `light-dark(#F2F0EC, #2B2826)` | same |
| `--pana-color-background-sheet`<br><sub>Sheet / dialog surface: warm off-white, white grouped cards sit inset on it</sub> | `light-dark(#F4F2EE, #262422)` | same |
| `--pana-color-background-group` | `light-dark(#FFFFFF, #322F2C)` | same |
| `--pana-color-background-inverted` | `light-dark(#1B2330, #F3EADF)` | same |
| `--pana-color-border-strong` | `light-dark(#1B233029, #F3EADF2E)` | same |
| `--pana-color-accent-muted` | `light-dark(#E2EAF1, #45403A)` | same |
| `--pana-color-text-disabled` | `light-dark(#A9A79E, #8A827A)` | same |
| `--pana-color-text-link` | `light-dark(#2E5C8A, #9EC0E0)` | same |
| `--pana-color-track` | `light-dark(#D9DDE1, #5E5750)` | same |
| `--pana-color-skeleton` | `light-dark(#1B23300A, #F3EADF14)` | same |
| `--pana-color-neutral` | `light-dark(#1B23301A, #F3EADF38)` | same |
| `--pana-color-info`<br><sub>Status, solid</sub> | `light-dark(#2E5C8A, #9EC0E0)` | same |
| `--pana-color-on-info` | `light-dark(#FFFFFF, #262422)` | same |
| `--pana-color-success` | `light-dark(#3E7045, #A4C49A)` | same |
| `--pana-color-on-success` | `light-dark(#FFFFFF, #262422)` | same |
| `--pana-color-warning` | `#D9A44D` | same |
| `--pana-color-on-warning` | `light-dark(#1B2330, #262422)` | same |
| `--pana-color-info-muted`<br><sub>Status, muted (tinted background + readable text)</sub> | `light-dark(#E2EAF1, #45403A)` | same |
| `--pana-color-on-info-muted` | `light-dark(#2E5C8A, #9EC0E0)` | same |
| `--pana-color-success-muted` | `light-dark(#80A86F33, #A4C49A33)` | same |
| `--pana-color-on-success-muted` | `light-dark(#3E7045, #A4C49A)` | same |
| `--pana-color-warning-muted` | `#D9A44D33` | same |
| `--pana-color-on-warning-muted` | `light-dark(#7A5418, #D9A44D)` | same |
| `--pana-color-status-accent`<br><sub>StatusDot: bright saturated signal colors, readable on light and dark surfaces</sub> | `light-dark(#2F80D9, #4A9BF0)` | same |
| `--pana-color-status-warning` | `light-dark(#F2A20C, #F7B32B)` | same |
| `--pana-color-status-error` | `light-dark(#E5383B, #F25255)` | same |
| `--pana-color-danger-muted` | `light-dark(#D3746E33, #E3918A33)` | same |
| `--pana-color-on-danger-muted` | `light-dark(#5B2230, #E3918A)` | same |
| `--pana-color-chat-bubble-peer`<br><sub>Peer bubble: warm neutral (main chat #F0EEEA)</sub> | `light-dark(#F0EEEA, #2E2B28)` | same |
| `--pana-color-chat-bubble-user`<br><sub>User bubble: Pana app --paco-message-out (dusty blue light, warm dark)</sub> | `light-dark(#DFE7EE, #3A4450)` | same |
| `--pana-color-chat-read-ticks` | `#29527F` | same |
| `--pana-color-icon-success` | `light-dark(#09441F, #A5F690)` | same |
| `--pana-color-icon-error` | `light-dark(#7B0210, #FFB2B8)` | same |

## shadow

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-shadow-low`<br><sub>Shadows</sub> | `0 2px 5px rgb(27 35 48 / 2.5%), 0 12px 32px rgb(27 35 48 / 9%)` | `0 2px 5px rgb(0 0 0 / 10%), 0 12px 32px rgb(0 0 0 / 26%)` |
| `--pana-shadow-high` | `0 24px 80px rgb(27 35 48 / 16%)` | `0 24px 80px rgb(0 0 0 / 35%)` |
| `--pana-shadow-xs` | `0 1px 3px rgb(27 35 48 / 10%), 0 1px 1px rgb(27 35 48 / 4%)` | `0 1px 3px rgb(0 0 0 / 30%), 0 1px 1px rgb(0 0 0 / 15%)` |
| `--pana-shadow-medium` | `0 2px 5px rgb(27 35 48 / 2.5%), 0 12px 32px rgb(27 35 48 / 9%)` | `0 2px 5px rgb(0 0 0 / 10%), 0 12px 32px rgb(0 0 0 / 26%)` |
| `--pana-shadow-inset-success`<br><sub>Inset rings: field hover by status</sub> | `inset 0 0 0 2px rgba(38, 167, 86, 0.3)` | same |
| `--pana-shadow-inset-warning` | `inset 0 0 0 2px rgba(226, 164, 0, 0.3)` | same |
| `--pana-shadow-inset-error` | `inset 0 0 0 2px rgba(227, 25, 59, 0.3)` | same |

## space

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-space-0-5`<br><sub>Spacing, 4px scale</sub> | `2px` | same |
| `--pana-space-1` | `4px` | same |
| `--pana-space-1-5` | `6px` | same |
| `--pana-space-2` | `8px` | same |
| `--pana-space-3` | `12px` | same |
| `--pana-space-4` | `16px` | same |
| `--pana-space-5` | `20px` | same |
| `--pana-space-7` | `28px` | same |
| `--pana-space-6` | `24px` | same |
| `--pana-space-8` | `32px` | same |

## border

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-border-width` | `1px` | same |

## list

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-list-row-padding-inline`<br><sub>Inline padding of a comfortable list row; shared with .pana-section__title so titles align with row text.</sub> | `24px` | same |
| `--pana-list-row-min-height` | `48px` | same |
| `--pana-list-row-trailing-time-width` | `5ch` | same |
| `--pana-list-pill-inset` | `6px` | same |

## radius

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-radius-8`<br><sub>Radius: primitive scale in 4px steps (8-24) plus full. Every role token aliases a step.</sub> | `8px` | same |
| `--pana-radius-12` | `12px` | same |
| `--pana-radius-16` | `16px` | same |
| `--pana-radius-20` | `20px` | same |
| `--pana-radius-24` | `24px` | same |
| `--pana-radius-28` | `28px` | same |
| `--pana-radius-full` | `9999px` | same |
| `--pana-radius-focus-text`<br><sub>Focus ring around inline text (links, editable titles): a hairline-tight 2px.</sub> | `2px` | same |
| `--pana-radius-element` | `12px` | same |
| `--pana-radius-inner` | `8px` | same |
| `--pana-radius-container` | `20px` | same |
| `--pana-radius-sheet`<br><sub>Bottom sheet (iOS 26 HIG): 28px corners, 56px header, flush to the bottom and side edges on phones, top corners only.</sub> | `28px` | same |
| `--pana-radius-container-inner` | `calc(20px - 1px)` | same |
| `--pana-radius-pill-flush` | `calc(calc(20px - 1px) - 6px)` | same |
| `--pana-radius-control`<br><sub>Controls: one squarish radius for buttons, icon buttons, toggles, button groups, fields, tokens/chips and the segmented control. Only a large primary button is a pill.</sub> | `12px` | same |
| `--pana-radius-field`<br><sub>Text fields (input, textarea, select-like triggers): same as every control.</sub> | `12px` | same |
| `--pana-radius-menu` | `12px` | same |
| `--pana-radius-menu-item` | `calc(12px - 4px)` | same |
| `--pana-radius-chat`<br><sub>Chat</sub> | `20px` | same |
| `--pana-radius-chat-bubble`<br><sub>Chat bubble, matches the Pana app: borderless rounded rectangle, no tail. Text bubble 20px corners, media/file bubble 24px; padding 12px block / 16px inline. Consecutive bubbles from the same side: the touching corners tighten to 8px. Text 15px, line-height 1.4.</sub> | `20px` | same |
| `--pana-radius-chat-bubble-grouped` | `8px` | same |

## sheet

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-sheet-header-height` | `56px` | same |
| `--pana-sheet-float-inset` | `8px` | same |
| `--pana-sheet-close-size` | `32px` | same |

## control

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-control-height-sm`<br><sub>Control height scale: outer height of every clickable control (button, segmented, tabs, text field). Same size = same height, so mixed controls align in a row.</sub> | `32px` | same |
| `--pana-control-height-md` | `40px` | same |
| `--pana-control-height-lg` | `52px` | same |

## field

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-field-height` | `40px` | same |
| `--pana-field-padding` | `8px 12px` | same |

## token

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-token-height-sm`<br><sub>Token (chip) heights: lg fills a md field minus its 4px inset.</sub> | `24px` | same |
| `--pana-token-height-md` | `28px` | same |
| `--pana-token-height-lg` | `32px` | same |

## menu

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-menu-inset`<br><sub>Menus and listboxes: radii nest. Item radius = panel radius - panel inset, so the hover row follows the panel's curve instead of floating inside it as a pill.</sub> | `4px` | same |

## font

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-font-family`<br><sub>Typography</sub> | `"Inter", system-ui, sans-serif` | same |
| `--pana-font-family-serif`<br><sub>Serif face for EmptyState/drawer titles and opt-in display typography.</sub> | `"Zodiak", Georgia, serif` | same |
| `--pana-font-family-code` | `"JetBrains Mono", ui-monospace, monospace` | same |
| `--pana-font-family-display`<br><sub>Type scale: 7 styles (size / line height / weight). Display 32/38 bold, Title 24/30 semibold, Heading 20/26 semibold, Large 17/24 medium, Body 15/22 regular, Secondary 13/18 regular, Caption 11/14 medium.</sub> | `"Zodiak", Georgia, serif` | same |
| `--pana-font-size-display` | `32px` | same |
| `--pana-font-line-height-display` | `38px` | same |
| `--pana-font-weight-display` | `500` | same |
| `--pana-font-family-title` | `"Zodiak", Georgia, serif` | same |
| `--pana-font-size-title` | `24px` | same |
| `--pana-font-line-height-title` | `30px` | same |
| `--pana-font-weight-title` | `500` | same |
| `--pana-font-size-heading` | `20px` | same |
| `--pana-font-line-height-heading` | `26px` | same |
| `--pana-font-weight-heading` | `600` | same |
| `--pana-font-size-large` | `17px` | same |
| `--pana-font-line-height-large` | `24px` | same |
| `--pana-font-weight-large` | `500` | same |
| `--pana-font-size-body` | `15px` | same |
| `--pana-font-line-height-body` | `22px` | same |
| `--pana-font-weight-body` | `400` | same |
| `--pana-font-size-secondary` | `13px` | same |
| `--pana-font-line-height-secondary` | `18px` | same |
| `--pana-font-weight-secondary` | `400` | same |
| `--pana-font-size-caption` | `11px` | same |
| `--pana-font-line-height-caption` | `14px` | same |
| `--pana-font-weight-caption` | `500` | same |
| `--pana-font-weight-regular` | `400` | same |
| `--pana-font-weight-medium` | `500` | same |
| `--pana-font-weight-semibold` | `600` | same |
| `--pana-font-weight-bold` | `700` | same |

## focus

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-focus-ring-width`<br><sub>Focus ring</sub> | `2px` | same |
| `--pana-focus-ring-offset` | `3px` | same |
| `--pana-focus-ring-soft`<br><sub>One soft focus ring, drawn as a halo (box-shadow) so it hugs the control's radius.</sub> | `0 0 0 3px color-mix(in srgb, #2C5A86 28%, transparent)` | `0 0 0 3px color-mix(in srgb, #9EC0E0 28%, transparent)` |

## motion

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-motion-ease`<br><sub>Motion</sub> | `cubic-bezier(0.24, 1, 0.4, 1)` | same |
| `--pana-motion-duration-fast` | `175ms` | same |
| `--pana-motion-ease-exit` | `cubic-bezier(0.3, 0, 0.6, 0.6)` | same |
| `--pana-motion-duration-enter` | `550ms` | same |
| `--pana-motion-duration-spin` | `730ms` | same |
| `--pana-motion-duration-medium` | `410ms` | same |

## tint

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-tint-blue`<br><sub>Tints: label colors for badges, tags, avatars</sub> | `light-dark(#E2EAF1, #45403A)` | same |
| `--pana-tint-on-blue` | `light-dark(#2E5C8A, #9EC0E0)` | same |
| `--pana-tint-cyan` | `#03A7D733` | same |
| `--pana-tint-on-cyan` | `light-dark(#014975, #A1EEF9)` | same |
| `--pana-tint-green` | `#24BB5E33` | same |
| `--pana-tint-on-green` | `light-dark(#09441F, #A5F690)` | same |
| `--pana-tint-orange` | `#F2790233` | same |
| `--pana-tint-on-orange` | `light-dark(#6B2203, #FDB876)` | same |
| `--pana-tint-pink` | `#E638B333` | same |
| `--pana-tint-on-pink` | `light-dark(#650053, #FEADE3)` | same |
| `--pana-tint-purple` | `#7952FF33` | same |
| `--pana-tint-on-purple` | `light-dark(#3E0697, #B3B0FE)` | same |
| `--pana-tint-red` | `#E3193B33` | same |
| `--pana-tint-on-red` | `light-dark(#7B0210, #FFB2B8)` | same |
| `--pana-tint-teal` | `#0DB7AF33` | same |
| `--pana-tint-on-teal` | `light-dark(#083943, #40DCCD)` | same |
| `--pana-tint-yellow` | `#E2A40033` | same |
| `--pana-tint-on-yellow` | `light-dark(#753F07, #FBCE03)` | same |
| `--pana-tint-gray` | `light-dark(#E9E8E5, #45403A)` | same |
| `--pana-tint-on-gray` | `light-dark(#1B2330, #E7EAED)` | same |

## chat

| Token | Light | Dark |
| --- | --- | --- |
| `--pana-chat-bubble-padding` | `12px 16px` | same |
| `--pana-chat-bubble-padding-block` | `12px` | same |
| `--pana-chat-bubble-padding-inline` | `16px` | same |
| `--pana-chat-bubble-line-height` | `1.4` | same |
| `--pana-chat-bubble-time-width` | `52px` | same |

## Base styles

[`css/base.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/css/base.css) styles native elements (headings, paragraphs, links, `pana-link`) and layout utilities. See its gallery:

| Light | Dark |
| --- | --- |
| ![base light](screenshots/base-light.png) | ![base dark](screenshots/base-dark.png) |
