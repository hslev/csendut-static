<script lang="ts">
  import type { NavItem } from "@content/index";
  import { deviceProfile, scrollState } from "@shared/state";
  import { icons } from "../icons";

  interface Props {
    brand: string;
    items: NavItem[];
    navLabel: string;
    openLabel: string;
    closeLabel: string;
  }

  let { brand, items, navLabel, openLabel, closeLabel }: Props = $props();

  let open = $state(false);
  /** Once the content has been reached the bar stays: the scroll state never resets this. */
  let shown = $state(false);
  let activeSection = $state<string | null>(null);

  // Behavior (not layout) follows the device profile: leaving the compact viewport closes the menu.
  $effect(() =>
    deviceProfile.subscribe((profile) => {
      if (profile.viewport !== "compact") open = false;
    }),
  );

  $effect(() =>
    scrollState.subscribe((state) => {
      shown = state.passedHero;
      activeSection = state.activeSection;
    }),
  );

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") open = false;
  }
</script>

<svelte:window onkeydown={onKeydown} />

<header class="topbar scrolled" class:shown class:open>
  <div class="inner">
    <span class="brand">{brand}</span>
    <button
      class="menu-btn"
      type="button"
      aria-expanded={open}
      aria-controls="site-nav"
      aria-label={open ? closeLabel : openLabel}
      onclick={() => (open = !open)}
    >
      <svg
        class="icon"
        viewBox="0 0 24 24"
        width="22"
        height="22"
        fill="none"
        stroke="currentColor"
        stroke-width="1.75"
        stroke-linecap="round"
        stroke-linejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        {@html open ? icons.close : icons.menu}
      </svg>
    </button>
    <nav id="site-nav" aria-label={navLabel}>
      {#each items as item (item.id)}
        <a
          href={`#${item.id}`}
          aria-current={activeSection === item.id ? "true" : undefined}
          onclick={() => (open = false)}>{item.label}</a
        >
      {/each}
    </nav>
  </div>
</header>
