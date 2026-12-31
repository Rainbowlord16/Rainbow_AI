(() => {
  "use strict";
  const mobileQuery = window.matchMedia("(max-width: 1024px)");
  const icons = {
    chat: '<path d="M20 11.5a7.5 7.5 0 0 1-7.5 7.5H5l-2 2v-9.5A7.5 7.5 0 0 1 10.5 4h2A7.5 7.5 0 0 1 20 11.5Z"/><path d="M7 10h8M7 14h5"/>',
    history: '<path d="M3 12a9 9 0 1 0 2.6-6.4L3 8"/><path d="M3 3v5h5M12 7v5l3 2"/>',
    tools: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="m19.4 15 .1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2v.2a2 2 0 1 1-4 0V19a1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 12.1H2.8a2 2 0 1 1 0-4H3a1.7 1.7 0 0 0 1.2-2.9l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 9.9 1.2V1a2 2 0 1 1 4 0v.2a1.7 1.7 0 0 0 2.9 1.2l.1-.1a2 2 0 1 1 2.8 2.8l.1.1A1.7 1.7 0 0 0 20.9 8h.2a2 2 0 1 1 0 4h-.2a1.7 1.7 0 0 0-1.5 3Z"/>',

  };
  icons.update = '<path d="M20 7v5h-5M4 17v-5h5"/><path d="M5.6 9A7 7 0 0 1 18 6.5L20 12M18.4 15A7 7 0 0 1 6 17.5L4 12"/>';
  function setActiveButton(button) {
    document.querySelectorAll(".rw-mobile-tabbar button[data-section]").forEach(item => {
      const active = item === button;
      if (active) item.setAttribute("aria-current", "page");
      else item.removeAttribute("aria-current");
      item.tabIndex = active ? 0 : -1;
    });
  }
  function setRovingTabStop(button) {
    document.querySelectorAll(".rw-mobile-tabbar button[data-section]").forEach(item => {
      item.tabIndex = item === button ? 0 : -1;
    });
  }
  function installIOSDockMotion(nav) {
    if (window.RainbowPlatform?.os !== "ios" || nav.dataset.rwIOSMotion === "true") return;
    nav.dataset.rwIOSMotion = "true";
    let lastTop = 0;
    const setHidden = hidden => { nav.dataset.rwDockHidden = hidden ? "true" : "false"; };
    const scroller = document.getElementById("chatScrollContainer");
    setHidden(false);
    scroller?.addEventListener("scroll", () => {
      const currentTop = Math.max(0, scroller.scrollTop || 0);
      if (currentTop < 28) setHidden(false);
      else if (currentTop - lastTop > 5) setHidden(true);
      else if (lastTop - currentTop > 5) setHidden(false);
      lastTop = currentTop;
    }, { passive: true });
    const syncKeyboard = () => {
      const active = document.activeElement;
      const editing = Boolean(active && /^(INPUT|TEXTAREA)$/.test(active.tagName));
      const viewport = window.visualViewport;
      const keyboardOpen = Boolean(editing && viewport && viewport.height < window.innerHeight * 0.78);
      nav.dataset.rwKeyboardOpen = keyboardOpen ? "true" : "false";
      if (keyboardOpen) setHidden(true);
      else if (!editing) setHidden(false);
    };
    window.visualViewport?.addEventListener("resize", syncKeyboard);
    document.addEventListener("focusin", syncKeyboard);
    document.addEventListener("focusout", syncKeyboard);
    nav.addEventListener("pointerdown", () => setHidden(false), { passive: true });
  }
  function activate(action, button) {
    setActiveButton(button);
    const click = selector => document.querySelector(selector)?.click();
    const sidebar = document.getElementById("sidebar");
    const shell = document.getElementById("appShell");
    if (action === "chat") {
      if (typeof window.RainbowAppRuntime?.closeMobileSidebar === "function") {
        window.RainbowAppRuntime.closeMobileSidebar();
      } else {
        sidebar?.classList.remove("open");
        shell?.classList.remove("mobile-sidebar-open");
        document.getElementById("sidebarBackdrop")?.classList.remove("visible");
        document.body.classList.remove("mobile-nav-open");
      }
      document.getElementById("chatScrollContainer")?.scrollTo({ top: 0, behavior: "smooth" });
      document.getElementById("composerInput")?.focus({ preventScroll: true });
    } else if (action === "history") {
      click("#mobileMenuBtn");
      requestAnimationFrame(() => document.getElementById("chatHistoryList")?.scrollIntoView({ block: "nearest", behavior: "smooth" }));
    } else if (action === "tools") {
      click("#rainbowHubSidebarBtn");
    } else if (action === "settings") {
      click("#openSettingsBtn");
    } else if (action === "update") {
      click("#checkAppUpdateBtn");
    }
  }
  function mount() {
    let nav = document.querySelector(".rw-mobile-tabbar");
    if (!nav) {
      nav = document.createElement("nav");
      nav.className = "rw-mobile-tabbar";
      nav.setAttribute("aria-label", "Main navigation");
      nav.innerHTML = [
        ["chat", "Chat"], ["history", "History"], ["tools", "Tools"], ["settings", "Settings"], ["update", "Update"]
      ].map(([key, label]) => '<button type="button" data-section="' + key + '"' + (key === "chat" ? ' aria-current="page" tabindex="0"' : ' tabindex="-1"') + ' aria-label="' + label + '"><svg viewBox="0 0 24 24" aria-hidden="true">' + icons[key] + '</svg><span>' + label + '</span></button>').join("");
      document.body.appendChild(nav);
    }
    const navButtons = Array.from(nav.querySelectorAll("button[data-section]"));
    if (!nav.querySelector("button[aria-current='page']")) {
      const chatButton = nav.querySelector("button[data-section='chat']") || navButtons[0];
      chatButton?.setAttribute("aria-current", "page");
    }
    const currentButton = nav.querySelector("button[aria-current='page']");
    navButtons.forEach(button => { button.tabIndex = button === currentButton ? 0 : -1; });
    installIOSDockMotion(nav);
    if (nav.dataset.rwBound === "true") return;
    nav.dataset.rwBound = "true";
    nav.addEventListener("click", event => {
      const button = event.target.closest("button[data-section]");
      if (button) activate(button.dataset.section, button);
    });
    nav.addEventListener("keydown", event => {
      const buttons = Array.from(nav.querySelectorAll("button[data-section]"));
      const current = buttons.indexOf(document.activeElement);
      if (current < 0) return;
      let next = current;
      if (event.key === "ArrowRight" || event.key === "ArrowDown") next = (current + 1) % buttons.length;
      else if (event.key === "ArrowLeft" || event.key === "ArrowUp") next = (current - 1 + buttons.length) % buttons.length;
      else if (event.key === "Home") next = 0;
      else if (event.key === "End") next = buttons.length - 1;
      else return;
      event.preventDefault();
      buttons[next].focus();
      setRovingTabStop(buttons[next]);
    });
  }
  function sync() {
    // Keep the static navigation node mounted at every width. The stylesheet hides it on desktop;
    // removing it here caused a race when viewport width changed or the page restored from cache.
    mount();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", sync, { once: true });
  else sync();
  mobileQuery.addEventListener?.("change", sync);
})();