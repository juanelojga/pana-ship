// Globals set by the design system's classic scripts in gui/design/ (loaded before app.js).
// Add the ones your GUI calls; docs/components/<name>.md lists each component's JS API.
interface PanaToastOptions {
  message: string;
  action?: string;
  onAction?: () => void;
  duration?: number;
}

interface Window {
  PanaSelector?: {
    attach(
      el: Element,
      options: { value: string; label: string }[],
      value: string,
      onChange: (value: string) => void,
    ): {
      el: HTMLElement;
      value: string;
      setValue(value: string): void;
      close(refocus?: boolean): void;
    };
  };
  PanaToast?: { show(options: PanaToastOptions): { dismiss(): void; el: HTMLElement } };
  PanaIcons?: { svg(name: string, cls?: string): string; names: string[] };
  PanaHaptics?: { press(): void };
  PanaDialog?: {
    open(dialog: HTMLDialogElement, opener?: Element): void;
    close(dialog: HTMLDialogElement): void;
  };
  PanaTooltip?: { attach(el: Element, label: string): { hide(): void; el: HTMLElement } };
}
