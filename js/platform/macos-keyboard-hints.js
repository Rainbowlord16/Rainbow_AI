/* macOS-only keyboard hint localization.
 * The shared shortcut handler already accepts Command; this aligns visible
 * labels and tooltips with the macOS convention without changing key actions.
 */
(() => {
  "use strict";
  if (window.RainbowPlatform?.os !== "macos") return;

  document.querySelectorAll("[title], [placeholder]").forEach(element => {
    for (const attribute of ["title", "placeholder"]) {
      const value = element.getAttribute(attribute);
      if (value && /Ctrl\+/.test(value)) {
        element.setAttribute(attribute, value.replace(/Ctrl\+/g, "⌘"));
      }
    }
  });

  document.querySelectorAll("kbd, .kbd-badge").forEach(element => {
    const value = element.textContent || "";
    if (/Ctrl\+/.test(value)) element.textContent = value.replace(/Ctrl\+/g, "⌘");
  });

  const newChat = document.getElementById("newChatBtn");
  if (newChat) newChat.title = "Start a new conversation (⌘K)";
  const newChatHint = newChat?.querySelector(".kbd-badge");
  if (newChatHint) newChatHint.textContent = "⌘K";
})();
