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
    // Reserve the action column when the tooltip opens on a narrow screen.
    const fitHint = () => {
      tooltip.el.style.maxWidth = `calc(${node.getBoundingClientRect().left}px - var(--pana-space-4))`;
    };
    if (node.dataset.placement === 'start') {
      node.addEventListener('pointerenter', fitHint, true);
      node.addEventListener('focusin', fitHint, true);
    }
    // Opt into tap-to-toggle after attachment so the trigger keeps its button role.
    if (node.getAttribute('aria-disabled') === 'true')
      node.setAttribute('data-pana-tooltip-focus', '');
    return {
      destroy() {
        node.removeEventListener('pointerenter', fitHint, true);
        node.removeEventListener('focusin', fitHint, true);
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
