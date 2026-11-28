/** How long one move between sections takes, and so how long further input is ignored. */
const MOVE_MS = 950;
/** A wheel gesture is new when no wheel event came in this long. Momentum events keep arriving. */
const NEW_GESTURE_MS = 350;
const MIN_WHEEL = 4;
const MIN_SWIPE = 36;
/** A section taller than the screen asks for a longer swipe, so a stray flick at its edge stays put. */
const MIN_SWIPE_TALL = 56;
/** Slack for sub-pixel layout when checking whether a page is at its edge. */
const EDGE = 2;

const INTERACTIVE = "a, button, input, select, textarea, summary, [contenteditable]";
/** Touches that begin on such an element (the section menu) are its own, never a page swipe. */
const IGNORE_TOUCH = "[data-pager-ignore]";

/**
 * Makes the sections pages: one wheel turn, swipe or key press moves to the next or previous
 * section instead of scrolling by pixel. A section taller than the screen is scrolled normally
 * until its edge is reached. The gesture that carries you to the edge never moves on by itself:
 * only a new gesture that starts at the edge does, so reading to the end of a long section does not
 * jump to the next one. Without this the page still works through the CSS scroll snapping alone.
 */
export function startSectionPager(sectionIds: string[]): () => void {
  const pages = (): HTMLElement[] =>
    sectionIds.flatMap((id) => {
      const el = document.getElementById(id);
      // The last section shares its page with the footer.
      const page = el?.closest<HTMLElement>(".finale") ?? el;
      return page ? [page] : [];
    });

  const reduced = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  let lockedUntil = 0;
  let lastWheel = 0;
  let lastDelta = 0;
  /** Set by a move and kept until the wheel goes quiet, so trackpad momentum cannot move again. */
  let spent = false;
  /** True once the current wheel gesture has scrolled inside a tall section. */
  let gestureScrolled = false;
  let touchStartY = 0;
  /** Whether the section was already at its top or bottom edge when the touch began. */
  let touchEdge = { up: false, down: false };
  let touchIgnored = false;

  const current = (list: HTMLElement[]): number => {
    let index = 0;
    for (const [position, page] of list.entries()) {
      if (page.getBoundingClientRect().top <= window.innerHeight * 0.5) index = position;
    }
    return index;
  };

  /** True when the page has more to show in that direction, so native scrolling should run. */
  const hasMore = (page: HTMLElement, direction: 1 | -1): boolean => {
    const rect = page.getBoundingClientRect();
    return direction > 0 ? rect.bottom > window.innerHeight + EDGE : rect.top < -EDGE;
  };

  const move = (direction: 1 | -1): boolean => {
    const list = pages();
    const target = list[current(list) + direction];
    if (!target) return false;
    lockedUntil = performance.now() + MOVE_MS;
    target.scrollIntoView({ behavior: reduced() ? "auto" : "smooth", block: "start" });
    return true;
  };

  /** Handles one intent. Returns true when the browser's own scrolling should be stopped. */
  const navigate = (direction: 1 | -1): boolean => {
    const list = pages();
    const page = list[current(list)];
    if (page && hasMore(page, direction)) return false;
    if (performance.now() < lockedUntil) return true;
    return move(direction) || !!page;
  };

  const onWheel = (event: WheelEvent): void => {
    if (event.ctrlKey || Math.abs(event.deltaY) < MIN_WHEEL) return;
    const now = performance.now();
    const size = Math.abs(event.deltaY);
    // Momentum events shrink one after the other, so a clear jump in size is a new push.
    if (now - lastWheel > NEW_GESTURE_MS || (size > lastDelta * 2 && now >= lockedUntil)) {
      spent = false;
      gestureScrolled = false;
    }
    lastWheel = now;
    lastDelta = size;
    if (spent || now < lockedUntil) {
      event.preventDefault();
      return;
    }
    const direction = event.deltaY > 0 ? 1 : -1;
    const list = pages();
    const page = list[current(list)];
    if (page && hasMore(page, direction)) {
      gestureScrolled = true;
      return;
    }
    event.preventDefault();
    // The push that scrolled to the edge stops there. The next push moves on.
    if (gestureScrolled) return;
    spent = move(direction);
  };

  const onKeydown = (event: KeyboardEvent): void => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const target = event.target instanceof Element ? event.target : null;
    let direction: 1 | -1 | 0 = 0;
    if (event.key === "ArrowDown" || event.key === "PageDown") direction = 1;
    else if (event.key === "ArrowUp" || event.key === "PageUp") direction = -1;
    else if (event.key === " " && !target?.closest(INTERACTIVE))
      direction = event.shiftKey ? -1 : 1;
    if (direction === 0 || target?.closest("input, select, textarea, [contenteditable]")) return;
    if (navigate(direction)) event.preventDefault();
  };

  const onTouchStart = (event: TouchEvent): void => {
    touchIgnored = event.target instanceof Element && event.target.closest(IGNORE_TOUCH) !== null;
    if (touchIgnored) return;
    touchStartY = event.touches[0]?.clientY ?? 0;
    const list = pages();
    const page = list[current(list)];
    touchEdge = {
      up: !!page && !hasMore(page, -1),
      down: !!page && !hasMore(page, 1),
    };
  };

  /** Pages that fit the screen do not drag along with the finger: the swipe moves a whole page. */
  const onTouchMove = (event: TouchEvent): void => {
    const touch = event.touches[0];
    if (touchIgnored || !event.cancelable || !touch) return;
    const direction = touchStartY - touch.clientY > 0 ? 1 : -1;
    const list = pages();
    const page = list[current(list)];
    // A swipe that began inside a tall section only scrolls it, even if it reaches the edge.
    if (page && !hasMore(page, direction) && (direction > 0 ? touchEdge.down : touchEdge.up))
      event.preventDefault();
  };

  const onTouchEnd = (event: TouchEvent): void => {
    const touch = event.changedTouches[0];
    if (touchIgnored || !touch) return;
    const delta = touchStartY - touch.clientY;
    if (Math.abs(delta) < MIN_SWIPE || performance.now() < lockedUntil) return;
    const direction = delta > 0 ? 1 : -1;
    const list = pages();
    const page = list[current(list)];
    if (!page || hasMore(page, direction)) return;
    if (!(direction > 0 ? touchEdge.down : touchEdge.up)) return;
    const tall = page.getBoundingClientRect().height > window.innerHeight + EDGE;
    if (tall && Math.abs(delta) < MIN_SWIPE_TALL) return;
    move(direction);
  };

  window.addEventListener("wheel", onWheel, { passive: false });
  window.addEventListener("keydown", onKeydown);
  window.addEventListener("touchstart", onTouchStart, { passive: true });
  window.addEventListener("touchmove", onTouchMove, { passive: false });
  window.addEventListener("touchend", onTouchEnd, { passive: true });

  return () => {
    window.removeEventListener("wheel", onWheel);
    window.removeEventListener("keydown", onKeydown);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchmove", onTouchMove);
    window.removeEventListener("touchend", onTouchEnd);
  };
}
