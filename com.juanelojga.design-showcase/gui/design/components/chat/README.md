# Chat

Gallery: [gallery/chat.html](../../gallery/chat.html)

## Description

The building blocks of a conversation: messages, bubbles, metadata, a scrolling message area, and a composer with a send button. The host page supplies the messages and replies; this component does not connect to a model.

## When to use and when not

### Use when

Use it in a standalone support conversation, assistant chat, or messaging view where the host supplies the messages and handles sending. Pana tricks should use the host’s existing chat instead.

### Use another component when

| Need | Use instead |
| --- | --- |
| An official trick needs to talk with its user. Do not add a second chat UI inside the trick; see [GUI rules](../../../docs/design.md). | Pana’s existing chat |
| Email-style threads that are not a live chat. | [List](../list/README.md) + [Markdown](../markdown/README.md) |
| A plain multi-line form field. | [TextArea](../textarea/README.md) |

## Dependencies

- CSS: `components/chat/chat.css`, `components/button/button.css`, `components/iconbutton/iconbutton.css`, `components/icon/icon.css`, `components/badge/badge.css`, `components/avatar/avatar.css`.
- JS: `components/chat/chat.js`.

## Example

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

## Variants and states

- ChatMessageList: `data-density="compact"` or `"spacious"`.
- ChatMessage: `data-sender="user" | "assistant"`; `__name` goes inside the bubble as its first child (a small label on top); `__media` with `__image` buttons. Grouped runs: `data-continued` on later messages, `data-group="first|middle|last"` on their bubbles, and an empty `pana-chat-message__avatar pana-chat-message__avatar--spacer` to keep alignment.
- Bubble: `aria-busy="true"` shows a streaming dot; a `pana-chat-file` card goes after the text, inside the same bubble; end it with `<time class="pana-chat-message-bubble__time">` for an inline time.
- ChatSystemMessage: plain centred text or `--divider` (day chip).
- ChatSendButton: `aria-disabled` while empty; `data-state="stop"` shows a stop square and fires `pana-chat-stop`.
- Bubble geometry is token-driven (`--pana-radius-chat-bubble`, `--pana-chat-bubble-padding`, `--pana-chat-max-width`); never override it per page.

## Behavior and accessibility

- Composer: Enter sends, Shift+Enter is a new line, paste is plain text; sending fires `pana-chat-send` `{text, html}` on the composer and clears it.
- Layout: the scroll button appears (`data-visible`) more than 80px above the bottom; the view stays pinned while at the bottom. `PanaChat.append(log, node)` adds a message and keeps that pinning.
- The list is `role="log"` with `aria-live="polite"`; each message is an `article` labelled by sender. The composer field is `role="textbox"` with `aria-multiline` and an `aria-label`.
- Reduced motion and forced colors handled.
