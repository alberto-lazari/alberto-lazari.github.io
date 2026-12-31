// Sticky nav: transparent over the hero, solid after it, with the
// active tab following scroll position.
export function initNav() {
  var nav = document.getElementById("nav");
  var hero = document.getElementById("top");
  function onScroll() {
    nav.classList.toggle("scrolled", window.scrollY > hero.offsetHeight - 72);
  }
  window.addEventListener("scroll", onScroll, { passive: true });
  window.addEventListener("resize", onScroll);
  onScroll();

  /* ---------- nav tabs: active section from scroll position ----------
     Recomputed from scratch on every scroll, so it can never stick:
     the active tab is the last section whose top has passed a line
     40% down the viewport (none while still over the hero). */
  var tabSections = ["about", "games", "technical", "personal"].map(function (id) {
    return {
      el: document.getElementById(id),
      link: document.querySelector('.tabs a[data-tab="' + id + '"]')
    };
  }).filter(function (s) { return s.el && s.link; });
  var tabTicking = false;
  function updateTabs() {
    tabTicking = false;
    var line = window.scrollY + window.innerHeight * 0.4;
    var active = null;
    tabSections.forEach(function (s) {
      if (s.el.getBoundingClientRect().top + window.scrollY <= line) active = s;
    });
    tabSections.forEach(function (s) {
      if (s === active) s.link.setAttribute("aria-current", "true");
      else s.link.removeAttribute("aria-current");
    });
  }
  function requestTabUpdate() {
    if (!tabTicking) {
      tabTicking = true;
      requestAnimationFrame(updateTabs);
    }
  }
  window.addEventListener("scroll", requestTabUpdate, { passive: true });
  window.addEventListener("resize", requestTabUpdate);
  updateTabs();
}
