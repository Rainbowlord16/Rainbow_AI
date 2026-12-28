/* Small, forgiving home-screen feature finder. Uses the real sidebar controls as destinations. */
(() => {
  "use strict";
  const boot = () => {
    const input = document.getElementById("welcomeNavigatorInput");
    const panel = document.getElementById("welcomeNavigatorResults");
    const nav = document.querySelector(".sidebar-modules");
    if (!input || !panel || !nav || input.dataset.ready === "1") return;
    input.dataset.ready = "1";
    const entries = Array.from(nav.querySelectorAll("button, a")).map(el => ({
      el,
      label: (el.innerText || el.getAttribute("aria-label") || el.title || "").replace(/\s+/g, " ").trim(),
      hint: el.title || ""
    })).filter(x => x.label);
    const close = () => { panel.hidden = true; panel.replaceChildren(); };
    const open = item => {
      close();
      if (item.el.tagName === "A" && item.el.href) { item.el.click(); return; }
      item.el.click();
    };
    const render = () => {
      const q = input.value.trim().toLowerCase();
      panel.replaceChildren();
      if (!q) { close(); return; }
      const matches = entries.filter(x => (x.label + " " + x.hint).toLowerCase().includes(q)).slice(0, 6);
      if (!matches.length) {
        const empty = document.createElement("div");
        empty.className = "welcome-navigator-empty";
        empty.textContent = "No matching destination. Try “projects”, “calculator”, or “study”.";
        panel.append(empty);
      } else {
        matches.forEach(item => {
          const button = document.createElement("button");
          button.type = "button";
          button.className = "welcome-navigator-result";
          button.setAttribute("role", "option");
          button.textContent = item.label;
          button.addEventListener("click", () => open(item));
          panel.append(button);
        });
      }
      panel.hidden = false;
    };
    input.addEventListener("input", render);
    input.addEventListener("keydown", event => {
      if (event.key === "Escape") { close(); input.blur(); }
      if (event.key === "Enter" && !panel.hidden) {
        const first = panel.querySelector(".welcome-navigator-result");
        if (first) first.click();
      }
      if (event.key === "ArrowDown" && !panel.hidden) {
        const first = panel.querySelector(".welcome-navigator-result");
        if (first) { event.preventDefault(); first.focus(); }
      }
    });
    document.addEventListener("pointerdown", event => {
      if (!event.target.closest(".welcome-navigator")) close();
    });
  };
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot, { once: true });
  else boot();
})();