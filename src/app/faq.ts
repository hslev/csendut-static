import { COMPACT_MAX } from "@shared/breakpoints";

/**
 * Turns each question of the FAQ into a button that opens and closes its answer. On a large window
 * the answers start open, so the section reads at a glance, and on a small one they start closed,
 * so the long single column is only as tall as the visitor makes it. Crossing between the two
 * sizes puts every answer back to that size's start. Without this, the page shows every answer.
 */
export function startFaq(): void {
  const section = document.querySelector<HTMLElement>(".faq");
  if (!section) return;
  const small = window.matchMedia(`(max-width: ${COMPACT_MAX}px)`);

  const items = Array.from(section.querySelectorAll<HTMLElement>(".faq-item"));
  const set = (item: HTMLElement, open: boolean): void => {
    item.dataset.state = open ? "open" : "closed";
    item.querySelector("button")?.setAttribute("aria-expanded", String(open));
    const answer = item.querySelector<HTMLElement>(".faq-a");
    // A folded answer takes no focus and is not read out.
    if (answer) answer.inert = !open;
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
    button.addEventListener("click", () => set(item, item.dataset.state !== "open"));
  }

  const reset = (): void => {
    for (const item of items) set(item, !small.matches);
  };
  reset();
  section.dataset.enhanced = "";
  small.addEventListener("change", reset);
}
