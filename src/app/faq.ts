import { COMPACT_MAX } from "@shared/breakpoints";

/**
 * Turns each question of the FAQ into a button that opens and closes its answer, and the whole box
 * answers a press, so an open answer can be closed by pressing anywhere on it (a link, or the
 * contact line that can be selected, keeps its own press). On a large window the answers start
 * open, so the section reads at a glance, and on a small one they start closed, so the long single
 * column is only as tall as the visitor makes it. Crossing between the two sizes puts every answer
 * back to that size's start. Without this, the page shows every answer.
 */
export function startFaq(): void {
  const section = document.querySelector<HTMLElement>(".faq");
  if (!section) return;
  const small = window.matchMedia(`(max-width: ${COMPACT_MAX}px)`);

  const items = Array.from(section.querySelectorAll<HTMLElement>(".faq-item"));
  const heading = section.firstElementChild as HTMLElement | null;

  const set = (item: HTMLElement, open: boolean): void => {
    item.dataset.state = open ? "open" : "closed";
    item.querySelector("button")?.setAttribute("aria-expanded", String(open));
    const answer = item.querySelector<HTMLElement>(".faq-a");
    // A folded answer takes no focus and is not read out.
    if (answer) answer.inert = !open;
  };

  /**
   * The section centres its content on the screen, so every fold would slide the whole block, the
   * question that was just pressed included. Once the visitor starts folding, the block is held
   * where it stands and only grows or shrinks below. A change of width lets it settle again.
   */
  let pinnedWidth = 0;
  const pin = (): void => {
    if (pinnedWidth || !heading) return;
    const top = heading.getBoundingClientRect().top - section.getBoundingClientRect().top;
    section.style.paddingTop = `${Math.round(top)}px`;
    section.dataset.pinned = "";
    pinnedWidth = window.innerWidth;
  };
  const unpin = (): void => {
    if (!pinnedWidth) return;
    section.style.removeProperty("padding-top");
    delete section.dataset.pinned;
    pinnedWidth = 0;
  };
  window.addEventListener("resize", () => {
    if (pinnedWidth && window.innerWidth !== pinnedWidth) unpin();
  });

  const toggle = (item: HTMLElement): void => {
    pin();
    set(item, item.dataset.state !== "open");
  };

  for (const [index, item] of items.entries()) {
    const question = item.querySelector("dt");
    const answer = item.querySelector<HTMLElement>("dd");
    if (!question || !answer) continue;
    answer.id ||= `${section.id}-answer-${index}`;
    const button = document.createElement("button");
    button.type = "button";
    button.className = "faq-q";
    button.setAttribute("aria-controls", answer.id);
    button.append(...question.childNodes);
    question.append(button);
    // The press of the button reaches the box too, so the box alone does the folding.
    item.addEventListener("click", (event) => {
      if (event.target instanceof Element && event.target.closest("a, .faq-contact")) return;
      // A drag that selected some words is not a press.
      if (window.getSelection()?.toString()) return;
      toggle(item);
    });
  }

  const reset = (): void => {
    unpin();
    for (const item of items) set(item, !small.matches);
  };
  reset();
  section.dataset.enhanced = "";
  small.addEventListener("change", reset);
}
