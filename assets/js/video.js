// Video loading and playback arbitration.
//
// Shared blob cache: carousel and card use the same loop file, but
// separate <video> elements would range-request it twice. Fetch
// each loop once, then point every element with that data-src at
// the same object URL. Object URLs live for the whole page. The
// Prism trailer stays a direct src so it can stream.
import { postersOnly } from "./env.js";

var blobCache = {};
function loadLoop(url) {
  if (!blobCache[url]) {
    blobCache[url] = fetch(url).then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.blob();
    }).then(function (blob) {
      var objectUrl = URL.createObjectURL(blob);
      document.querySelectorAll('video[data-src="' + url + '"]').forEach(function (v) {
        v.dataset.loaded = "1";
        v.preload = "auto";
        if (!v.src) { v.src = objectUrl; v.load(); }
      });
      return objectUrl;
    }).catch(function () {
      /* Fall back to a direct src; a later call may retry. */
      delete blobCache[url];
      document.querySelectorAll('video[data-src="' + url + '"]').forEach(function (v) {
        delete v.dataset.loaded;
      });
      throw new Error("loop fetch failed");
    });
  }
  return blobCache[url];
}
export function ensureLoaded(video, force) {
  if (!video || (postersOnly && !force) || !video.dataset.src || video.dataset.loaded) return;
  video.dataset.loaded = "1";
  if (video.dataset.kind === "trailer" || !window.fetch || !window.URL || !URL.createObjectURL) {
    video.preload = "auto";
    video.src = video.dataset.src;
    video.load();
    return;
  }
  loadLoop(video.dataset.src).catch(function () {
    if (!video.src) {
      video.dataset.loaded = "1";
      video.preload = "auto";
      video.src = video.dataset.src;
      video.load();
    }
  });
}
export function pauseVideo(video) {
  if (!video) return;
  delete video.dataset.wantPlay;
  if (!video.paused) video.pause();
}
/* One video at a time on the whole page: starting one pauses the rest. */
function pauseOthers(video) {
  document.querySelectorAll("video").forEach(function (v) {
    if (v !== video) pauseVideo(v);
  });
}
export function playVideo(video, force) {
  if (!video || (postersOnly && !force)) return;
  pauseOthers(video);
  video.dataset.wantPlay = "1";
  ensureLoaded(video, force);
  if (!video.src) {
    /* Loop still fetching into the blob cache: play once it lands,
       unless something else has taken over by then. */
    return loadLoop(video.dataset.src).then(function () {
      if (video.dataset.wantPlay) return video.play();
    }).catch(function () {
      if (video.dataset.wantPlay && video.src) return video.play();
    });
  }
  var p = video.play();
  if (p) p.catch(function () {});
  return p;
}
