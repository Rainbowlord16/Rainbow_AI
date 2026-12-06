/* Touch compatibility for Rainbow AI on tablets and mobile browsers.
   Some embedded Chromium/WebView combinations focus form fields but fail to
   synthesize click events consistently for non-form controls. This preserves
   normal desktop clicks and forwards a completed tap to its intended control. */
(() => {
  if (!("ontouchstart" in window) && !navigator.maxTouchPoints) return;

  let lastTouchAt = 0;
  document.addEventListener("touchend", (event) => {
    if (event.defaultPrevented || event.changedTouches.length !== 1) return;
    const touch = event.changedTouches[0];
    const target = document.elementFromPoint(touch.clientX, touch.clientY);
    const control = target?.closest?.(
      'button, a[href], [role="button"], [role="tab"], [role="menuitem"], summary, label'
    );
    if (!control || control.matches(":disabled, [aria-disabled='true']")) return;
    if (control.closest("[inert], [aria-hidden='true']")) return;

    // Let native interactions handle editable controls and file inputs.
    if (control.matches("label") && !control.htmlFor) return;
    if (control.matches("a[href^='javascript:']")) return;

    lastTouchAt = Date.now();
    event.preventDefault();
    control.click();
  }, { capture: true, passive: false });

  // Suppress only the synthetic mouse click generated immediately after a
  // touch that was already forwarded above.
  document.addEventListener("click", (event) => {
    if (Date.now() - lastTouchAt > 650) return;
    if (event.detail === 0) return; // Keyboard / assistive-technology activation.
    event.preventDefault();
    event.stopImmediatePropagation();
    lastTouchAt = 0;
  }, true);
})();