
/* Rainbow Workspace window manager */
(function(){
 "use strict";
 const params=new URLSearchParams(location.search);
 if(params.has("rwWorkspaceChild")) document.body.classList.add("rw-workspace-child");
 const catalog=[
  {id:"chat",label:"Rainbow AI Chat",path:()=>new URL(location.pathname,location.href).pathname,url:()=>location.pathname+"?rwWorkspaceChild=1&rwInstance="+encodeURIComponent(makeId())},
  {id:"language",label:"Language Book",path:()=>new URL(location.hostname==="rainbow-ai.pages.dev"?"./languagebook":"./languagebook.html",location.href).pathname,url:()=>(location.hostname==="rainbow-ai.pages.dev"?"./languagebook":"./languagebook.html")+"?rwWorkspaceChild=1&rwInstance="+encodeURIComponent(makeId())},
  {id:"calculator",label:"Calculator",path:()=>new URL(location.hostname==="rainbow-ai.pages.dev"?"./calculator":"./calculator.html",location.href).pathname,url:()=>(location.hostname==="rainbow-ai.pages.dev"?"./calculator":"./calculator.html")+"?rwWorkspaceChild=1&rwInstance="+encodeURIComponent(makeId())},
  {id:"hub",label:"Rainbow Hub",openId:"rainbowHubSidebarBtn",path:()=>new URL(location.pathname,location.href).pathname,url:()=>location.pathname+"?rwWorkspaceChild=1&rwOpen=rainbowHubSidebarBtn&rwInstance="+encodeURIComponent(makeId())},
  {id:"agents",label:"Rainbow Agents",openId:"rainbowAgentsSidebarBtn",path:()=>new URL(location.pathname,location.href).pathname,url:()=>location.pathname+"?rwWorkspaceChild=1&rwOpen=rainbowAgentsSidebarBtn&rwInstance="+encodeURIComponent(makeId())},
  {id:"truth",label:"TruthLens",openId:"truthLensSidebarBtn",path:()=>new URL(location.pathname,location.href).pathname,url:()=>location.pathname+"?rwWorkspaceChild=1&rwOpen=truthLensSidebarBtn&rwInstance="+encodeURIComponent(makeId())},
  {id:"graph",label:"Knowledge Graph",openId:"knowledgeGraphSidebarBtn",path:()=>new URL(location.pathname,location.href).pathname,url:()=>location.pathname+"?rwWorkspaceChild=1&rwOpen=knowledgeGraphSidebarBtn&rwInstance="+encodeURIComponent(makeId())},
  {id:"decision",label:"Decision Lab",openId:"decisionLabSidebarBtn",path:()=>new URL(location.pathname,location.href).pathname,url:()=>location.pathname+"?rwWorkspaceChild=1&rwOpen=decisionLabSidebarBtn&rwInstance="+encodeURIComponent(makeId())},
  {id:"prompts",label:"Prompt Studio",openId:"openPromptStudioBtn",path:()=>new URL(location.pathname,location.href).pathname,url:()=>location.pathname+"?rwWorkspaceChild=1&rwOpen=openPromptStudioBtn&rwInstance="+encodeURIComponent(makeId())}
 ];
 function makeId(){return "rw"+Date.now().toString(36)+Math.random().toString(36).slice(2,7);}
 if(params.has("rwWorkspaceChild")){
  const target=params.get("rwOpen");
  if(target) setTimeout(()=>{const button=document.getElementById(target);if(button)button.click();},650);
  return;
 }
 if(document.getElementById("rwWorkspaceLauncher"))return;
 const state={windows:[],layout:"two",active:null};
 try{
  const saved=JSON.parse(localStorage.getItem("rainbow.workspace.windows.v1")||"{}");
  if(saved&&["two","three","four","focus"].includes(saved.layout))state.layout=saved.layout;
  if(saved&&Array.isArray(saved.windows)){
   const seenIds=new Set();
   state.windows=saved.windows.filter(w=>{if(!w||typeof w.id!=="string"||!/^[A-Za-z0-9_-]{1,64}$/.test(w.id)||seenIds.has(w.id)||typeof w.url!=="string")return false;const item=catalog.find(c=>c.id===w.catalogId);if(!item)return false;seenIds.add(w.id);return true;}).slice(0,12).map(w=>({...w,label:String(w.label||catalog.find(c=>c.id===w.catalogId).label).trim().slice(0,48)||catalog.find(c=>c.id===w.catalogId).label,minimized:!!w.minimized}));
   if(saved.active&&state.windows.some(w=>w.id===saved.active))state.active=saved.active;
  }
 }catch{state.windows=[];}
 const launcher=document.createElement("button");launcher.id="rwWorkspaceLauncher";launcher.type="button";launcher.innerHTML='<span class="rw-launch-icon" aria-hidden="true">▦</span><span>Workspace</span>';launcher.title="Open multi-window workspace";launcher.setAttribute("aria-label","Open Rainbow Workspace");launcher.setAttribute("aria-haspopup","dialog");launcher.className="rw-sidebar-launcher";const launcherHost=document.querySelector(".sidebar-top-actions");if(launcherHost)launcherHost.append(launcher);else document.body.append(launcher);
 const overlay=document.createElement("div");overlay.id="rwWorkspaceOverlay";overlay.dataset.layout=state.layout;overlay.innerHTML='<section id="rwWorkspacePanel" role="dialog" aria-modal="true" aria-label="Rainbow multi-window workspace"><header class="rw-workspace-head"><div class="rw-workspace-title">▦ Rainbow Workspace</div><div class="rw-workspace-controls"><button type="button" data-layout="two" aria-pressed="false">Split 2</button><button type="button" data-layout="three" aria-pressed="false">3 columns</button><button type="button" data-layout="four" aria-pressed="false">2 × 2</button><button type="button" data-layout="focus" aria-pressed="false">Focus</button><button type="button" data-action="close">Close workspace</button></div></header><nav class="rw-window-picker" aria-label="Open a workspace window"></nav><div class="rw-window-grid"><div class="rw-workspace-empty"><strong>Your workspace, your layout.</strong>Open multiple Rainbow tools, duplicate the same tool, and arrange them side-by-side like Windows Snap Layouts.</div></div><footer class="rw-workspace-foot">Your open tabs, names, layout, and minimized state are saved on this device. Some tools may still share saved browser data.</footer></section>';document.body.append(overlay);
 const picker=overlay.querySelector(".rw-window-picker"),grid=overlay.querySelector(".rw-window-grid");
 function persist(){
  try{localStorage.setItem("rainbow.workspace.windows.v1",JSON.stringify({layout:state.layout,active:state.active,windows:state.windows.map((w,index)=>({...w,order:index}))}));}
  catch{ }
 }
 let returnFocus=null,loadingTimers=new Map();
 function openWorkspace(){returnFocus=document.activeElement;overlay.classList.add("open");overlay.setAttribute("aria-hidden","false");overlay.querySelector('[data-action="close"]')?.focus();}
 function closeWorkspace(){overlay.classList.remove("open");overlay.setAttribute("aria-hidden","true");if(returnFocus&&typeof returnFocus.focus==="function")returnFocus.focus();returnFocus=null;}
 function chooseLayout(layout){if(!["two","three","four","focus"].includes(layout))return;state.layout=layout;overlay.dataset.layout=layout;overlay.querySelectorAll("[data-layout]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.layout===layout)));persist();}
 function activate(id){state.active=id;grid.querySelectorAll(".rw-window").forEach(w=>w.classList.toggle("is-active",w.dataset.windowId===id));persist();}
 function activateMostRecentVisible(excludeId){const next=[...state.windows].reverse().find(w=>w.id!==excludeId&&!w.minimized)||null;activate(next?.id||null);}
 function renderEmpty(){if(!state.windows.length)grid.innerHTML='<div class="rw-workspace-empty"><strong>Your workspace, your layout.</strong>Open multiple Rainbow tools, duplicate the same tool, and arrange them side-by-side like Windows Snap Layouts.</div>';}
 function syncOrderFromDOM(){const ids=Array.from(grid.querySelectorAll(".rw-window")).map(el=>el.dataset.windowId);state.windows.sort((a,b)=>ids.indexOf(a.id)-ids.indexOf(b.id));persist();}
 function addWindow(item,restored){
  const win=restored||{id:makeId(),catalogId:item.id,label:item.label,url:item.url(),minimized:false};
  if(!restored)state.windows.push(win);
  let safeUrl;try{const item=catalog.find(c=>c.id===win.catalogId);safeUrl=new URL(win.url,location.href);const queryKeys=Array.from(safeUrl.searchParams.keys());const instance=safeUrl.searchParams.get("rwInstance")||"";const validQuery=safeUrl.searchParams.get("rwWorkspaceChild")==="1"&&/^rw[a-z0-9]+$/i.test(instance)&&queryKeys.every(k=>["rwWorkspaceChild","rwInstance","rwOpen"].includes(k))&&(item.openId?safeUrl.searchParams.get("rwOpen")===item.openId:!safeUrl.searchParams.has("rwOpen"));if(!item||!["http:","https:"].includes(safeUrl.protocol)||safeUrl.origin!==location.origin||safeUrl.pathname!==item.path()||safeUrl.hash||!validQuery)throw new Error("Invalid workspace URL");}catch{state.windows=state.windows.filter(w=>w.id!==win.id);return;}
  win.url=safeUrl.href;
  const card=document.createElement("article");card.className="rw-window"+(win.minimized?" is-minimized":"");card.dataset.windowId=win.id;
  const head=document.createElement("div");head.className="rw-window-head";
  const name=document.createElement("span");name.className="rw-window-name";name.textContent=win.label;
  const actions=document.createElement("div");actions.className="rw-window-actions";
  const rename=document.createElement("button");rename.type="button";rename.textContent="✎";rename.title="Rename this tab";rename.setAttribute("aria-label","Rename "+win.label);
  const minimize=document.createElement("button");minimize.type="button";minimize.textContent=win.minimized?"+":"−";minimize.title=win.minimized?"Restore window":"Minimize window";minimize.setAttribute("aria-label",minimize.title);
  const maximize=document.createElement("button");maximize.type="button";maximize.textContent="□";maximize.title="Focus this window";maximize.setAttribute("aria-label","Focus this window");
  const close=document.createElement("button");close.type="button";close.textContent="×";close.title="Close window";close.setAttribute("aria-label","Close "+win.label);
  const status=document.createElement("span");status.className="rw-window-status";status.dataset.state="loading";status.textContent="Loading…";status.setAttribute("role","status");status.setAttribute("aria-live","polite");
  const frame=document.createElement("iframe");frame.className="rw-window-frame";frame.title=win.label;frame.loading="eager";frame.referrerPolicy="strict-origin-when-cross-origin";
  const loadTimer=setTimeout(()=>{if(status.dataset.state==="loading"){status.dataset.state="slow";status.textContent="Taking longer than expected";}},15000);loadingTimers.set(win.id,loadTimer);
  frame.addEventListener("load",()=>{clearTimeout(loadTimer);loadingTimers.delete(win.id);status.dataset.state="loaded";status.textContent="Loaded";});
  frame.addEventListener("error",()=>{clearTimeout(loadTimer);loadingTimers.delete(win.id);status.dataset.state="error";status.textContent="Could not load";});
  frame.src=win.url;
  rename.addEventListener("click",async e=>{e.stopPropagation();const next=await prompt("Name this workspace tab:",win.label);if(next&&next.trim()){win.label=next.trim().slice(0,48);name.textContent=win.label;frame.title=win.label;close.setAttribute("aria-label","Close "+win.label);rename.setAttribute("aria-label","Rename "+win.label);persist();}});
  name.addEventListener("dblclick",()=>rename.click());
  minimize.addEventListener("click",e=>{e.stopPropagation();win.minimized=!win.minimized;card.classList.toggle("is-minimized",win.minimized);minimize.textContent=win.minimized?"+":"−";minimize.title=win.minimized?"Restore window":"Minimize window";minimize.setAttribute("aria-label",minimize.title);if(win.minimized&&state.active===win.id)activateMostRecentVisible(win.id);else if(!win.minimized)activate(win.id);else persist();});
  maximize.addEventListener("click",e=>{e.stopPropagation();activate(win.id);chooseLayout("focus");});
  close.addEventListener("click",e=>{e.stopPropagation();const timer=loadingTimers.get(win.id);if(timer)clearTimeout(timer);loadingTimers.delete(win.id);state.windows=state.windows.filter(w=>w.id!==win.id);card.remove();if(state.active===win.id)activateMostRecentVisible();else activate(state.active);renderEmpty();persist();});
  head.addEventListener("click",()=>activate(win.id));actions.append(rename,minimize,maximize,close);head.append(name,status,actions);card.append(head,frame);
  head.draggable=true;head.addEventListener("dragstart",e=>{e.dataTransfer.setData("text/rw-window",win.id);e.dataTransfer.effectAllowed="move";});
  card.addEventListener("dragover",e=>{e.preventDefault();e.dataTransfer.dropEffect="move";});
  card.addEventListener("drop",e=>{e.preventDefault();const movingId=e.dataTransfer.getData("text/rw-window");const movingCard=Array.from(grid.children).find(x=>x.dataset.windowId===movingId);if(movingCard&&movingCard!==card){const rect=card.getBoundingClientRect();grid.insertBefore(movingCard,e.clientX>rect.left+rect.width/2?card.nextSibling:card);syncOrderFromDOM();}});
  grid.append(card);activate(win.id);renderEmpty();
 }
 catalog.forEach(item=>{const b=document.createElement("button");b.type="button";b.textContent="+ "+item.label;b.addEventListener("click",()=>{addWindow(item);syncOrderFromDOM();});picker.append(b);});
 overlay.querySelectorAll("[data-layout]").forEach(b=>b.addEventListener("click",()=>chooseLayout(b.dataset.layout)));
 overlay.setAttribute("aria-hidden","true");
 overlay.querySelector('[data-action="close"]').addEventListener("click",closeWorkspace);
 overlay.addEventListener("click",e=>{if(e.target===overlay)closeWorkspace();});
 launcher.addEventListener("click",()=>{if(innerWidth<=1024)document.getElementById("appShell")?.classList.remove("mobile-sidebar-open");openWorkspace();});
 document.addEventListener("keydown",e=>{if(!overlay.classList.contains("open"))return;if(e.key==="Escape"){e.preventDefault();closeWorkspace();return;}if(e.key==="Tab"){const focusable=Array.from(overlay.querySelectorAll('button:not([disabled]),[href],input:not([disabled]),[tabindex]:not([tabindex="-1"])')).filter(el=>el.getClientRects().length);if(!focusable.length){e.preventDefault();return;}const first=focusable[0],last=focusable[focusable.length-1];if(e.shiftKey&&(document.activeElement===first||!overlay.contains(document.activeElement))){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
 // Restore from a snapshot: addWindow may discard invalid entries from state.windows.
 [...state.windows].forEach(win=>{const item=catalog.find(c=>c.id===win.catalogId);if(item)addWindow(item,win);});
 // A saved active ID may have been rejected with its malformed window URL.
 if(state.active&&!state.windows.some(win=>win.id===state.active))state.active=null;
 chooseLayout(state.layout);if(state.active)activate(state.active);else if(state.windows.length)activate(state.windows[state.windows.length-1].id);
 persist();
})();