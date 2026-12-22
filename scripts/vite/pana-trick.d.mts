import type { Plugin } from 'vite';

export interface PanaTrickOptions {
  /** Design system component ids the GUI uses (see docs/README.md). Their requirements are added. */
  components?: string[];
}
export function panaTrick(options?: PanaTrickOptions): Plugin;
export function resolveComponents(ids: string[]): string[];
export function designTags(ids: string[]): { css: string[]; js: string[] };
export const SDK_BOOTSTRAP: string;
