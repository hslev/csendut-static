<script lang="ts">
  import type { NavItem } from "@content/index";
  import { scrollState } from "@shared/state";
  import { fade } from "svelte/transition";

  interface Props {
    /** Every section of the page, in order. */
    items: NavItem[];
    navLabel: string;
  }

  let { items, navLabel }: Props = $props();

  let activeId = $state<string | null>(null);
  /** Touch has no hover, so a tap on the rail opens every title at once. */
  let open = $state(false);
  /** The title just chosen. It glows for a moment, and only then does the open menu close. */
  let chosenId = $state<string | null>(null);
  let closeTimer: ReturnType<typeof setTimeout> | undefined;

  /** How long the chosen title is shown before the menu closes (matches `chosen-glow` in CSS). */
  const CHOSEN_MS = 900;
  const CHOSEN_REDUCED_MS = 350;

  $effect(() => scrollState.subscribe((state) => (activeId = state.activeSection)));

  const activeIndex = $derived(Math.max(0, items.findIndex((item) => item.id === activeId)));

  const reduced = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function close() {
    clearTimeout(closeTimer);
    chosenId = null;
    open = false;
  }

  /** The link still does its job: the page scrolls to the section behind the dimmed menu. */
  function choose(id: string) {
    clearTimeout(closeTimer);
    chosenId = id;
    closeTimer = setTimeout(close, reduced() ? CHOSEN_REDUCED_MS : CHOSEN_MS);
  }

  $effect(() => () => clearTimeout(closeTimer));

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") close();
  }
</script>

<svelte:window onkeydown={onKeydown} />

{#if open}
  <button
    class="rail-backdrop"
    type="button"
    tabindex="-1"
    aria-hidden="true"
    onclick={close}
    in:fade={{ duration: reduced() ? 0 : 350 }}
    out:fade={{ duration: reduced() ? 0 : 550 }}
  ></button>
{/if}

<nav class="rail" class:open class:choosing={chosenId !== null} aria-label={navLabel}>
  <ol>
    {#each items as item, index (item.id)}
      <li style:--i={index}>
        <a
          href={`#${item.id}`}
          class:lit={index <= activeIndex}
          class:chosen={item.id === chosenId}
          aria-current={index === activeIndex ? "true" : undefined}
          onclick={() => choose(item.id)}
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
