<script lang="ts">
  import type { NavItem } from "@content/index";
  import { deviceProfile, scrollState } from "@shared/state";

  interface Props {
    brand: string;
    items: NavItem[];
    navLabel: string;
    openLabel: string;
    closeLabel: string;
  }

  let { brand, items, navLabel, openLabel, closeLabel }: Props = $props();

  let open = $state(false);
  let scrolled = $state(false);
  let activeSection = $state<string | null>(null);

  // Behavior (not layout) follows the device profile: leaving the compact viewport closes the menu.
  $effect(() =>
    deviceProfile.subscribe((profile) => {
      if (profile.viewport !== "compact") open = false;
    }),
  );

  $effect(() =>
    scrollState.subscribe((state) => {
      scrolled = state.progress > 0 && window.scrollY > 40;
      activeSection = state.activeSection;
    }),
  );

  function onKeydown(event: KeyboardEvent) {
    if (event.key === "Escape") open = false;
  }
</script>

<svelte:window onkeydown={onKeydown} />

<div class="topbar" class:scrolled class:open>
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
      {open ? "×" : "≡"}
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
</div>
