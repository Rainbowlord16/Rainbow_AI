/* Spearch: friendly feature finder for Rainbow AI. */
(() => {
 "use strict";
 const boot=()=>{
  const input=document.getElementById("welcomeNavigatorInput"),panel=document.getElementById("welcomeNavigatorResults"),nav=document.querySelector(".sidebar-modules");
  if(!input||!panel||!nav||input.dataset.ready==="1")return;
  input.dataset.ready="1";
  const aliases=[
   ["New chat","start conversation ask rainbow chat message","#newChatBtn","Start a fresh conversation"],
   ["Search chats","find old conversation history messages","#sidebarSearchInput","Find a past conversation"],
   ["Global Search","search every message conversation","#openSearchModalBtn","Search across your messages"],
   ["Rainbow Projects","organise work folders project instructions","#openProjectsModalBtn","Group chats and instructions"],
   ["Nova","learn study tutor explain homework","#openNovaSidebarBtn","Your learning companion"],
   ["Rainbow-Agents","agent automation build agents studio","#rainbowAgentsSidebarBtn","Create and manage AI agents"],
   ["TruthLens","fact check verify claims evidence sources","#truthLensSidebarBtn","Check claims with evidence"],
   ["Knowledge Graph","connect ideas research relationships","#knowledgeGraphSidebarBtn","Explore connected knowledge"],
   ["Memory Vault","saved notes remember knowledge","#memoryVaultSidebarBtn","Manage saved notes and knowledge"],
   ["Decision Lab","compare options decide matrix","#decisionLabSidebarBtn","Compare choices clearly"],
   ["Rainbow Hub","tools utilities all in one","#rainbowHubSidebarBtn","Browse Rainbow tools"],
   ["Portal Home","home dashboard portal",'a[href="homepage.html"]',"Return to the Rainbow portal"],
   ["Language Book","language translate learn words",'a[href="languagebook.html"]',"Open language learning tools"],
   ["Calculator","math maths calculate numbers",'a[href="calculator.html"]',"Calculate quickly"],
   ["Prompt Studio","templates prompts reusable writing","#openPromptStudioBtn","Find reusable prompt templates"],
   ["Rainbow Canvas","write edit code document","#sidebarCanvasBtn","Open the writing and code workspace"],
   ["System Alerts","notifications diagnostics network","#openAlertsModalBtn","View alerts and diagnostics"],
   ["Privacy Center","privacy storage data controls security","#privacyCenterSidebarBtn","Review privacy and data controls"]
  ];
  const items=[];
  aliases.forEach(([label,words,selector,description])=>{const el=document.querySelector(selector);if(el)items.push({label,words,description,el});});
  Array.from(nav.querySelectorAll("button,a")).forEach(el=>{
   const label=(el.innerText||el.getAttribute("aria-label")||el.title||"").replace(/\s+/g," ").trim();
   if(label&&!items.some(x=>x.el===el))items.push({label,words:el.title||"",description:el.title||"Open "+label,el});
  });
  const close=()=>{panel.hidden=true;panel.replaceChildren();};
  const activate=item=>{
   close();
   if(item.el.id==="sidebarSearchInput"){
    const sidebar=document.getElementById("sidebar"),toggle=document.getElementById("sidebarToggleBtn");
    if(sidebar&&sidebar.classList.contains("collapsed")&&toggle)toggle.click();
    item.el.focus();return;
   }
   item.el.click();
  };
  const draw=()=>{
   const q=input.value.trim().toLowerCase();panel.replaceChildren();
   const matches=q?items.filter(x=>(x.label+" "+x.words+" "+x.description).toLowerCase().includes(q)).slice(0,8):
    items.filter(x=>["New chat","Nova","Calculator","Rainbow Projects","Global Search","Language Book"].includes(x.label));
   if(!matches.length){const empty=document.createElement("div");empty.className="welcome-navigator-empty";empty.textContent="No match yet. Try “study”, “math”, “projects”, “translate”, or “privacy”.";panel.append(empty);}
   else matches.forEach(item=>{
    const button=document.createElement("button");button.type="button";button.className="welcome-navigator-result";button.setAttribute("role","option");
    const copy=document.createElement("span");copy.className="spearch-result-copy";
    const name=document.createElement("strong");name.textContent=item.label;
    const detail=document.createElement("small");detail.textContent=item.description;copy.append(name,detail);
    const arrow=document.createElement("span");arrow.className="spearch-result-arrow";arrow.textContent="↗";
    button.append(copy,arrow);button.addEventListener("click",()=>activate(item));panel.append(button);
   });
   panel.hidden=false;
  };
  input.addEventListener("focus",draw);input.addEventListener("input",draw);
  input.addEventListener("keydown",event=>{
   if(event.key==="Escape"){close();input.blur();}
   if(event.key==="Enter"&&!panel.hidden){const first=panel.querySelector(".welcome-navigator-result");if(first)first.click();}
   if(event.key==="ArrowDown"&&!panel.hidden){const first=panel.querySelector(".welcome-navigator-result");if(first){event.preventDefault();first.focus();}}
  });
  document.addEventListener("pointerdown",event=>{if(!event.target.closest(".welcome-navigator"))close();});
 };
 if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",boot,{once:true});else boot();
})();