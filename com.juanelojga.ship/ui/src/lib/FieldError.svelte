<script lang="ts">
  import type { FieldError } from './validation';
  let { error, field }: { error?: FieldError; field: string } = $props();
</script>

{#if error?.field === field}
  <div class="pana-field__status pana-field__status--error" id="{field}-error">{error.message}</div>
{/if}
