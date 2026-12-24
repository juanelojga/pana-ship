// Thin, typed bridges to the design system's JS (gui/design/, loaded as classic scripts).
// The design system owns markup and behavior: copy markup from docs/components/<name>.md
// and keep every role, aria-* and data-* attribute.

/** A Huge Icons SVG string. Trusted: it comes from design/js/pana-icons.js, never from data. */
export function iconSvg(name: string, cls = 'pana-icon pana-icon--sm'): string {
  return window.PanaIcons?.svg(name, cls) ?? '';
}

/** A short message tied to what the person just did (Toast). */
export function toast(message: string, options: Omit<PanaToastOptions, 'message'> = {}) {
  if (window.PanaToast) return window.PanaToast.show({ message, ...options });
  console.info('[toast]', message);
}

// Native modal dialogs keep the page inert. Wrap the two Tab boundaries too,
// so the browser toolbar never interrupts a keyboard-only decision.
export function cycleDialogFocus(dialog: HTMLDialogElement) {
  function cycle(event: KeyboardEvent) {
    if (event.key !== 'Tab' || event.defaultPrevented) return;
    const controls = dialog.querySelectorAll<HTMLElement>(
      'button:enabled, select:enabled, input:enabled, textarea:enabled, [tabindex="0"]',
    );
    const first = controls[0];
    const last = controls[controls.length - 1];
    if (document.activeElement === (event.shiftKey ? first : last)) {
      event.preventDefault();
      (event.shiftKey ? last : first).focus();
    }
  }
  dialog.addEventListener('keydown', cycle);
  return { destroy: () => dialog.removeEventListener('keydown', cycle) };
}

type Selection = {
  options: { value: string; label: string }[];
  value: string;
  choose: (value: string) => void;
};

/** Options are keyed by the caller. Keep the trigger mounted for changes of value. */
export function projectSelector(node: HTMLButtonElement, selection: Selection) {
  const { options, value, choose } = selection;
  const selector = window.PanaSelector?.attach(node, options, value, choose);
  if (!selector) return;
  // The design system places this listbox outside the main landmark.
  selector.el.setAttribute('role', 'region');
  selector.el.setAttribute('aria-label', 'Project choices');
  return {
    update(next: Selection) {
      if (selector.value !== next.value) selector.setValue(next.value);
    },
    destroy() {
      // Pana places the popover on document.body, outside the Svelte component.
      selector.close(false);
      selector.el.remove();
    },
  };
}

type Attachable = {
  attach?: (el: Element, ...args: never[]) => void;
  bind?: (el: Element) => void;
};

/**
 * Svelte action for components whose script binds to an element (Tooltip, Tabs,
 * ButtonGroup, SegmentedControl, Slider, Table...). Their scripts scan the page on
 * DOMContentLoaded, before Svelte renders, so attach each one as it mounts:
 *
 *   <button use:pana={['PanaTooltip', 'Remove']}>
 *   <div class="pana-tabs" use:pana={['PanaTabs']}>
 *
 * Components that listen on `document` (Dialog, AlertDialog, Banner, Toast) need nothing.
 */
export function pana(
  node: HTMLElement,
  [name, ...args]: [keyof Window & `Pana${string}`, ...unknown[]],
) {
  if (name === 'PanaTooltip') {
    const text = args[0];
    if (!text || typeof text !== 'string') return;
    const tooltip = window.PanaTooltip?.attach(node, text);
    if (!tooltip) return;
    // Opt into tap-to-toggle after attachment so the trigger keeps its button role.
    if (node.getAttribute('aria-disabled') === 'true')
      node.setAttribute('data-pana-tooltip-focus', '');
    return {
      destroy() {
        tooltip.hide();
        tooltip.el.remove();
      },
    };
  }
  const api = window[name] as Attachable | undefined;
  const fn = api?.attach ?? api?.bind;
  if (typeof fn === 'function')
    (fn as (el: Element, ...a: unknown[]) => void).call(api, node, ...args);
  else if (api === undefined)
    console.warn(
      `[pana] ${name} is not loaded: add its component to panaTrick() in vite.config.ts`,
    );
}
