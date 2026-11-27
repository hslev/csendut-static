<script lang="ts">
  import { JOURNEY_STOPS } from "@shared/journey";
  import { scrollState } from "@shared/state";

  let progress = $state(0);

  $effect(() => scrollState.subscribe((state) => (progress = state.progress)));

  /** 0 is the opening view, 1..JOURNEY_STOPS the stops, and one more is the closing view. */
  const position = $derived(Math.round(progress * (JOURNEY_STOPS + 1)));
  const dots = Array.from({ length: JOURNEY_STOPS }, (_, index) => index);
</script>

<!-- Decoration only: it repeats the scroll position, so it is hidden from assistive technology. -->
<div class="rail" aria-hidden="true">
  {#each dots as index (index)}
    <span class="dot" class:lit={index < position} class:current={index + 1 === position}></span>
  {/each}
</div>
