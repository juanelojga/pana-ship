<script lang="ts">
  import { iconSvg } from './design';

  // A Huge Icons name from design/js/pana-icons.js (PanaIcons.names).
  let { name, class: cls = 'pana-icon pana-icon--sm' }: { name: string; class?: string } = $props();
</script>

<!-- Trusted markup from the design system; never pass data into {@html}. -->
<!-- eslint-disable-next-line svelte/no-at-html-tags -->
{@html iconSvg(name, cls)}
