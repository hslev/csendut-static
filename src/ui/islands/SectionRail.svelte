<script lang="ts">
  import type { NavItem } from "@content/index";
  import { scrollState } from "@shared/state";

  interface Props {
    /** Every section of the page, in order. */
    items: NavItem[];
    navLabel: string;
  }

  let { items, navLabel }: Props = $props();

  let activeId = $state<string | null>(null);
  /** Touch has no hover, so a tap on the rail opens every title at once. */
  let open = $state(false);

  $effect(() => scrollState.subscribe((state) => (activeId = state.activeSection)));

  const activeIndex = $derived(Math.max(0, items.findIndex((item) => item.id === activeId)));

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") open = false;
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if open}
  <button class="rail-backdrop" type="button" tabindex="-1" aria-hidden="true" onclick={() => (open = false)}
  ></button>
{/if}

<nav class="rail" class:open aria-label={navLabel}>
  <ol>
    {#each items as item, index (item.id)}
      <li style:--i={index}>
        <a
          href={`#${item.id}`}
          class:lit={index <= activeIndex}
          aria-current={index === activeIndex ? "true" : undefined}
          onclick={() => (open = false)}
        >
          <span class="label">{item.label}</span>
          <span class="dot"></span>
        </a>
      </li>
    {/each}
  </ol>
  <!-- Touch only: opens the titles. Keyboard and screen reader users use the links above. -->
  <button class="rail-toggle" type="button" tabindex="-1" aria-hidden="true" onclick={() => (open = true)}
  ></button>
</nav>
