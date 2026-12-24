<script lang="ts">
  let { message }: { message: string } = $props();
</script>

<!-- Mount before the action. Announce a single change to a live region, even after form updates. -->
<div aria-live="polite" aria-atomic="true">{message}</div>

<style>
  div:empty {
    position: absolute;
  }
</style>
