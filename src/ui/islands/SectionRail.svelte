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
  /** A finger must slide this far before letting go chooses a title, so a plain tap only opens. */
  const SLIDE_PX = 10;

  /** The finger that pressed the closed rail, while it stays down. */
  let press: { pointerId: number; x: number; y: number; slid: boolean } | null = null;
  /** The title under that finger once it has slid: lit like a hovered one. */
  let pressedId = $state<string | null>(null);
  /**
   * The menu opens as the finger goes down, so the click the browser sends when it lifts would land
   * on whichever title is now under it. That one click is dropped.
   */
  let ignoreClicksUntil = 0;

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

  const linkAt = (x: number, y: number): HTMLAnchorElement | null =>
    document.elementFromPoint(x, y)?.closest<HTMLAnchorElement>(".rail a[data-id]") ?? null;

  /**
   * Press and release: pressing the closed rail opens the titles at once, sliding lights the one
   * under the finger, and letting go on it chooses it, as a tap on it would.
   */
  function onPressStart(event: PointerEvent) {
    open = true;
    press = { pointerId: event.pointerId, x: event.clientX, y: event.clientY, slid: false };
    // Let the finger's events reach the titles instead of staying with this button.
    if (event.currentTarget instanceof Element) event.currentTarget.releasePointerCapture(event.pointerId);
  }

  function onPressMove(event: PointerEvent) {
    if (!press || event.pointerId !== press.pointerId) return;
    if (!press.slid && Math.hypot(event.clientX - press.x, event.clientY - press.y) < SLIDE_PX) return;
    press.slid = true;
    pressedId = linkAt(event.clientX, event.clientY)?.dataset.id ?? null;
  }

  /** Letting go anywhere else, or a tap that never slid, leaves the titles open to tap. */
  function onPressEnd(event: PointerEvent) {
    if (!press || event.pointerId !== press.pointerId) return;
    const slid = press.slid;
    press = null;
    pressedId = null;
    if (event.type === "pointerup" && slid) linkAt(event.clientX, event.clientY)?.click();
    ignoreClicksUntil = performance.now() + 400;
  }

  function onClickCapture(event: MouseEvent) {
    if (performance.now() >= ignoreClicksUntil) return;
    if (!(event.target instanceof Element && event.target.closest(".rail a"))) return;
    ignoreClicksUntil = 0;
    event.preventDefault();
    event.stopPropagation();
  }
</script>

<svelte:window
  onkeydown={onKeydown}
  onpointermove={onPressMove}
  onpointerup={onPressEnd}
  onpointercancel={onPressEnd}
  onclickcapture={onClickCapture}
/>

{#if open}
  <button
    class="rail-backdrop"
    type="button"
    tabindex="-1"
    aria-hidden="true"
    data-pager-ignore
    onclick={close}
    in:fade={{ duration: reduced() ? 0 : 350 }}
    out:fade={{ duration: reduced() ? 0 : 550 }}
  ></button>
{/if}

<nav
  class="rail"
  class:open
  class:choosing={chosenId !== null}
  aria-label={navLabel}
  data-pager-ignore
>
  <ol>
    {#each items as item, index (item.id)}
      <li style:--i={index}>
        <a
          href={`#${item.id}`}
          data-id={item.id}
          class:lit={index <= activeIndex}
          class:chosen={item.id === chosenId}
          class:pressed={item.id === pressedId}
          aria-current={index === activeIndex ? "true" : undefined}
          onclick={() => choose(item.id)}
        >
          <span class="label">{item.label}</span>
          <span class="dot"></span>
        </a>
      </li>
    {/each}
  </ol>
  <!-- Touch only: opens the titles, by a tap or by press and release. Keyboard and screen reader
       users use the links above. -->
  <button
    class="rail-toggle"
    type="button"
    tabindex="-1"
    aria-hidden="true"
    onpointerdown={onPressStart}
    onclick={() => (open = true)}
  ></button>
</nav>
