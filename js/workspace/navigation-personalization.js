
/* Sidebar personalization: safe DOM moves keep original feature event handlers intact. */
(function(){
 "use strict";
 if(new URLSearchParams(location.search).has("rwWorkspaceChild"))return;
 const nav=document.querySelector(".sidebar-modules"),top=document.querySelector(".sidebar-top-actions");
 if(!nav||!top||document.getElementById("rwNavEditor"))return;
 const original=[...nav.querySelectorAll(":scope > .sidebar-nav-btn")];
 const idOf=(el,i)=>el.id||("rainbow-nav-"+i);
 const labelOf=el=>el.querySelector(".sidebar-nav-btn-left .hide-on-collapse")?.textContent?.trim()||el.getAttribute("aria-label")||el.textContent.trim()||"Untitled";
 const defaults=original.map((el,i)=>({id:idOf(el,i),label:labelOf(el),group:"Main",order:i,hidden:false,custom:false,href:el.getAttribute("href")||""}));
 let config={items:defaults,groups:[],collapsed:{}};
 try{const saved=JSON.parse(localStorage.getItem("rainbow.sidebar.personalization.v1")||"null");if(saved&&Array.isArray(saved.items)){config.items=defaults.map(d=>({...d,...(saved.items.find(x=>x.id===d.id)||{})}));config.items.push(...saved.items.filter(x=>x.custom&&!config.items.some(y=>y.id===x.id)));config.groups=Array.isArray(saved.groups)?saved.groups:[];config.collapsed=saved.collapsed||{};}}catch{}
 const nodeMap=new Map(original.map((el,i)=>[idOf(el,i),el]));
 function persist(){try{localStorage.setItem("rainbow.sidebar.personalization.v1",JSON.stringify(config));}catch{}}
 function createCustomNode(item){
  let parsed;try{parsed=new URL(item.href,location.href);if(!["http:","https:"].includes(parsed.protocol))return null;}catch{return null;}const a=document.createElement("a");a.className="sidebar-nav-btn";a.href=parsed.href;a.title=item.label;a.target=parsed.origin!==location.origin?"_blank":"_self";if(a.target==="_blank")a.rel="noopener noreferrer";
  const left=document.createElement("span");left.className="sidebar-nav-btn-left";const glyph=document.createElement("span");glyph.textContent="✦";glyph.setAttribute("aria-hidden","true");glyph.style.cssText="width:20px;text-align:center;font-size:16px";const label=document.createElement("span");label.className="hide-on-collapse";label.textContent=item.label;left.append(glyph,label);a.append(left);return a;
 }
 function renderNav(){
  nav.replaceChildren();
  const groups=["Main",...config.groups.filter(x=>x!=="Main")];
  groups.forEach(group=>{
   const items=config.items.filter(x=>(x.group||"Main")===group).sort((a,b)=>(a.order??config.items.indexOf(a))-(b.order??config.items.indexOf(b)));
   if(!items.length)return;
   const section=document.createElement("section");section.className="rw-nav-group"+(config.collapsed[group]?" is-collapsed":"");
   if(group!=="Main"){const title=document.createElement("button");title.type="button";title.className="rw-nav-group-title";title.textContent=group;title.setAttribute("aria-expanded",String(!config.collapsed[group]));title.addEventListener("click",()=>{config.collapsed[group]=!config.collapsed[group];section.classList.toggle("is-collapsed",!!config.collapsed[group]);title.setAttribute("aria-expanded",String(!config.collapsed[group]));persist();});section.append(title);}
   const itemsWrap=document.createElement("div");itemsWrap.className="rw-nav-group-items";
   items.forEach(item=>{
    let el=nodeMap.get(item.id);if(!el&&item.custom){el=createCustomNode(item);nodeMap.set(item.id,el);}
    if(!el)return;el.hidden=!!item.hidden;
    const textNode=el.querySelector(".sidebar-nav-btn-left .hide-on-collapse");if(textNode&&textNode.textContent.trim()!==item.label)textNode.textContent=item.label;
    if(item.custom){el.title=item.label;el.href=item.href;}
    itemsWrap.append(el);
   });
   section.append(itemsWrap);nav.append(section);
  });
 }
 const launch=document.createElement("button");launch.id="rwCustomizeNavBtn";launch.type="button";launch.innerHTML='<span aria-hidden="true">☷</span><span class="hide-on-collapse">Customize menu</span>';launch.title="Personalize sidebar menus and submenus";top.append(launch);
 const editor=document.createElement("div");editor.id="rwNavEditor";editor.innerHTML='<section class="rwne-panel" role="dialog" aria-modal="true" aria-labelledby="rwneTitle"><header class="rwne-head"><h2 id="rwneTitle">Personalize Rainbow navigation</h2><button class="rwne-btn" type="button" data-close>✕</button></header><p class="rwne-muted">Reorder tools, rename entries, hide items, create submenu groups, and add your own shortcut tabs. Changes are saved on this device. Existing tools keep their original actions.</p><div class="rwne-actions"><button class="rwne-btn" type="button" data-reset>Reset default menu</button></div><div class="rwne-list" data-list></div><div class="rwne-group"><h3>Create a submenu</h3><div class="rwne-add"><input type="text" maxlength="28" placeholder="e.g. Study Tools" data-group-name><button class="rwne-btn primary" type="button" data-add-group>Create group</button></div></div><div class="rwne-group"><h3>Add a custom shortcut tab</h3><p class="rwne-muted">Use a page URL or a full HTTPS link. This creates a navigation shortcut, not a new AI feature.</p><div class="rwne-add"><input type="text" maxlength="36" placeholder="Shortcut name" data-shortcut-label><input type="url" placeholder="https://… or ./page.html" data-shortcut-url><button class="rwne-btn primary" type="button" data-add-shortcut>Add shortcut</button></div></div></section>';
 document.body.append(editor);
 const list=editor.querySelector("[data-list]");
 function groupOptions(selected){return ["Main",...config.groups.filter(x=>x!=="Main")].map(g=>'<option value="'+g.replace(/&/g,"&amp;").replace(/"/g,"&quot;")+'" '+(g===selected?"selected":"")+'>'+g.replace(/&/g,"&amp;").replace(/</g,"&lt;")+'</option>').join("");}
 function renderEditor(){
  list.replaceChildren();
  config.items.forEach((item,index)=>{
   const row=document.createElement("div");row.className="rwne-item";
   const name=document.createElement("input");name.type="text";name.maxLength=40;name.value=item.label;name.setAttribute("aria-label","Rename "+item.label);name.addEventListener("change",()=>{item.label=name.value.trim()||item.label;persist();renderNav();});
   const group=document.createElement("select");group.setAttribute("aria-label","Move "+item.label+" to submenu");group.innerHTML=groupOptions(item.group||"Main");group.addEventListener("change",()=>{item.group=group.value;persist();renderNav();renderEditor();});
   const hide=document.createElement("label");const check=document.createElement("input");check.type="checkbox";check.checked=!!item.hidden;check.addEventListener("change",()=>{item.hidden=check.checked;persist();renderNav();});hide.append(check,document.createTextNode("Hide"));
   const moves=document.createElement("div");moves.className="rwne-move";
   const siblings=config.items.filter(x=>(x.group||"Main")===(item.group||"Main"));const siblingIndex=siblings.indexOf(item);
   const up=document.createElement("button");up.type="button";up.className="rwne-btn";up.textContent="↑";up.title="Move up";up.disabled=siblingIndex===0;up.addEventListener("click",()=>{const arr=config.items.filter(x=>(x.group||"Main")===(item.group||"Main"));const p=arr.indexOf(item);if(p>0){const other=arr[p-1],a=config.items.indexOf(item),b=config.items.indexOf(other);[config.items[a],config.items[b]]=[config.items[b],config.items[a]];arr.forEach((x,i)=>x.order=i);}renderNav();renderEditor();persist();});
   const down=document.createElement("button");down.type="button";down.className="rwne-btn";down.textContent="↓";down.title="Move down";down.disabled=siblingIndex===siblings.length-1;down.addEventListener("click",()=>{const arr=config.items.filter(x=>(x.group||"Main")===(item.group||"Main"));const p=arr.indexOf(item);if(p<arr.length-1){const other=arr[p+1],a=config.items.indexOf(item),b=config.items.indexOf(other);[config.items[a],config.items[b]]=[config.items[b],config.items[a]];arr.forEach((x,i)=>x.order=i);}renderNav();renderEditor();persist();});
   moves.append(up,down);row.append(name,group,hide,moves);
   if(item.custom){const remove=document.createElement("button");remove.type="button";remove.className="rwne-btn danger";remove.textContent="Remove";remove.addEventListener("click",()=>{config.items=config.items.filter(x=>x!==item);nodeMap.delete(item.id);renderNav();renderEditor();persist();});row.append(remove);}
   list.append(row);
  });
 }
 function open(){editor.classList.add("open");renderEditor();}
 function close(){editor.classList.remove("open");}
 launch.addEventListener("click",open);editor.querySelector("[data-close]").addEventListener("click",close);editor.addEventListener("click",e=>{if(e.target===editor)close();});
 document.addEventListener("keydown",e=>{if(e.key==="Escape"&&editor.classList.contains("open"))close();});
 editor.querySelector("[data-add-group]").addEventListener("click",()=>{const input=editor.querySelector("[data-group-name]");const name=input.value.trim();if(!name)return;if(name.toLowerCase()==="main"||config.groups.some(g=>g.toLowerCase()===name.toLowerCase())){input.focus();return;}config.groups.push(name);input.value="";persist();renderEditor();});
 editor.querySelector("[data-add-shortcut]").addEventListener("click",()=>{
  const label=editor.querySelector("[data-shortcut-label]").value.trim(),raw=editor.querySelector("[data-shortcut-url]").value.trim();if(!label||!raw)return;
  let url;try{url=new URL(raw,location.href);if(!["http:","https:"].includes(url.protocol))throw 0;}catch{editor.querySelector("[data-shortcut-url]").setCustomValidity("Enter a valid HTTP(S) URL or relative page path.");editor.querySelector("[data-shortcut-url]").reportValidity();return;}
  const id="custom-"+Date.now().toString(36)+"-"+Math.random().toString(36).slice(2,6);config.items.push({id,label,href:url.href,group:"Main",order:config.items.filter(x=>(x.group||"Main")==="Main").length,hidden:false,custom:true});editor.querySelector("[data-shortcut-label]").value="";editor.querySelector("[data-shortcut-url]").value="";nodeMap.set(id,createCustomNode(config.items[config.items.length-1]));renderNav();renderEditor();persist();
 });
 editor.querySelector("[data-reset]").addEventListener("click",async()=>{if(!await confirm("Restore the original sidebar order and remove custom shortcuts and groups?"))return;config={items:defaults.map(x=>({...x})),groups:[],collapsed:{}};renderNav();renderEditor();persist();});
 renderNav();renderEditor();
})();
