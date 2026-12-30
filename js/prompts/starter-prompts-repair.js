
/* RAINBOW_STARTER_PROMPTS_REPAIR_V2: independent welcome-screen prompt renderer */
(() => {
  "use strict";
  const items = [
    { title:"Explain a difficult topic", prompt:"Explain a difficult topic in simple steps, with a clear example. Check my understanding as we go.", icon:"<svg viewBox='0 0 32 32' fill='none' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M16 4a9 9 0 0 0-5.4 16.2c1 .7 1.4 1.5 1.4 2.8h8c0-1.3.4-2.1 1.4-2.8A9 9 0 0 0 16 4Z'/><path d='M12.5 27h7M13.5 24h5M16 8v2M9.2 12.1l1.6.9M22.8 12.1l-1.6.9'/><path class='starter-icon-motion' d='M16 1.8v2.1'/></svg>", motion:"idea" },
    { title:"Help me write code", prompt:"Help me write and debug code. Ask for missing requirements first, then explain the solution and tests.", icon:"<svg viewBox='0 0 32 32' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='m11 9-7 7 7 7M21 9l7 7-7 7M18.5 5l-5 22'/><path class='starter-icon-motion' d='M24 4v4M22 6h4'/></svg>", motion:"code" },
    { title:"Plan a project", prompt:"Help me plan a project with milestones, dependencies, risks, and practical next actions.", icon:"<svg viewBox='0 0 32 32' fill='none' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><rect x='4' y='5' width='9' height='7' rx='2'/><rect x='19' y='20' width='9' height='7' rx='2'/><rect x='19' y='5' width='9' height='7' rx='2'/><path d='M13 8.5h3a3 3 0 0 1 3 3V20M16 11.5V16a4 4 0 0 1-4 4H9v-8'/><path class='starter-icon-motion' d='m16 14 3 3-3 3'/></svg>", motion:"plan" },
    { title:"Summarize and analyze", prompt:"Give me a structured summary, key insights, important details, and open questions.", icon:"<svg viewBox='0 0 32 32' fill='none' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='M7 4.5h12l6 6V27H7z'/><path d='M19 4.5v6h6M11 16h10M11 20h10M11 24h6'/><path class='starter-icon-motion' d='M11 12.5h4'/></svg>", motion:"summary" },
    { title:"Brainstorm creative ideas", prompt:"Generate several original ideas for my goal, explore different directions, and develop the strongest ones.", icon:"<svg viewBox='0 0 32 32' fill='none' stroke='currentColor' stroke-width='1.7' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><path d='m16 3 2.2 7.1L25 7l-3.1 6.8L29 16l-7.1 2.2L25 25l-6.8-3.1L16 29l-2.2-7.1L7 25l3.1-6.8L3 16l7.1-2.2L7 7l6.8 3.1z'/><circle cx='16' cy='16' r='3.2'/><path class='starter-icon-motion' d='M25.5 3.5v4M23.5 5.5h4'/></svg>", motion:"spark" },
    { title:"Research a topic", prompt:"Prepare a balanced research brief. Separate verified facts from assumptions and highlight what needs checking.", icon:"<svg viewBox='0 0 32 32' fill='none' stroke='currentColor' stroke-width='1.8' stroke-linecap='round' stroke-linejoin='round' aria-hidden='true'><circle cx='13.5' cy='13.5' r='8.5'/><path d='m20 20 7 7'/><path class='starter-icon-motion' d='M13.5 9v9M10 13.5h7'/></svg>", motion:"research" }
  ];
  const grid=document.getElementById("starterPromptsGrid");
  if(!grid)return;
  let offset=0;
  function render(){
    grid.replaceChildren();
    const ordered=items.slice(offset).concat(items.slice(0,offset));
    ordered.slice(0,4).forEach(item=>{
      const button=document.createElement("button");
      button.type="button";
      button.className="starter-card starter-prompt-btn";
      button.dataset.prompt=item.prompt;
      button.dataset.iconMotion=item.motion;
      const icon=document.createElement("span");
      icon.className="starter-card-icon";
      icon.setAttribute("aria-hidden","true");
      icon.innerHTML=item.icon;
      const copy=document.createElement("span");
      copy.className="starter-card-copy";
      const title=document.createElement("span");
      title.className="starter-card-title";
      title.textContent=item.title;
      const desc=document.createElement("span");
      desc.className="starter-card-desc";
      desc.textContent=item.prompt;
      copy.append(title,desc);
      button.append(icon,copy);
      grid.append(button);
    });
  }
  function usePrompt(prompt){
    const input=document.getElementById("composerInput");
    if(!input)return;
    input.value=prompt;
    input.dispatchEvent(new Event("input",{bubbles:true}));
    input.focus();
    const send=document.getElementById("sendMessageBtn")||document.getElementById("sendBtn");
    if(send&&!send.disabled)send.click();
  }
  grid.addEventListener("click",event=>{
    const button=event.target.closest("button[data-prompt]");
    if(button){event.preventDefault();event.stopImmediatePropagation();usePrompt(button.dataset.prompt);}
  },true);
  document.getElementById("shuffleStartersBtn")?.addEventListener("click",()=>{
    offset=(offset+1)%items.length;
    render();
  });
  render();
  window.addEventListener("pageshow",render);
})();
