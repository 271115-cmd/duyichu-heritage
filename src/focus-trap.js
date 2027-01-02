/* ── shared focus trap for overlays + drawers ──────────────────────────────
   Keeps Tab inside the open dialog and returns focus to whatever opened it, so
   keyboard users aren't dropped behind the overlay (WCAG 2.4.3 / 2.1.2). Only
   one trap is active at a time — the site never stacks two modals — so a single
   module-level handler is enough for every overlay that imports this. */
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
let trapHandler = null, trapReturn = null;

export function trapFocus(container, returnTo) {
  releaseTrap();                                  // only one trap active at a time
  trapReturn = returnTo || document.activeElement;
  const first = container.querySelector(FOCUSABLE);
  if (first) first.focus();
  trapHandler = (e) => {
    if (e.key !== 'Tab') return;
    const f = [...container.querySelectorAll(FOCUSABLE)].filter(el =>
      !el.closest('[inert], [hidden]') && el.getClientRects().length && getComputedStyle(el).visibility === 'visible');
    if (!f.length) return;
    const a = f[0], z = f[f.length - 1];
    if (e.shiftKey && document.activeElement === a) { e.preventDefault(); z.focus(); }
    else if (!e.shiftKey && document.activeElement === z) { e.preventDefault(); a.focus(); }
  };
  document.addEventListener('keydown', trapHandler, true);
}

export function releaseTrap() {
  if (!trapHandler) return;
  document.removeEventListener('keydown', trapHandler, true);
  trapHandler = null;
  const ret = trapReturn; trapReturn = null;
  if (ret && typeof ret.focus === 'function') { try { ret.focus(); } catch (e) { /* gone */ } }
}
