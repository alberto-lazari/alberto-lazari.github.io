// Entry point: wire the modules together. Carousel and cards
// arbitrate through callbacks so neither imports the other.
import { initNav } from "./nav.js";
import { initCarousel } from "./carousel.js";
import { initCards } from "./cards.js";
import { initTerminal } from "./terminal.js";

initNav();

let cards = null;
const carousel = initCarousel({
  onVisibilityChange: () => cards && cards.pickLoop(),
});
cards = initCards({ isHeroVisible: () => carousel.isVisible() });

document.addEventListener("visibilitychange", function () {
  if (document.hidden) {
    carousel.pauseCurrent();
    cards.stopAll();
  } else if (carousel.isVisible()) carousel.playCurrent();
  else cards.pickLoop();
});

carousel.show(0);
initTerminal();
