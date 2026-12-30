/* RAINBOW_SEMANTIC_SVG_MOTION_V2 — every SVG, including nested SVGs and inner geometry, gets semantic motion. */
(function(){
"use strict";
const classify=svg=>{
 const host=svg.closest("button,[role='button'],a,label")||svg.parentElement;
 const words=[svg.id,svg.getAttribute("aria-label"),svg.getAttribute("class"),svg.getAttribute("data-icon"),svg.getAttribute("data-rw-icon"),svg.getAttribute("title"),host?.getAttribute("aria-label"),host?.getAttribute("title"),host?.getAttribute("data-tooltip"),host?.textContent].filter(Boolean).join(" ").toLowerCase();
 const label=(host?.getAttribute("aria-label")||host?.getAttribute("title")||host?.getAttribute("data-tooltip")||svg.getAttribute("aria-label")||svg.getAttribute("title")||host?.textContent||"").trim().toLowerCase();
 // Formatting controls are checked before broad "text/edit" matches.
 if(/^aa$/.test(label)||/\b(font|formatting|text format|typography)\b/.test(words))return "format";
 if(/\b(bold|font weight|strong)\b/.test(words))return "bold";
 if(/\b(italic|italics)\b/.test(words))return "italic";
 if(/\b(underline|underlined)\b/.test(words))return "underline";
 if(/\b(strikethrough|strike through|strikeout)\b/.test(words))return "strike";
 if(/\b(bulleted list|bullet list|unordered list)\b/.test(words))return "bullet-list";
 if(/\b(numbered list|ordered list)\b/.test(words))return "numbered-list";
 if(/\b(table|insert table)\b/.test(words))return "table";
 if(/\b(block quote|blockquote|quote)\b/.test(words))return "quote";
 if(/\b(align left|align center|align right|text alignment|alignment)\b/.test(words))return "align";
 if(/\b(indent|outdent)\b/.test(words))return "indent";
 if(/\b(clear formatting|remove formatting)\b/.test(words))return "clear-format";
 if(/\b(heading|header style)\b/.test(words))return "heading";
 if(/\b(palette|color picker|text color|highlight color)\b/.test(words))return "palette";
 if(/\b(workspace|workbench)\b/.test(words))return "workspace";
 if(/\b(projects|project space)\b/.test(words))return "project";
 if(/\b(prompt studio|prompt library|prompt)\b/.test(words))return "prompt";
 if(/\b(agents|agent)\b/.test(words))return "agent";
 if(/\b(canvas|whiteboard)\b/.test(words))return "canvas";
 if(/\b(workflow|flowforge|automation flow)\b/.test(words))return "workflow";
 if(/\b(database|data store|storage)\b/.test(words))return "database";
 if(/\b(terminal|console)\b/.test(words))return "terminal";
 if(/book|library|reading|knowledge|documentation|manual/.test(words))return "book";
 if(/history|recent|restore|timeline/.test(words))return "history";
 if(/folder|directory|collection|files/.test(words))return "folder";
 if(/sparkle|magic|wand|enhance|polish|improve/.test(words))return "sparkle";
 if(/brain|neural|memory|think|intelligence/.test(words))return "brain";
 if(/sidebar|panel|collapse|expand|layout/.test(words))return "sidebar";
 if(/shield|security|privacy|protect/.test(words))return "shield";
 if(svg.classList.contains("brand-original-mark")||svg.classList.contains("welcome-original-mark")||/rainbow logo|brand mark/.test(words))return "brand";
 if(/bell|notification|alert|reminder/.test(words))return "bell";
 if(/gear|settings|system|configure|configuration|preferences|tune/.test(words))return "gears";
 if(/keyboard|shortcut|hotkey|key.?combination/.test(words))return "shortcut";
 if(/attach|paperclip|file|upload|clip/.test(words))return "attach";
 if(/polish|sparkle|magic|enhance|improve/.test(words))return "polish";
 if(/fork|branch|split|duplicate/.test(words))return "fork";
 if(/text|template|type|write|edit|compose/.test(words))return "text";
 if(/search|find|lookup|filter|magnif/.test(words))return "search";
 if(/send|submit|paper.?plane|launch|arrow.?up/.test(words))return "send";
 if(/microphone|voice|listen|speech|audio|waveform/.test(words))return "voice";
 if(/plus|add|create|new chat|insert|expand/.test(words))return "add";
 if(/check|verify|success|confirm|done|approve|valid/.test(words))return "check";
 if(/warning|danger|error|caution/.test(words))return "alert";
 if(/close|dismiss|remove|exit/.test(words))return "close";
 if(/refresh|reload|retry|redo/.test(words))return "refresh";
 if(/download|export/.test(words))return "download";
 if(/delete|trash|bin/.test(words))return "trash";
 if(/copy|duplicate/.test(words))return "copy";
 if(/edit|pencil|rename/.test(words))return "edit";
 if(/lock|secure|password/.test(words))return "lock";
 if(/unlock/.test(words))return "unlock";
 if(/play|start|run/.test(words))return "play";
 if(/stop|cancel|abort/.test(words))return "stop";
 if(/pause/.test(words))return "pause";
 if(/eye|preview|view|visibility/.test(words))return "eye";
 if(/calendar|date|schedule/.test(words))return "calendar";
 if(/clock|time/.test(words))return "clock";
 if(/globe|web|internet|browser/.test(words))return "globe";
 if(/link|url|chain/.test(words))return "link";
 if(/image|photo|picture/.test(words))return "image";
 if(/code|terminal|developer/.test(words))return "code";
 if(/chart|graph|analytics|statistics/.test(words))return "chart";
 if(/pin|bookmark|favorite/.test(words))return "pin";
 if(/home|dashboard/.test(words))return "home";
 if(/menu|navigation|sidebar/.test(words))return "menu";
 if(/filter|sort/.test(words))return "filter";
 if(/message|chat|conversation/.test(words))return "message";
 return "generic";
};
const decorateOne=svg=>{
 if(svg.dataset.rwMotionReady==="1")return;
 // Sidebar navigation glyphs are persistent wayfinding, not motion targets.
 // Avoid path-level opacity/stroke animations that can make icons appear to vanish.
 if(svg.closest(".sidebar-nav-btn,.sidebar-explore-btn"))return;
 const host=svg.closest("button,[role='button'],a,label")||svg.parentElement;
 const role=classify(svg);svg.dataset.rwMotion=role;svg.dataset.rwMotionReady="1";
 const motionNames={format:"rw-format-open",bold:"rw-bold-weight",italic:"rw-italic-tilt",underline:"rw-underline-draw",strike:"rw-strike-sweep","bullet-list":"rw-list-bullets","numbered-list":"rw-list-numbered",table:"rw-table-build",quote:"rw-quote-lift",align:"rw-align-lines",indent:"rw-indent-shift","clear-format":"rw-clear-format",heading:"rw-heading-step",palette:"rw-palette-turn",workspace:"rw-workspace-open",project:"rw-project-stack",prompt:"rw-prompt-compose",agent:"rw-agent-orbit",canvas:"rw-canvas-draw",workflow:"rw-workflow-flow",database:"rw-database-pulse",terminal:"rw-terminal-type",book:"rw-icon-book-open",history:"rw-icon-history-orbit",folder:"rw-icon-folder-flap",sparkle:"rw-icon-sparkle-burst",brain:"rw-icon-brain-think",sidebar:"rw-icon-sidebar-slide",shield:"rw-icon-shield-pulse",brand:"rw-brand-current",bell:"rw-bell-ring",gears:"rw-system-boot",shortcut:"rw-keyboard-sequence",attach:"rw-attach-snap",polish:"rw-polish-glimmer",fork:"rw-branch-grow",text:"rw-type-write",search:"rw-lens-scan",send:"rw-send-launch",voice:"rw-voice-pulse",add:"rw-add-assemble",check:"rw-check-confirm",alert:"rw-icon-alert-pop",close:"rw-icon-close",refresh:"rw-icon-refresh",download:"rw-icon-download",trash:"rw-icon-trash",copy:"rw-icon-copy",edit:"rw-icon-edit",lock:"rw-icon-lock",unlock:"rw-icon-unlock",play:"rw-icon-play",stop:"rw-icon-stop",pause:"rw-icon-pause",eye:"rw-icon-eye",calendar:"rw-icon-calendar",clock:"rw-icon-clock",globe:"rw-icon-globe",link:"rw-icon-link",image:"rw-icon-image",code:"rw-icon-code",chart:"rw-icon-chart",pin:"rw-icon-pin",home:"rw-icon-home",menu:"rw-icon-menu",filter:"rw-icon-filter",message:"rw-icon-message",generic:"rw-icon-generic-settle"};
 svg.dataset.rwAnimation=motionNames[role]||"rw-icon-ink-reveal";
 svg.style.setProperty("--rw-motion-name",motionNames[role]||"rw-icon-ink-reveal");
 const children=[...svg.querySelectorAll("path,line,polyline,polygon,rect,circle,ellipse,g,text,tspan")];
 children.forEach((node,index)=>{
  const tag=node.tagName.toLowerCase();
  let part="stroke";
  if(role==="bullet-list"||role==="numbered-list")part=tag==="circle"?"bullet":"line";
  else if(role==="table")part=tag==="rect"?"cell":"stroke";
  else if(role==="format"||role==="bold"||role==="italic"||role==="underline"||role==="strike"||role==="heading")part=tag==="text"||tag==="tspan"?"letter":"stroke";
  else if(role==="quote")part=tag==="path"?"quote":"stroke";
  else if(role==="align"||role==="indent")part="line";
  else if(role==="book")part=index===0?"cover":"pages";
  else if(role==="history")part=index===0?"orbit":"stroke";
  else if(role==="folder")part=index===0?"flap":"stroke";
  else if(role==="sparkle")part="spark";
  else if(role==="brain")part="node";
  else if(role==="sidebar")part="panel";
  else if(role==="shield")part="shield";
  if(role==="bell"&&(tag==="circle"||/clapper/i.test(node.getAttribute("class")||"")||(tag==="path"&&index>0)))part="clapper";
  else if(role==="gears"&&(tag==="g"||tag==="circle"||tag==="path"))part="gear";
  else if(role==="shortcut"&&(tag==="rect"||tag==="polygon"))part="key";
  else if(role==="search"&&tag==="circle")part="lens";
  else if(role==="voice"&&(tag==="path"||tag==="polyline"))part="wave";
  node.dataset.rwPart=part;node.style.setProperty("--rw-key-index",String(index%6));
 });
 const activate=()=>{svg.dataset.rwActive="1";clearTimeout(svg._rwMotionTimer);svg._rwMotionTimer=setTimeout(()=>delete svg.dataset.rwActive,1500);};
 if(!svg.dataset.rwMotionBound){
  svg.dataset.rwMotionBound="1";
  svg.addEventListener("pointerenter",activate,{passive:true});
  svg.addEventListener("focus",activate,{passive:true});
  // Bind the interaction to the whole control, not just the tiny SVG hit area.
  if(host&&host!==svg){host.addEventListener("pointerenter",activate,{passive:true});host.addEventListener("focusin",activate,{passive:true});}
 }
};
const decorate=root=>{
 const list=[];if(root?.matches?.("svg"))list.push(root);root?.querySelectorAll?.("svg").forEach(svg=>list.push(svg));list.forEach(decorateOne);
};
decorate(document);
if("MutationObserver" in window){const observer=new MutationObserver(records=>records.forEach(record=>record.addedNodes.forEach(node=>{if(node.nodeType===1)decorate(node);})));observer.observe(document.documentElement,{childList:true,subtree:true});}
document.addEventListener("rainbow:svg-refresh",()=>decorate(document));
window.RainbowSvgMotion={refresh:()=>decorate(document),count:()=>document.querySelectorAll("svg[data-rw-motion-ready='1']").length};
})();
