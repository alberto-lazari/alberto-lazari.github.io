// 16:9 trailer hero: banner first, loop fades in once it can play.
// Auto-advances, arrows/swipe/keys change slide, tap goes to the
// game's card. Reports visibility so card loops can take over.
import { reduced } from "./env.js";
import { ensureLoaded, pauseVideo, playVideo } from "./video.js";

export function initCarousel({ onVisibilityChange }) {
  var hero = document.getElementById("top");
  var DURATION = 2600;
  var slides = Array.prototype.slice.call(document.querySelectorAll(".slide"));
  var caption = document.getElementById("hero-caption");
  var titleEl = document.getElementById("hero-title");
  var subEl = document.getElementById("hero-sub");
  var current = 0;
  var paused = false;
  var heroVisible = true;
  var timer = null;

  slides.forEach(function (slide) {
    var video = slide.querySelector("video");
    video.addEventListener("canplay", function () {
      video.classList.add("ready");
      if (slide.classList.contains("active") && heroVisible && !document.hidden) {
        playVideo(video);
      }
    });
  });

  function show(i) {
    current = (i + slides.length) % slides.length;
    slides.forEach(function (slide, j) {
      var video = slide.querySelector("video");
      slide.classList.toggle("active", j === current);
      if (j !== current && video) pauseVideo(video);
    });
    /* Load only this slide and preload the next; the rest wait. */
    ensureLoaded(slides[current].querySelector("video"));
    ensureLoaded(slides[(current + 1) % slides.length].querySelector("video"));
    if (heroVisible && !document.hidden) {
      playVideo(slides[current].querySelector("video"));
    }
    var s = slides[current];
    titleEl.textContent = s.getAttribute("data-title");
    document.getElementById("view-project").setAttribute("href", "#" + s.getAttribute("data-target"));
    subEl.textContent = s.getAttribute("data-sub");
    caption.classList.remove("pop");
    void caption.offsetWidth;
    caption.classList.add("pop");
    restart();
  }

  function restart() {
    if (timer) clearTimeout(timer);
    if (reduced) return;
    timer = setTimeout(function () {
      if (!paused && heroVisible && !document.hidden) show(current + 1);
      else restart();
    }, DURATION);
  }

  document.getElementById("prev").addEventListener("click", function () { show(current - 1); });
  document.getElementById("next").addEventListener("click", function () { show(current + 1); });
  hero.addEventListener("mouseenter", function () { paused = true; });
  hero.addEventListener("mouseleave", function () { paused = false; });
  hero.addEventListener("focusin", function () { paused = true; });
  hero.addEventListener("focusout", function () { paused = false; });

  var touchX = null;
  var swipedAt = 0;
  hero.addEventListener("touchstart", function (e) {
    touchX = e.changedTouches[0].clientX;
  }, { passive: true });
  hero.addEventListener("touchend", function (e) {
    if (touchX === null) return;
    var dx = e.changedTouches[0].clientX - touchX;
    touchX = null;
    if (Math.abs(dx) > 48) {
      swipedAt = Date.now();
      show(current + (dx < 0 ? 1 : -1));
    }
  }, { passive: true });

  /* Tapping the slide goes to that game's box; arrows/swipe only change slides. */
  function goToCurrentProject() {
    var target = document.getElementById(slides[current].getAttribute("data-target"));
    if (!target) return;
    target.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
    target.classList.add("flash");
    setTimeout(function () { target.classList.remove("flash"); }, 1600);
  }
  document.getElementById("view-project").addEventListener("click", function (e) {
    e.preventDefault();
    goToCurrentProject();
  });
  hero.addEventListener("click", function (e) {
    if (e.target.closest("button, a")) return;
    if (Date.now() - swipedAt < 400) return;
    goToCurrentProject();
  });
  hero.addEventListener("keydown", function (e) {
    if (e.target.closest("button, a")) return;
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      goToCurrentProject();
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      show(current + 1);
    } else if (e.key === "ArrowLeft") {
      e.preventDefault();
      show(current - 1);
    }
  });

  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        heroVisible = entry.isIntersecting;
        var video = slides[current].querySelector("video");
        if (heroVisible && !document.hidden) playVideo(video);
        else if (video) pauseVideo(video);
        /* Carousel in view wins over card loops; out of view, the
           most visible loop may start. */
        onVisibilityChange();
      });
    }, { threshold: 0.15 }).observe(hero);
  }
  return {
    show,
    isVisible: () => heroVisible,
    currentVideo: () => slides[current].querySelector("video"),
    playCurrent: () => playVideo(slides[current].querySelector("video")),
    pauseCurrent: () => pauseVideo(slides[current].querySelector("video")),
  };
}
