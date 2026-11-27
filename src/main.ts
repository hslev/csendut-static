import { bootstrap } from "@app/bootstrap";

/** Client entry point and composition root. Everything else is wired inside `app/`. */
const canvas = document.getElementById("stage");
const sectionIds = Array.from(document.querySelectorAll<HTMLElement>(".page section[id]")).map(
  (el) => el.id,
);

if (canvas instanceof HTMLCanvasElement) {
  void bootstrap({ canvas, sectionIds });
}
