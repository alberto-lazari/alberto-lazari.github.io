// Game cards: loops autoplay in view, one at a time. The most
// visible loop wins (at least 30% on screen); the hero carousel
// wins over every card while it is in view, and a playing trailer
// wins too. The Project Prism trailer is not a loop and stays
// manual. Reduced motion / Save-Data / 2g: posters only, tap to
// play. Tapping a loop pauses it until it leaves and re-enters
// the viewport, or is tapped again.
import { postersOnly } from "./env.js";
import { ensureLoaded, pauseVideo, playVideo } from "./video.js";

export function initCards({ isHeroVisible }) {
  var cardVideos = Array.prototype.slice.call(document.querySelectorAll("video.card-video"));
  var loopVideos = cardVideos.filter(function (v) { return v.dataset.kind !== "trailer"; });
  var trailerVideo = cardVideos.filter(function (v) { return v.dataset.kind === "trailer"; })[0] || null;
  var loopRatio = new Map();
  var pickTimer = null;

  function syncToggle(video) {
    var media = video.closest(".media");
    var toggle = media && media.querySelector(".play-toggle");
    if (!toggle || !toggle.dataset.playLabel) return;
    var playing = !video.paused && !video.ended;
    toggle.setAttribute("aria-label",
      playing ? toggle.dataset.playLabel.replace("Play", "Pause") : toggle.dataset.playLabel);
    if (video.dataset.kind !== "trailer") {
      var icon = toggle.querySelector(".play-icon");
      icon.textContent = playing ? "\u275A\u275A" : "\u25B6";
      icon.classList.toggle("pause-glyph", playing);
    }
  }

  function stopCard(video) {
    var media = video.closest(".media");
    if (media) media.classList.remove("playing");
    pauseVideo(video);
    if (video.dataset.kind === "trailer") video.removeAttribute("controls");
    syncToggle(video);
  }

  function startLoop(video) {
    var media = video.closest(".media");
    media.classList.remove("manual-paused");
    media.classList.add("playing");
    ensureLoaded(video);
    var p = playVideo(video);
    if (p) p.catch(function () { stopCard(video); });
    syncToggle(video);
  }

  function pickLoopNow() {
    pickTimer = null;
    if (postersOnly || document.hidden) return;
    var chosen = null;
    var best = 0;
    if (!isHeroVisible() && !(trailerVideo && !trailerVideo.paused)) {
      loopVideos.forEach(function (v) {
        var ratio = loopRatio.get(v) || 0;
        if (ratio >= 0.3 && !v.dataset.manualPause && ratio > best) {
          best = ratio;
          chosen = v;
        }
      });
    }
    loopVideos.forEach(function (v) { if (v !== chosen) stopCard(v); });
    if (chosen && chosen.paused) startLoop(chosen);
  }

  /* Debounced, so a fast scroll past several cards loads none of
     the ones it merely passes. */
  function pickLoop() {
    if (pickTimer) clearTimeout(pickTimer);
    pickTimer = setTimeout(pickLoopNow, 120);
  }

  cardVideos.forEach(function (video) {
    var media = video.closest(".media");
    var toggle = media.querySelector(".play-toggle");
    toggle.dataset.playLabel = toggle.getAttribute("aria-label");
    if (video.dataset.kind !== "trailer") video.muted = true;
    toggle.addEventListener("click", function () {
      if (pickTimer) { clearTimeout(pickTimer); pickTimer = null; }
      if (media.classList.contains("playing")) {
        stopCard(video);
        if (video.dataset.kind !== "trailer") {
          video.dataset.manualPause = "1";
          media.classList.add("manual-paused");
        } else {
          pickLoop();
        }
        return;
      }
      delete video.dataset.manualPause;
      media.classList.remove("manual-paused");
      /* An explicit tap plays even on Save-Data / reduced motion. */
      ensureLoaded(video, true);
      media.classList.add("playing");
      if (video.dataset.kind === "trailer") video.setAttribute("controls", "");
      var p = playVideo(video, true);
      if (p) p.catch(function () { stopCard(video); });
      syncToggle(video);
    });
    video.addEventListener("play", function () {
      media.classList.add("playing");
      syncToggle(video);
    });
    /* Native trailer pause keeps its controls; loops return to poster. */
    video.addEventListener("pause", function () {
      if (video.dataset.kind !== "trailer") media.classList.remove("playing");
      syncToggle(video);
    });
    video.addEventListener("ended", function () {
      stopCard(video);
      pickLoop();
    });
  });

  if ("IntersectionObserver" in window) {
    var cardObserver = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        var video = entry.target;
        if (video.dataset.kind === "trailer") {
          if (!entry.isIntersecting) stopCard(video);
          return;
        }
        loopRatio.set(video, entry.intersectionRatio);
        if (!entry.isIntersecting) {
          delete video.dataset.manualPause;
          video.closest(".media").classList.remove("manual-paused");
          stopCard(video);
        }
      });
      pickLoop();
    }, { threshold: [0, 0.3, 0.5, 0.75, 1] });
    cardVideos.forEach(function (v) { cardObserver.observe(v); });
  }
  return {
    pickLoop,
    stopAll: () => loopVideos.forEach((v) => stopCard(v)),
  };
}
