// Terminal typing: code samples type themselves when scrolled
// into view; reduced motion gets the full text plus cursor.
import { reduced } from "./env.js";

export function initTerminal() {
  var pres = Array.prototype.slice.call(document.querySelectorAll("pre.type-me"));

  function addCursor(pre) {
    var cursor = document.createElement("span");
    cursor.className = "cursor";
    cursor.setAttribute("aria-hidden", "true");
    pre.appendChild(cursor);
  }

  function typePre(pre) {
    var walker = document.createTreeWalker(pre, NodeFilter.SHOW_TEXT);
    var nodes = [];
    var total = 0;
    var node;
    while ((node = walker.nextNode())) {
      nodes.push({ node: node, text: node.nodeValue, start: total });
      total += node.nodeValue.length;
      node.nodeValue = "";
    }
    addCursor(pre);
    /* Constant pace (~50 chars/sec) with a breath at each line end,
       so long lines read as naturally as short ones. */
    var fullText = nodes.map(function (e) { return e.text; }).join("");
    var times = [];
    var t = 0;
    for (var i = 0; i < fullText.length; i++) {
      t += 20;
      if (fullText[i] === "\n") t += 180;
      times.push(t);
    }
    var startTime = null;
    function frame(now) {
      if (startTime === null) startTime = now;
      var elapsed = now - startTime;
      var shown = 0;
      while (shown < total && times[shown] <= elapsed) shown++;
      nodes.forEach(function (entry) {
        var count = Math.max(0, Math.min(entry.text.length, shown - entry.start));
        if (entry.node.nodeValue.length !== count) {
          entry.node.nodeValue = entry.text.slice(0, count);
        }
      });
      if (shown < total) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  if (reduced || !("IntersectionObserver" in window)) {
    pres.forEach(addCursor);
  } else {
    var observer = new IntersectionObserver(function (entries) {
      entries.forEach(function (entry) {
        if (entry.isIntersecting) {
          observer.unobserve(entry.target);
          typePre(entry.target);
        }
      });
    }, { threshold: 0.3 });
    pres.forEach(function (pre) { observer.observe(pre); });
  }
}
