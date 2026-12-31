// Environment flags shared by every module: reduced motion and
// connection quality decide whether any video bytes load at all.
export const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const conn = navigator.connection || {};
/* Bad connection or reduced motion: banners only, no video bytes. */
export const postersOnly = reduced || !!conn.saveData ||
  /(^|-)2g$/.test(conn.effectiveType || "");
if (postersOnly) document.body.classList.add("posters-only");
