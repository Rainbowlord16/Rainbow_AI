
(() => {
  "use strict";
  const roles = [
    ["numbered-list|ordered list","numbered-list"],["bullet|unordered list","bullet-list"],
    ["history|recent","history"],["folder|files|workspace","folder"],
    ["search|find","search"],["send|submit","send"],["add|new chat|create","add"],
    ["check|done|complete","check"],["refresh|reload","refresh"],["download|export","download"],
    ["message|chat","message"],["close|dismiss|cancel","close"],["play|start","play"],
    ["trash|delete|remove","trash"],["copy|duplicate","copy"],["edit|pencil","edit"],
    ["lock","lock"],["unlock","unlock"],["calendar|date","calendar"],["clock|time","clock"],
    ["code|terminal","code"],["chart|graph|analytics","chart"],["pin|location","pin"],
    ["image|photo|picture|attach","image"],["globe|web|internet","globe"],
    ["menu|navigation|sidebar|collapse","sidebar"],["filter","filter"],["eye|visibility","eye"],
    ["link|share","link"],["stop","stop"],["pause","pause"],["alert|warning|notification","alert"],
    ["brain|learn|study","brain"],["shield|privacy|security","shield"],
    ["bell","bell"],["gear|settings|configuration","gears"],["sparkle|magic|rainbow|ai","sparkle"],
    ["book|guide|help","book"],["voice|microphone|audio","voice"],["format|bold|italic|underline","format"],
    ["table|grid","table"],["quote","quote"],["project","project"],["prompt","prompt"],
    ["agent","agent"],["canvas","canvas"],["database","database"],["workflow","workflow"],
    ["home","home"],["palette|theme|color","palette"],["text|write|document","text"]
  ];
  function bind(root=document) {
    const icons = [];
    if (root instanceof Element && root.matches("svg")) icons.push(root);
    if (root.querySelectorAll) icons.push(...root.querySelectorAll("svg"));
    for (const svg of icons) {
      if (svg.dataset.rwMotionReady === "1" || svg.closest(".brand-logo-dark,.brand-logo-light,.welcome-logo-image")) continue;
      const host = svg.closest("button,a,[role='button'],label");
      const context = [
        svg.getAttribute("aria-label"), svg.getAttribute("title"),
        host?.getAttribute("aria-label"), host?.getAttribute("title"),
        host?.dataset?.iconMotion, host?.textContent
      ].filter(Boolean).join(" ").toLowerCase();
      const match = roles.find(([pattern]) => new RegExp(pattern).test(context));
      svg.dataset.rwMotion = match ? match[1] : "generic";
      svg.dataset.rwMotionReady = "1";
      const parts = svg.querySelectorAll("path,rect,circle,ellipse,line,polyline,polygon");
      parts.forEach((part,index) => {
        part.dataset.rwPart = part.dataset.rwPart || "part";
        part.style.setProperty("--rw-key-index", String(index));
      });
    }
  }
  bind();
  if ("MutationObserver" in window && document.body) {
    const observer = new MutationObserver(records => {
      for (const record of records) for (const node of record.addedNodes) if (node instanceof Element) bind(node);
    });
    observer.observe(document.body,{childList:true,subtree:true});
  }
})();
