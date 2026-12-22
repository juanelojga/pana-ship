# Chat

The Chat family: ChatLayout, message list, messages and bubbles, composer.

> Generated from [pana-design-system v0.1.0](https://github.com/ultr4nerd/pana-design-system/tree/v0.1.0) by `npm run docs`. Do not edit by hand.

| Light | Dark |
| --- | --- |
| ![chat light](../screenshots/chat-light.png) | ![chat dark](../screenshots/chat-dark.png) |

| | |
| --- | --- |
| Category | Content |
| Files | [`components/chat/chat.css`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/chat/chat.css), [`components/chat/chat.js`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/components/chat/chat.js) |
| Requires | [Avatar](avatar.md), [Badge](badge.md), [Button](button.md), [Icon](icon.md), [IconButton](iconbutton.md) |
| Used by | nothing |
| Add to a trick | copy the files above into `gui/design/` (see [Getting started](../getting-started.md)) |
| Gallery source | [`gallery/chat.html`](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/design/gallery/chat.html) |

## Spec

### Description

The building blocks of a conversation: messages, bubbles, metadata, a scrolling message area, and a composer with a send button. The host page supplies the messages and replies; this component does not connect to a model.

### When to use and when not

#### Use when

Use it in a standalone support conversation, assistant chat, or messaging view where the host supplies the messages and handles sending. Pana tricks should use the host’s existing chat instead.

#### Use another component when

| Need | Use instead |
| --- | --- |
| An official trick needs to talk with its user. Do not add a second chat UI inside the trick; see [GUI rules](https://github.com/ultr4nerd/pana-design-system/blob/v0.1.0/docs/design.md). | Pana’s existing chat |
| Email-style threads that are not a live chat. | [List](list.md) + [Markdown](markdown.md) |
| A plain multi-line form field. | [TextArea](textarea.md) |

### Dependencies

- CSS: `components/chat/chat.css`, `components/button/button.css`, `components/iconbutton/iconbutton.css`, `components/icon/icon.css`, `components/badge/badge.css`, `components/avatar/avatar.css`.
- JS: `components/chat/chat.js`.

### Example

```html
<div class="pana-chat-layout">
  <div class="pana-chat-layout__inner">
    <div class="pana-chat-message-list" role="log" aria-live="polite" tabindex="0">
      <div class="pana-chat-message-list__items">
        <div class="pana-chat-system-message pana-chat-system-message--divider"><span class="pana-chat-system-message__content">Today</span></div>
        <article class="pana-chat-message" data-sender="user" aria-label="Message from you">
          <div class="pana-chat-message__body">
            <div class="pana-chat-message__content"><div class="pana-chat-message-bubble">Hi</div></div>
            <div class="pana-chat-message-metadata"><time>6:40 PM</time></div>
          </div>
        </article>
        <article class="pana-chat-message" data-sender="assistant" aria-labelledby="n1">
          <div class="pana-chat-message__avatar"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="Pana"><span class="pana-avatar__initials">P</span></span></div>
          <div class="pana-chat-message__body">
            <div class="pana-chat-message__content"><div class="pana-chat-message-bubble"><div class="pana-chat-message__name" id="n1">Pana</div><p>Done, here it is.</p><div class="pana-chat-file" title="report.pdf"><span class="pana-chat-file__media"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="file-02"><path d="M4 12V9.2C4 6.4 4 5 4.9 4.1C5.8 3.2 7.2 3.2 10 3.2H12L20 11.2V14.8C20 17.6 20 19 19.1 19.9C18.2 20.8 16.8 20.8 14 20.8H10C7.2 20.8 5.8 20.8 4.9 19.9C4 19 4 17.6 4 14.8V12Z" stroke="currentColor" stroke-width="1.5"/></svg></span><span class="pana-chat-file__text"><span class="pana-chat-file__name">report.pdf</span><span class="pana-chat-file__meta">PDF · 120 KB</span></span></div></div></div>
          </div>
        </article>
      </div>
    </div>
  </div>
  <div class="pana-chat-layout__footer">
    <div class="pana-chat-layout__scroll-row"><div class="pana-chat-layout__scroll" inert>
      <button type="button" class="pana-button pana-button--ghost pana-icon-button" aria-label="Scroll to bottom"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
    </div></div>
    <div class="pana-chat-layout__composer">
      <div class="pana-chat-composer">
        <div class="pana-chat-composer__surface">
          <div class="pana-chat-composer-input" data-empty>
            <div class="pana-chat-composer-input__placeholder" aria-hidden="true">Message Pana</div>
            <div class="pana-chat-composer-input__field" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Message" enterkeyhint="send"></div>
          </div>
          <div class="pana-chat-composer__actions">
            <div class="pana-chat-composer__actions-start"></div>
            <div class="pana-chat-composer__actions-end">
              <button type="button" class="pana-button pana-button--primary pana-icon-button pana-chat-send-button" aria-label="Send" aria-disabled="true"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-up-02"><path d="M12 5.5V19" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/><path d="M18 11C18 11 13.5811 5.00001 12 5C10.4188 4.99999 6 11 6 11" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"/></svg></button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>

<script>
  document.querySelector('.pana-chat-composer').addEventListener('pana-chat-send', function (e) {
    var a = document.createElement('article');
    a.className = 'pana-chat-message'; a.dataset.sender = 'user'; a.setAttribute('aria-label', 'Message from you');
    a.innerHTML = '<div class="pana-chat-message__body"><div class="pana-chat-message__content"><div class="pana-chat-message-bubble"></div></div></div>';
    a.querySelector('.pana-chat-message-bubble').textContent = e.detail.text;
    PanaChat.append(document.querySelector('.pana-chat-message-list'), a);
  });
</script>
```

### Variants and states

- ChatMessageList: `data-density="compact"` or `"spacious"`.
- ChatMessage: `data-sender="user" | "assistant"`; `__name` goes inside the bubble as its first child (a small label on top); `__media` with `__image` buttons. Grouped runs: `data-continued` on later messages, `data-group="first|middle|last"` on their bubbles, and an empty `pana-chat-message__avatar pana-chat-message__avatar--spacer` to keep alignment.
- Bubble: `aria-busy="true"` shows a streaming dot; a `pana-chat-file` card goes after the text, inside the same bubble; end it with `<time class="pana-chat-message-bubble__time">` for an inline time.
- ChatSystemMessage: plain centred text or `--divider` (day chip).
- ChatSendButton: `aria-disabled` while empty; `data-state="stop"` shows a stop square and fires `pana-chat-stop`.
- Bubble geometry is token-driven (`--pana-radius-chat-bubble`, `--pana-chat-bubble-padding`, `--pana-chat-max-width`); never override it per page.

### Behavior and accessibility

- Composer: Enter sends, Shift+Enter is a new line, paste is plain text; sending fires `pana-chat-send` `{text, html}` on the composer and clears it.
- Layout: the scroll button appears (`data-visible`) more than 80px above the bottom; the view stays pinned while at the bottom. `PanaChat.append(log, node)` adds a message and keeps that pinning.
- The list is `role="log"` with `aria-live="polite"`; each message is an `article` labelled by sender. The composer field is `role="textbox"` with `aria-multiline` and an `aria-label`.
- Reduced motion and forced colors handled.

## Gallery markup

Literal markup of every example on the gallery page, before any script runs.

### Chat

#### ChatLayout with list, messages, time and read ticks in the bubble, composer (type and press Enter)

```html

<div style="width:100%;height:520px;display:flex;flex-direction:column;border:1px solid var(--pana-color-border);border-radius:16px;overflow:hidden;background:var(--pana-color-background-body)">
  <div class="pana-chat-layout" id="demo-layout">
    <div class="pana-chat-layout__inner">
      <div class="pana-chat-message-list" role="log" aria-live="polite" tabindex="0" id="demo-log">
        <div class="pana-chat-message-list__items">
          <div class="pana-chat-system-message pana-chat-system-message--divider"><span class="pana-chat-system-message__content">Today</span></div>
          <article class="pana-chat-message" data-sender="user" aria-label="Message from you">
            <div class="pana-chat-message__body">
              <div class="pana-chat-message__content"><div class="pana-chat-message-bubble"><p>Can you move the calendar card to In progress? And while you are there, pull the two design review notes from Thursday into it so the whole thread lives in one place.</p><time class="pana-chat-message-bubble__time" datetime="2026-11-13T18:40" data-read="" aria-label="6:40 PM, read">6:40 PM<svg class="pana-chat-message-bubble__ticks" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-double-02"><path d="M2.5 13.8333L6 17.5L7.02402 16.4272M16.5 6.5L10.437 12.8517" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M7.5 13.8333L11 17.5L21.5 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></time></div></div>
            </div>
          </article>
          <article class="pana-chat-message" data-sender="assistant" aria-labelledby="g-n1">
            <div class="pana-chat-message__avatar"><span class="pana-avatar pana-avatar--sm" role="img" aria-label="Pana"><span class="pana-avatar__initials">P</span></span></div>
            <div class="pana-chat-message__body">
              <div class="pana-chat-message__content">
                <div class="pana-chat-message-bubble" data-group="first"><div class="pana-chat-message__name" id="g-n1">Pana</div><p>Done. It is now in <span class="pana-badge pana-badge--blue">In progress</span>, owner Pana.</p></div>
                <div class="pana-chat-message-bubble" data-group="last"><p>Anything else on the board?</p><time class="pana-chat-message-bubble__time" datetime="2026-11-13T18:40">6:40 PM</time></div>
              </div>
            </div>
          </article>
          <div class="pana-chat-system-message"><span class="pana-chat-system-message__content">Riley shared 2 photos</span></div>
          <article class="pana-chat-message" data-sender="user" aria-label="Message from you">
            <div class="pana-chat-message__body">
              <div class="pana-chat-message__content">
                <div class="pana-chat-message__media"><button type="button" class="pana-chat-message__image" aria-label="Open whiteboard photo"><img src="img/lightbox-1.svg" alt=""></button><button type="button" class="pana-chat-message__image" aria-label="Open sketch"><img src="img/lightbox-2.svg" alt=""></button></div>
                <div class="pana-chat-message-bubble"><p>Here is the whiteboard. Summarize it?</p><time class="pana-chat-message-bubble__time" datetime="2026-11-13T18:42" aria-label="6:42 PM, delivered">6:42 PM<svg class="pana-chat-message-bubble__ticks" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="tick-double-02"><path d="M2.5 13.8333L6 17.5L7.02402 16.4272M16.5 6.5L10.437 12.8517" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M7.5 13.8333L11 17.5L21.5 6.5" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></time></div>
              </div>
            </div>
          </article>
          <article class="pana-chat-message" data-sender="user" aria-label="Message from Riley">
            <div class="pana-chat-message__body">
              <div class="pana-chat-message__content">
                <div class="pana-chat-message-bubble"><p>And these are the Q4 OKRs, can you check them against the board?</p><div class="pana-chat-file" title="Q4 OKRs.pdf"><span class="pana-chat-file__media"><svg class="pana-icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="file-01"><path d="M8 7L16 7" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M8 11L12 11" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M13 21.5V21C13 18.1716 13 16.7574 13.8787 15.8787C14.7574 15 16.1716 15 19 15H19.5M20 13.3431V10C20 6.22876 20 4.34315 18.8284 3.17157C17.6569 2 15.7712 2 12 2C8.22877 2 6.34315 2 5.17157 3.17157C4 4.34314 4 6.22876 4 10L4 14.5442C4 17.7892 4 19.4117 4.88607 20.5107C5.06508 20.7327 5.26731 20.9349 5.48933 21.1139C6.58831 22 8.21082 22 11.4558 22C12.1614 22 12.5141 22 12.8372 21.886C12.9044 21.8623 12.9702 21.835 13.0345 21.8043C13.3436 21.6564 13.593 21.407 14.0919 20.9081L18.8284 16.1716C19.4065 15.5935 19.6955 15.3045 19.8478 14.9369C20 14.5694 20 14.1606 20 13.3431Z" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></span><span class="pana-chat-file__text"><span class="pana-chat-file__name">Q4 OKRs.pdf</span><span class="pana-chat-file__meta">PDF · 1.2 MB</span></span></div><time class="pana-chat-message-bubble__time" datetime="2026-11-13T18:43" aria-label="6:43 PM, delivered">6:43 PM</time></div>
              </div>
            </div>
          </article>
        </div>
      </div>
    </div>
    <div class="pana-chat-layout__footer">
      <div class="pana-chat-layout__scroll-row"><div class="pana-chat-layout__scroll" inert=""><button type="button" class="pana-button pana-button--ghost pana-icon-button" aria-label="Scroll to bottom"><svg class="pana-icon pana-icon--sm" aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-down-01"><path d="M18 9.00005C18 9.00005 13.5811 15 12 15C10.4188 15 6 9 6 9" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div></div>
      <div class="pana-chat-layout__composer">
        <div class="pana-chat-composer" id="demo-composer">
          <div class="pana-chat-composer__surface">
            <div class="pana-chat-composer-input" data-empty="">
              <div class="pana-chat-composer-input__placeholder" aria-hidden="true">Message Pana</div>
              <div class="pana-chat-composer-input__field" contenteditable="true" role="textbox" aria-multiline="true" aria-label="Message" enterkeyhint="send"></div>
            </div>
            <div class="pana-chat-composer__actions">
              <div class="pana-chat-composer__actions-start"></div>
              <div class="pana-chat-composer__actions-end"><button type="button" class="pana-button pana-button--primary pana-icon-button pana-chat-send-button" aria-label="Send" aria-disabled="true"><svg aria-hidden="true" viewBox="0 0 24 24" fill="none" data-icon="arrow-up-02"><path d="M12 5.5V19" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path><path d="M18 11C18 11 13.5811 5.00001 12 5C10.4188 4.99999 6 11 6 11" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5"></path></svg></button></div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</div>
```

#### ChatMessageBubble: filled and grouped

```html

<div style="display:flex;flex-direction:column;gap:4px;width:100%;max-width:420px">
  <article class="pana-chat-message" data-sender="user"><div class="pana-chat-message__body"><div class="pana-chat-message__content"><div class="pana-chat-message-bubble" data-group="first">First</div><div class="pana-chat-message-bubble" data-group="middle">Middle</div><div class="pana-chat-message-bubble" data-group="last">Last</div></div></div></article>
</div>
```

#### ChatSystemMessage: default and divider

```html

<div style="width:100%;max-width:420px"><div class="pana-chat-system-message">Pana joined</div><div class="pana-chat-system-message pana-chat-system-message--divider"><span class="pana-chat-system-message__content">Yesterday</span></div></div>
```

> Last send: none
