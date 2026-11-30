import { bootstrap } from "@app/bootstrap";
import { bootstrapDust } from "@app/bootstrap-dust";
import { startFaq } from "@app/faq";
import { startOccasions } from "@app/occasions";

/**
 * Client entry point and composition root. Everything else is wired inside `app/`. The main page
 * has the 3D stage; quiet pages have only the dust canvas and never load three.js.
 */
const stage = document.getElementById("stage");
const dust = document.getElementById("dust");
const sectionIds = Array.from(document.querySelectorAll<HTMLElement>(".page section[id]")).map(
  (el) => el.id,
);

startFaq();
startOccasions();

if (stage instanceof HTMLCanvasElement) {
  void bootstrap({ canvas: stage, sectionIds });
} else if (dust instanceof HTMLCanvasElement) {
  bootstrapDust(dust);
}
