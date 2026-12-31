
/* PROMPT_LIBRARY_RENDERER_REPAIR_V2
   Isolated renderer: the library must not depend on the main app's function scope. */
(() => {
  "use strict";
  const KEY = "rainbow_ai_custom_templates";
  const prompts = [
    {id:"polish-writing",name:"Polish my writing",category:"writing",description:"Improve clarity, flow and tone while preserving my meaning.",prompt:"Polish the text below for clarity, flow, grammar and tone. Preserve my meaning and voice. Avoid adding claims or changing the intent. Return the improved version, then briefly note the most important edits. Text: [paste text]"},
    {id:"write-brief",name:"Write from a brief",category:"writing",description:"Turn rough notes into a clear, well-structured draft.",prompt:"Turn this brief into a polished [type of writing] for [audience]. Goal: [goal]. Tone: [tone]. Include the key points, use a clear structure, and avoid inventing details. Brief: [paste notes]"},
    {id:"creative-brainstorm",name:"Creative brainstorm",category:"writing",description:"Generate fresh directions and develop the strongest ideas.",prompt:"Help me brainstorm ideas for [topic]. Generate 12 distinct ideas, including a few unexpected directions. Explain each briefly, then shortlist the strongest three and suggest how to develop them."},
    {id:"debug-code",name:"Debug my code",category:"coding",description:"Find the root cause and propose a safe, testable fix.",prompt:"Debug the code below. First explain the likely root cause, then identify the exact faulty logic, provide a minimal corrected version, and list tests to verify the fix. Do not rewrite unrelated parts. Code and error: [paste]"},
    {id:"code-review",name:"Thorough code review",category:"coding",description:"Review correctness, security, performance and maintainability.",prompt:"Review this code as a senior engineer. Prioritize concrete bugs, security risks, edge cases, performance issues and maintainability. For each finding include severity, location, impact and a suggested fix. Distinguish confirmed issues from assumptions. Code: [paste]"},
    {id:"feature-plan",name:"Plan a feature implementation",category:"coding",description:"Break a feature into architecture, files, tasks and tests.",prompt:"Plan the implementation of [feature] in [project/stack]. Describe the architecture, files or components to change, data flow, dependencies, edge cases, security considerations and tests. Break the work into small ordered steps. Ask for missing critical details rather than guessing."},
    {id:"learn-topic",name:"Learn a difficult topic",category:"learning",description:"Build understanding from fundamentals to practical mastery.",prompt:"Teach me [topic] from the ground up. Start with the core intuition, define essential terms, build up in small steps, use practical examples, highlight common misconceptions, and finish with a short knowledge check."},
    {id:"study-plan",name:"Create a study plan",category:"learning",description:"Create a realistic plan with practice and revision.",prompt:"Create a study plan for [subject or goal]. My current level is [level], deadline is [date], and available time is [hours]. Divide the material into sessions, include active recall and practice, schedule revision, and add checkpoints to measure progress."},
    {id:"explain-simply",name:"Explain it simply",category:"learning",description:"Make a complex idea intuitive without losing accuracy.",prompt:"Explain [concept] in plain language for someone new to it. Use a simple analogy, a concrete example, and a step-by-step explanation. Then give a more precise explanation and point out where the analogy stops being accurate."},
    {id:"research-brief",name:"Research briefing",category:"research",description:"Create a balanced briefing with evidence and open questions.",prompt:"Prepare a research briefing on [topic]. Cover the current state, key findings, important evidence, competing viewpoints, limitations, and unanswered questions. Separate established facts from interpretation and identify where fresh sources are needed."},
    {id:"compare-options",name:"Compare options",category:"research",description:"Evaluate alternatives against consistent criteria.",prompt:"Compare [option A], [option B] and [option C] for [use case]. Define fair evaluation criteria, compare strengths and weaknesses, identify hidden trade-offs, and conclude with which option fits each type of user. State assumptions and unknowns."},
    {id:"summarize",name:"Summarize a document",category:"research",description:"Extract the essentials, decisions and open questions.",prompt:"Summarize the material below. Provide an executive summary, key points, important details or figures, decisions, risks, and unanswered questions. Preserve nuance and do not add facts absent from the source. Material: [paste text]"},
    {id:"project-roadmap",name:"Build a project roadmap",category:"planning",description:"Turn a goal into milestones, dependencies and next steps.",prompt:"Create a practical roadmap for [project]. Break it into phases and milestones, list tasks and dependencies, estimate effort qualitatively, identify risks and mitigations, and define measurable completion criteria. Constraints: [time/budget/team]"},
    {id:"weekly-plan",name:"Plan my week",category:"planning",description:"Organize priorities into a manageable weekly plan.",prompt:"Help me plan the coming week. My priorities are [list]. Available time: [details]. Identify the most important outcomes, arrange tasks into a realistic schedule, leave buffer time, and suggest what to defer."},
    {id:"decision",name:"Make a thoughtful decision",category:"planning",description:"Clarify trade-offs and test assumptions before choosing.",prompt:"Help me decide whether to [decision]. Clarify the goal, list realistic options, compare benefits, costs and risks, surface assumptions, and identify what information would change the decision. End with a reasoned recommendation and a low-risk next step."}
  ];
  const $ = (s, root=document) => root.querySelector(s);
  const $$ = (s, root=document) => [...root.querySelectorAll(s)];
  const readCustom = () => { try { const v=JSON.parse(localStorage.getItem(KEY)||"[]"); return Array.isArray(v)?v.filter(x=>x&&x.name&&x.prompt):[]; } catch { return []; } };
  let category="all";
  let custom=readCustom();
  const saveCustom=()=>{try{localStorage.setItem(KEY,JSON.stringify(custom));return true;}catch{return false;}};
  function render(){
    const grid=$("#promptStudioGrid"); if(!grid)return;
    custom=readCustom();
    const q=($("#promptStudioSearchInput")?.value||"").trim().toLowerCase();
    const items=[...prompts,...custom.map(x=>({...x,category:x.category||"custom",isCustom:true}))];
    const shown=items.filter(x=>(category==="all"||(category==="custom"?x.isCustom:x.category===category))&&(!q||[x.name,x.description,x.category,x.prompt].join(" ").toLowerCase().includes(q)));
    grid.replaceChildren();
    shown.forEach(item=>{
      const card=document.createElement("article");card.className="prompt-template-card";card.dataset.promptCategory=item.category;
      const tag=document.createElement("span");tag.className="prompt-template-category";tag.textContent=item.category;
      const title=document.createElement("strong");title.textContent=item.name;
      const desc=document.createElement("p");desc.textContent=item.description||"Your saved reusable prompt.";
      const actions=document.createElement("div");actions.className="prompt-template-actions";
      const button=(label,action)=>{const b=document.createElement("button");b.type="button";b.className="btn btn-secondary";b.textContent=label;b.dataset.promptAction=action;b.dataset.promptId=item.id;actions.append(b);};
      button("Use prompt","use");button("Copy","copy");
      if(item.isCustom){button("Edit","edit");button("Delete","delete");}else button("Save","save");
      card.append(tag,title,desc,actions);grid.append(card);
    });
    if(!shown.length){const empty=document.createElement("div");empty.className="prompt-library-empty";empty.textContent=q?"No prompts match your search. Try another keyword or category.":category==="custom"?"You haven't saved any prompts yet. Browse All Templates and tap Save to build your own library.":"No prompts in this category yet.";grid.append(empty);}
    $$("[data-prompt-cat]").forEach(b=>{const active=b.dataset.promptCat===category;b.classList.toggle("active",active);b.setAttribute("aria-selected",String(active));});
  }
  function toast(message){const n=$("#toastRegion");if(n){n.textContent=message;n.classList.add("visible");setTimeout(()=>n.classList.remove("visible"),2200);}}
  async function copyText(value){try{await navigator.clipboard.writeText(value);return true;}catch{const t=document.createElement("textarea");t.value=value;t.style.position="fixed";t.style.opacity="0";document.body.append(t);t.select();const ok=document.execCommand("copy");t.remove();return ok;}}
  document.addEventListener("click",async event=>{
    const tab=event.target.closest("[data-prompt-cat]");
    if(tab){event.preventDefault();event.stopImmediatePropagation();category=tab.dataset.promptCat;render();return;}
    const action=event.target.closest("[data-prompt-action]");
    if(!action)return;
    event.preventDefault();event.stopImmediatePropagation();
    const id=action.dataset.promptId;
    const item=[...prompts,...custom].find(x=>x.id===id);
    if(!item)return;
    if(action.dataset.promptAction==="use"){
      const input=$("#composerInput");if(input){input.value=item.prompt;input.dispatchEvent(new Event("input",{bubbles:true}));input.focus();}
      const modal=$("#promptStudioModal");modal?.classList.add("hidden");modal?.setAttribute("aria-hidden","true");
    }else if(action.dataset.promptAction==="copy"){
      toast(await copyText(item.prompt)?"Prompt copied.":"Clipboard access was blocked.");
    }else if(action.dataset.promptAction==="save"){
      if(!custom.some(x=>x.id===id)){custom.unshift({...item,id:"saved-"+id,isCustom:true});if(saveCustom()){render();toast("Prompt saved to My Saved Prompts.");}else toast("Could not save this prompt on the device.");}
    }else if(action.dataset.promptAction==="edit"){
      $("#editPromptIdInput").value=item.id;$("#newPromptTitleInput").value=item.name;$("#newPromptContentInput").value=item.prompt;$("#newPromptCategorySelect").value=item.category||"custom";$("#promptEditorForm")?.classList.remove("hidden");
    }else if(action.dataset.promptAction==="delete"){
      if(await window.confirm("Delete this saved prompt?")){custom=custom.filter(x=>x.id!==id);if(saveCustom()){render();toast("Prompt deleted.");}}
    }
  },true);
  document.addEventListener("input",event=>{if(event.target?.id==="promptStudioSearchInput")render();},true);
  $("#toggleNewPromptFormBtn")?.addEventListener("click",()=>{
    $("#editPromptIdInput").value="";
    $("#newPromptTitleInput").value="";
    $("#newPromptContentInput").value="";
    $("#newPromptCategorySelect").value="custom";
    $("#promptEditorForm")?.classList.remove("hidden");
  });
  $("#cancelPromptFormBtn")?.addEventListener("click",()=>{
    $("#editPromptIdInput").value="";
    $("#promptEditorForm")?.classList.add("hidden");
  });
  $("#savePromptTemplateBtn")?.addEventListener("click",event=>{
    event.preventDefault();
    const name=$("#newPromptTitleInput")?.value.trim();
    const prompt=$("#newPromptContentInput")?.value.trim();
    if(!name||!prompt){toast("Enter a template name and prompt first.");return;}
    const id=$("#editPromptIdInput")?.value.trim();
    custom=readCustom();
    const existing=custom.find(item=>item.id===id);
    const item={...(existing||{}),id:id||(crypto.randomUUID&&crypto.randomUUID())||String(Date.now()),name,prompt,category:$("#newPromptCategorySelect")?.value||"custom",description:existing?.description||"Your saved reusable prompt."};
    if(id)custom=custom.map(existingItem=>existingItem.id===id?item:existingItem);
    else custom.unshift(item);
    if(!saveCustom()){toast("Could not save this prompt on the device.");return;}
    $("#editPromptIdInput").value="";
    $("#promptEditorForm")?.classList.add("hidden");
    render();
    toast(id?"Template updated.":"Template saved.");
  });
  window.RainbowPromptLibrary=Object.freeze({
    render,
    clear:()=>{custom=[];try{localStorage.removeItem(KEY);}catch{}render();}
  });
  const modal=$("#promptStudioModal");
  if(modal){new MutationObserver(()=>{if(!modal.classList.contains("hidden"))render();}).observe(modal,{attributes:true,attributeFilter:["class"]});}
  render();
  window.addEventListener("pageshow",render);
})();
