/* shop/media.js — product imagery with a graceful placeholder.
 * Probes /shop/<base>.<ext> in order; the first that decodes is shown. Until a
 * photo exists, a woven 汉字 mark stands in — so the shop reads as designed
 * before a single photo is shot, and each image appears the moment it lands in
 * /public/shop/. Mirrors the homepage's setupPhotos() fallback pattern. */
// Probed in order; the loader stops at the first that decodes. No `.avif` assets
// exist yet, and leading with it made every product image fire a guaranteed 404
// before falling back to `.webp` — so `.webp` leads. Re-add 'avif' to the FRONT
// once avif files are actually shipped to /public/shop/.
const EXTS = ['webp', 'jpg', 'jpeg', 'png'];

export function fillMedia(box, base, mark, alt) {
  box.textContent = '';
  const ph = document.createElement('span');
  ph.className = 'ph-mark';
  ph.textContent = mark || '';
  box.appendChild(ph);
  if (!base) return;
  (function tryExt(i) {
    if (i >= EXTS.length) return;                 // none yet → the mark stands in
    const img = new Image();
    img.onload = () => { img.className = 'media-img'; img.alt = alt || ''; img.decoding = 'async';
      box.insertBefore(img, box.firstChild); };
    img.onerror = () => tryExt(i + 1);
    img.src = `/shop/${base}.${EXTS[i]}`;
  })(0);
}
