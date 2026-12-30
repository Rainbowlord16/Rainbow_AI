
      (() => {
        "use strict";

        const $ = (selector, root = document) => root.querySelector(selector);
        const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
        // Emergency-safe profile entry point. Capture the click before optional
        // workspace modules can interfere with the regular button handler.
        document.addEventListener("click", event => {
          const trigger = event.target instanceof Element ? event.target.closest("#editProfileBtn") : null;
          if (!trigger) return;
          event.preventDefault();
          event.stopImmediatePropagation();
          try { if (typeof syncProfile === "function") syncProfile(); }
          catch (error) { console.error("Profile preview sync failed:", error); }
          const modal = document.getElementById("profileModal");
          if (!modal) return;
          modal.classList.remove("hidden");
          modal.setAttribute("aria-hidden", "false");
          modal.style.display = "flex";
          const first = modal.querySelector("input,button,select,textarea,[tabindex]:not([tabindex='-1'])");
          first?.focus({ preventScroll: true });
        }, true);


        const MODEL = "Rainbow-AI-Unified-12B";
        const DEFAULT_GATEWAY = "https://holy-mode-e139.herish-kondeti.workers.dev";
        const STORAGE_KEY = "rainbow_ai_part3_state";
        const DEFAULT_REQUEST_TIMEOUT = 45000;

        const state = {
          gateway: DEFAULT_GATEWAY,
          gatewayMode: "fastapi",
          requestTimeout: DEFAULT_REQUEST_TIMEOUT,
          conversations: [],
          activeId: null,
          busy: false,
          controller: null,
          activeGeneration: null,
          theme: "dark",
          studyMode: false,
          canvasOpen: false,
          unlockedIds: new Set(),
          pendingEdit: null,
        };

        const el = {
          input: $("#composerInput"),
          messages: $("#messagesList"),
          history: $("#chatHistoryList"),
          welcome: $("#welcomeScreen"),
          title: $("#activeChatTitle"),
          model: $("#modelSelect"),
          gateway: $("#gatewayUrlInput"),
          status: $("#gatewayStatusText"),
          statusDot: $("#gatewayStatusDot"),
          send: $("#sendMessageBtn") || $("#sendBtn"),
          scroll: $("#chatScrollContainer"),
          announce: $("#srAnnouncer"),
          toast: $("#toastRegion"),
        };

        // Receive a contextual handoff from another Rainbow ecosystem page.
        try {
          const handoff = JSON.parse(localStorage.getItem("rainbow:handoff:v1") || "null");
          if (handoff && typeof handoff.prompt === "string" && el.input) {
            el.input.value = handoff.prompt.slice(0, 8000);
            el.input.placeholder = "Your page context is ready — review it and send when you’re ready.";
            el.input.dispatchEvent(new Event("input", { bubbles: true }));
            localStorage.removeItem("rainbow:handoff:v1");
          }
        } catch (handoffError) {
          console.warn("Rainbow page handoff could not be restored:", handoffError);
        }

let rainbowFileChunks=[];
function indexRainbowText(name,text){const clean=String(text||"").slice(0,120000),size=1100,overlap=180;for(let i=0;i<clean.length;i+=size-overlap){const chunk=clean.slice(i,i+size);if(chunk.trim())rainbowFileChunks.push({name,text:chunk});}if(rainbowFileChunks.length>180)rainbowFileChunks=rainbowFileChunks.slice(-180);}
function retrieveRainbowContext(query){const terms=String(query).toLowerCase().match(/[a-z0-9]{3,}/g)||[];if(!terms.length||!rainbowFileChunks.length)return "";const ranked=rainbowFileChunks.map(c=>{const hay=c.text.toLowerCase();let score=0;for(const term of terms){const count=hay.split(term).length-1;if(count)score+=Math.min(count,4)*(term.length>6?2:1);}return {...c,score};}).filter(c=>c.score>0).sort((a,b)=>b.score-a.score).slice(0,4);return ranked.map(c=>"SOURCE "+c.name+":\n"+c.text).join("\n\n---\n\n");}
window.RainbowWorkspace=window.RainbowWorkspace||{};window.RainbowWorkspace.documents={retrieve:retrieveRainbowContext,list:()=>[...new Set(rainbowFileChunks.map(x=>x.name))],count:()=>rainbowFileChunks.length,add:indexRainbowText};
const secondaryWrap=document.createElement("div");secondaryWrap.className="form-group";secondaryWrap.innerHTML='<label class="form-label" for="secondaryGatewayInput">Optional backup gateway</label><input id="secondaryGatewayInput" class="form-input" type="url" placeholder="https://your-backup-gateway.example"><p class="form-help">Used only after a primary network, 502 or 504 failure. Leave blank to disable fallback.</p>';const gatewayPanel=$("#settingsTabGateway");if(gatewayPanel){const primary=$("#gatewayUrlInput")?.closest(".form-group");if(primary)primary.after(secondaryWrap);else gatewayPanel.appendChild(secondaryWrap);}const secondaryInput=$("#secondaryGatewayInput");if(secondaryInput){try{secondaryInput.value=localStorage.getItem("rainbow_ai_secondary_gateway")||"";}catch{}secondaryInput.addEventListener("change",()=>{const value=secondaryInput.value.trim();if(!value){localStorage.removeItem("rainbow_ai_secondary_gateway");notify("Backup gateway disabled.");return;}try{const safe=safeGateway(value);localStorage.setItem("rainbow_ai_secondary_gateway",safe);secondaryInput.value=safe;notify("Backup gateway saved on this device.");}catch(e){notify(e.message);}});}
async function requestGatewayWithFallback(prompt,signal,personaOverride=null,attachments=[]){try{return await requestGateway(prompt,signal,personaOverride,null,attachments);}catch(error){if(signal?.aborted||error.name==="AbortError")throw error;const eligible=[502,503,504].includes(error.status)||error.name==="TimeoutError"||error.name==="TypeError"||/failed to fetch|network/i.test(error.message||"");let backup="";try{backup=localStorage.getItem("rainbow_ai_secondary_gateway")||"";}catch{}if(!eligible||!backup)throw error;let safeBackup;try{safeBackup=safeGateway(backup);}catch{throw error;}const primary=safeGateway(el.gateway?.value.trim()||state.gateway||DEFAULT_GATEWAY);if(safeBackup===primary)throw error;setStatus("Trying backup gateway…",null);return requestGateway(prompt,signal,personaOverride,safeBackup,attachments);}}
const powerBar=document.createElement("div");powerBar.className="rainbow-power-tools";powerBar.innerHTML='<label class="form-help">Output <select id="rainbowOutputMode" class="form-select"><option value="normal">Normal</option><option value="markdown">Markdown</option><option value="json">Strict JSON</option><option value="diagram">Mermaid diagram</option></select></label><label class="form-help"><input id="rainbowRelayToggle" type="checkbox"> Agent relay</label><label class="form-help"><input id="rainbowAutoSpeak" type="checkbox"> Speak replies</label><button id="rainbowPolishBtn" class="composer-tool-btn" type="button">Polish prompt</button><button id="rainbowBranchBtn" class="composer-tool-btn" type="button">Fork latest turn</button>';const composerBox=$("#composerBox");if(composerBox)composerBox.insertBefore(powerBar,composerBox.querySelector(".composer-toolbar"));
const svgActionIcons={polish:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-rw-icon="polish"><path d="m12 3 1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="m19 15 .8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8L19 15Z"/></svg>',fork:'<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" data-rw-icon="fork"><path d="M6 3v12a4 4 0 0 0 4 4h2"/><path d="m14 15 4 4-4 4"/><circle cx="6" cy="5" r="2"/><circle cx="18" cy="5" r="2"/><path d="M6 7c0 5 12 0 12-2"/></svg>'};
const polishBtn=powerBar.querySelector("#rainbowPolishBtn"),forkBtn=powerBar.querySelector("#rainbowBranchBtn");if(polishBtn)polishBtn.innerHTML=svgActionIcons.polish+'<span>Polish prompt</span>';if(forkBtn)forkBtn.innerHTML=svgActionIcons.fork+'<span>Fork latest turn</span>';
function novaMood(mood,label){const a=$("#novaAvatar");if(a)a.dataset.mood=mood;const l=$("#novaMoodLabel");if(l)l.textContent=label||({idle:"Nova is ready to learn with you!",listening:"I'm listening…",thinking:"Nova is thinking…",speaking:"Nova is speaking!"}[mood]||"Nova is here!");const m=$("#novaMouth");if(m)m.setAttribute("d",mood==="speaking"?"M76 116q14 23 28 0":"M76 119q14 14 28 0");}
function speakText(text,who){if(!("speechSynthesis"in window))return notify("Speech output is not supported in this browser.");window.speechSynthesis.cancel();const clean=String(text).replace(/[#*_>]/g," ").slice(0,5000);const u=new SpeechSynthesisUtterance(clean);u.lang=navigator.language||"en-US";u.rate=.96;u.onstart=()=>novaMood("speaking",who+" is speaking.");u.onend=()=>novaMood("idle");u.onerror=()=>novaMood("idle");window.speechSynthesis.speak(u);}
function openNova(){const log=$("#novaChatLog");if(log&&novaHistory.length&&log.children.length===1&&log.firstElementChild.textContent.startsWith("Hi!")){log.replaceChildren();novaHistory.forEach(m=>{const line=document.createElement("div");line.className="nova-line "+(m.role==="user"?"user":"");line.textContent=m.text||"";log.appendChild(line);});}$("#novaDrawer")?.classList.add("open");$("#novaOverlay")?.classList.add("open");$("#novaDrawer")?.setAttribute("aria-hidden","false");$("#novaInput")?.focus();}
function closeNova(){novaController?.abort();$("#novaDrawer")?.classList.remove("open");$("#novaOverlay")?.classList.remove("open");$("#novaDrawer")?.setAttribute("aria-hidden","true");if(novaRecognition){try{novaRecognition.stop();}catch{}novaRecognition=null;}novaMood("idle");}
let novaRecognition=null,novaController=null,novaBusy=false;$("#openNovaBtn")?.addEventListener("click",openNova);$("#openNovaSidebarBtn")?.addEventListener("click",()=>{openNova();if(window.innerWidth<=1024)$("#sidebar")?.classList.remove("open");});$("#closeNovaBtn")?.addEventListener("click",closeNova);$("#novaOverlay")?.addEventListener("click",closeNova);
let novaHistory=[];try{novaHistory=JSON.parse(localStorage.getItem("rainbow_nova_history_v1")||"[]");if(!Array.isArray(novaHistory))novaHistory=[];}catch{novaHistory=[];}function novaLog(role,text){const log=$("#novaChatLog");if(!log)return;const line=document.createElement("div");line.className="nova-line "+(role==="user"?"user":"");line.textContent=text;log.appendChild(line);log.scrollTop=log.scrollHeight;novaHistory.push({role,text});try{localStorage.setItem("rainbow_nova_history_v1",JSON.stringify(novaHistory.slice(-80)));}catch{}}
async function askNova(text){
  text=String(text||"").trim();
  if(!text)return;
  if(state.busy||novaBusy)return notify("Wait for the current Rainbow AI or Nova request to finish.");
  novaBusy=true;
  const controller=new AbortController();
  novaController=controller;
  const timeoutMs=Math.min(120000,Math.max(10000,Number($("#requestTimeoutInput")?.value||45)*1000));
  let timedOut=false;
  const timeout=setTimeout(()=>{timedOut=true;controller.abort();},timeoutMs);
  novaLog("user",text);
  $("#novaInput").value="";
  novaMood("thinking");
  const level=$("#novaLevel")?.value||"Curious explorer (8–10)";
  const topic=$("#novaTopic")?.value||"Surprise me";
  const prompt="[NOVA LEARNING MODE] You are Nova, a warm age-appropriate learning companion. Learner level: "+level+". Topic: "+topic+". Explain in short encouraging steps, use safe examples, ask one small check-for-understanding question, never request personal details, and do not give dangerous instructions. User: "+text;
  try{
    const answer=await requestGatewayWithFallback(prompt,controller.signal,"nova");
    if(controller.signal.aborted)return;
    novaLog("assistant",answer);
    novaMood("idle");
    if($("#novaSpeakToggle")?.checked)speakText(answer,"Nova");
    if($("#novaHandsFree")?.checked)setTimeout(()=>{if($("#novaDrawer")?.classList.contains("open"))startNovaMic();},450);
  }catch(error){
    if(timedOut)novaLog("assistant","Nova's request timed out. Check the gateway or increase the timeout in Settings.");
    else if(!controller.signal.aborted)novaLog("assistant","I couldn't reach the learning engine: "+error.message);
    novaMood("idle");
  }finally{
    clearTimeout(timeout);
    if(novaController===controller)novaController=null;
    novaBusy=false;
  }
}
$("#novaSendBtn")?.addEventListener("click",()=>askNova($("#novaInput")?.value||""));$("#novaInput")?.addEventListener("keydown",e=>{if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();askNova(e.currentTarget.value);}});
function startNovaMic(){const SR=window.SpeechRecognition||window.webkitSpeechRecognition;if(!SR)return notify("Voice input is unavailable in this browser.");if(novaRecognition){const previous=novaRecognition;novaRecognition=null;try{previous.stop();}catch(error){console.warn("Nova voice input could not stop cleanly.",error);}novaMood("idle");return;}let instance=null;try{instance=new SR();novaRecognition=instance;instance.lang=navigator.language||"en-US";instance.interimResults=false;instance.continuous=false;novaMood("listening");instance.onresult=e=>{if(novaRecognition!==instance)return;const t=e.results?.[0]?.[0]?.transcript||"";if(t)askNova(t);};instance.onerror=e=>{if(novaRecognition!==instance)return;novaMood("idle");notify(e.error==="not-allowed"?"Allow microphone access to use Nova voice.":"Nova voice input failed.");};instance.onend=()=>{if(novaRecognition===instance){novaRecognition=null;if(!$("#novaHandsFree")?.checked)novaMood("idle");}};instance.start();}catch(error){if(novaRecognition===instance)novaRecognition=null;novaMood("idle");console.warn("Nova voice input could not start.",error);notify("Could not start Nova voice input. Check microphone permission.");}}
$("#novaMicBtn")?.addEventListener("click",startNovaMic);$("#novaStopSpeak")?.addEventListener("click",()=>{window.speechSynthesis?.cancel();novaMood("idle");});
$("#rainbowPolishBtn")?.addEventListener("click",()=>{if(!el.input?.value.trim())return notify("Write a prompt first.");const raw=el.input.value.trim();el.input.value="Act as a knowledgeable, careful assistant.\nTask: "+raw+"\nState assumptions, organize the answer clearly, include practical examples, and mention important limitations.";el.input.dispatchEvent(new Event("input",{bubbles:true}));notify("Prompt polished. Review it before sending.");});
$("#rainbowBranchBtn")?.addEventListener("click",()=>{const c=activeConversation();if(!c||!c.messages.length)return notify("There is no conversation to branch.");const fork={...c,id:crypto.randomUUID?crypto.randomUUID():String(Date.now()),title:(c.title||"Chat")+" — Branch",messages:c.messages.map(m=>({...m})),pinned:false,createdAt:Date.now(),branchOf:c.id};state.conversations.unshift(fork);state.activeId=fork.id;save();renderAll();notify("A separate branch was created; the original chat is preserved.");});

        // Centered Rainbow AI dialogs for alerts, confirmations, and text prompts.
        let activeRainbowDialogCancel = null;
        function rainbowDialog(message, mode = "alert", defaultValue = "") {
          return new Promise(resolve => {
            // Resolve an older dialog before replacing it; never leave its promise pending.
            activeRainbowDialogCancel?.();
            const previouslyFocused = document.activeElement instanceof HTMLElement ? document.activeElement : null;
            const backdrop = document.createElement("div");
            backdrop.id = "rainbowAlertBackdrop";
            backdrop.className = "rainbow-alert-backdrop";
            const card = document.createElement("section");
            card.className = "rainbow-alert-card";
            card.setAttribute("role", mode === "alert" ? "alertdialog" : "dialog");
            card.setAttribute("aria-modal", "true");
            card.setAttribute("aria-labelledby", "rainbowAlertTitle");
            card.setAttribute("aria-describedby", "rainbowAlertMessage");
            const title = document.createElement("h2");
            title.id = "rainbowAlertTitle";
            title.textContent = "Rainbow AI";
            const body = document.createElement("p");
            body.id = "rainbowAlertMessage";
            body.textContent = String(message ?? "");
            card.append(title, body);
            let field = null;
            if (mode === "prompt" || mode === "password") {
              field = document.createElement("input");
              field.type = mode === "password" ? "password" : "text";
              field.autocomplete = mode === "password" ? "current-password" : "off";
              field.className = "form-input rainbow-alert-input";
              field.value = defaultValue || "";
              field.placeholder = mode === "password" ? "Enter chat passphrase" : "";
              field.setAttribute("aria-label", mode === "password" ? "Chat passphrase" : "Enter a value");
              card.appendChild(field);
            }
            const actions = document.createElement("div");
            actions.className = "rainbow-alert-actions";
            let settled = false;
            const cancelValue = mode === "alert" ? undefined : mode === "confirm" ? false : null;
            const finish = value => {
              if (settled) return;
              settled = true;
              if (activeRainbowDialogCancel === cancelActive) activeRainbowDialogCancel = null;
              document.removeEventListener("keydown", onKey, true);
              backdrop.remove();
              if (previouslyFocused?.isConnected) previouslyFocused.focus();
              resolve(value);
            };
            const cancelActive = () => finish(cancelValue);
            const onKey = event => {
              if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                finish(cancelValue);
                return;
              }
              if (event.key === "Enter" && (mode === "prompt" || mode === "password") && event.target === field) {
                event.preventDefault();
                finish(field.value);
                return;
              }
              if (event.key !== "Tab") return;
              const focusable = [...card.querySelectorAll('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href],[tabindex]:not([tabindex="-1"])')].filter(node => node.getClientRects().length);
              if (!focusable.length) {
                event.preventDefault();
                card.focus();
                return;
              }
              const first = focusable[0], last = focusable[focusable.length - 1];
              if (event.shiftKey && (document.activeElement === first || !card.contains(document.activeElement))) {
                event.preventDefault();
                last.focus();
              } else if (!event.shiftKey && (document.activeElement === last || !card.contains(document.activeElement))) {
                event.preventDefault();
                first.focus();
              }
            };
            if (mode !== "alert") {
              const cancel = document.createElement("button");
              cancel.type = "button";
              cancel.className = "btn btn-secondary";
              cancel.textContent = "Cancel";
              cancel.addEventListener("click", () => finish(cancelValue));
              actions.appendChild(cancel);
            }
            const ok = document.createElement("button");
            ok.type = "button";
            ok.textContent = mode === "confirm" ? "Continue" : mode === "prompt" ? "Save" : mode === "password" ? "Unlock" : "OK";
            ok.addEventListener("click", () => finish(mode === "prompt" || mode === "password" ? field.value : mode === "confirm" ? true : undefined));
            actions.appendChild(ok);
            card.appendChild(actions);
            backdrop.appendChild(card);
            document.body.appendChild(backdrop);
            backdrop.addEventListener("click", event => {
              if (event.target === backdrop) finish(cancelValue);
            });
            activeRainbowDialogCancel = cancelActive;
            document.addEventListener("keydown", onKey, true);
            (field || ok).focus();
          });
        }
        window.alert = function(message) { void rainbowDialog(message, "alert"); };
        window.confirm = function(message) { return rainbowDialog(message, "confirm"); };
        window.prompt = function(message, defaultValue = "") { return rainbowDialog(message, "prompt", defaultValue); };
        window.rainbowPassword = function(message) { return rainbowDialog(message, "password"); };

        function heartfeltErrorMessage(message) {
          const detail = String(message || "An unexpected issue interrupted this step.").trim();
          const looksLikeError = /error|failed|invalid|unable|cannot|can't|missing|unavailable|denied|blocked|timed out|not valid|not found|must be|limit reached|exceeds|exceed|requires|problem|could not|no file|empty|unsupported|not connected|not configured|not implemented|offline|HTTP\s*\d{3}|returned an incomplete|cancelled by the browser/i.test(detail);
          if (!looksLikeError || detail.startsWith("I’m sorry —")) return detail;
          return detail + " Check your connection or relevant settings, then try again. If the problem continues, note what you were doing and include this message when requesting help.";
        }

        function notify(message) {
          const displayMessage = heartfeltErrorMessage(message);
          if (el.toast) {
            el.toast.textContent = "";
            const item = document.createElement("div");
            item.className = "toast";
            item.setAttribute("role", "status");
            item.setAttribute("aria-live", "polite");
            item.textContent = displayMessage;
            el.toast.appendChild(item);
            setTimeout(() => item.remove(), displayMessage.startsWith("I’m sorry —") ? 10000 : 4000);
          } else {
            console.info("[Rainbow AI]", displayMessage);
          }

          if (el.announce) el.announce.textContent = displayMessage;
        }

        function setStatus(message, online = null) {
          if (el.status) el.status.textContent = message;

          if (el.statusDot && online !== null) {
            el.statusDot.classList.toggle("online", online);
            el.statusDot.classList.toggle("offline", !online);
          }
        }

        function activeConversation() {
          return state.conversations.find((c) => c.id === state.activeId);
        }

        let showHiddenChats=false;
        const historyTools=document.createElement("div");historyTools.className="history-tools hide-on-collapse";
        historyTools.innerHTML='<button type="button" id="toggleHiddenChatsBtn" class="history-tools-btn">Show hidden chats</button>';
        if(el.history?.parentNode)el.history.parentNode.insertBefore(historyTools,el.history);
        historyTools.querySelector("#toggleHiddenChatsBtn")?.addEventListener("click",()=>{showHiddenChats=!showHiddenChats;historyTools.querySelector("button").textContent=showHiddenChats?"Back to chat history":"Show hidden chats";renderHistory();});
        function historyIcon(path){const ns="http://www.w3.org/2000/svg",icon=document.createElementNS(ns,"svg");icon.setAttribute("viewBox","0 0 24 24");icon.setAttribute("width","15");icon.setAttribute("height","15");icon.setAttribute("fill","none");icon.setAttribute("stroke","currentColor");icon.setAttribute("stroke-width","1.8");icon.setAttribute("stroke-linecap","round");icon.setAttribute("stroke-linejoin","round");icon.setAttribute("aria-hidden","true");const shape=document.createElementNS(ns,"path");shape.setAttribute("d",path);icon.appendChild(shape);return icon;}
        function historyAction(label,path,handler){const button=document.createElement("button");button.type="button";button.className="history-action-btn";button.title=label;button.setAttribute("aria-label",label);button.appendChild(historyIcon(path));button.addEventListener("click",handler);return button;}
        async function hashChatPassphrase(passphrase,salt,legacy=false,iterations=310000){if(!window.crypto?.subtle)throw new Error("Chat locking requires Web Crypto support in a secure browser context.");const actualSalt=salt||Array.from(crypto.getRandomValues(new Uint8Array(16)),b=>b.toString(16).padStart(2,"0")).join("");let digest;if(legacy){digest=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(actualSalt+":"+passphrase));}else{const key=await crypto.subtle.importKey("raw",new TextEncoder().encode(passphrase),"PBKDF2",false,["deriveBits"]);digest=await crypto.subtle.deriveBits({name:"PBKDF2",hash:"SHA-256",salt:Uint8Array.from(actualSalt.match(/.{2}/g),x=>parseInt(x,16)),iterations:Math.min(310000,Math.max(100000,Number.isSafeInteger(iterations)?iterations:310000))},key,256);}return{salt:actualSalt,hash:Array.from(new Uint8Array(digest),b=>b.toString(16).padStart(2,"0")).join(""),algorithm:legacy?"SHA-256-legacy":"PBKDF2-SHA-256",iterations:legacy?1:310000};}
        async function unlockConversation(chat){if(!chat?.locked||state.unlockedIds.has(chat.id))return true;const pass=await window.rainbowPassword('Enter the passphrase for "'+(chat.title||"this chat")+'".');if(pass===null)return false;const legacy=chat.lockAlgorithm!=="PBKDF2-SHA-256";const result=await hashChatPassphrase(pass,chat.lockSalt,legacy,chat.lockIterations);if(result.hash!==chat.lockHash){notify("Incorrect chat passphrase.");return false;}if(legacy){const upgraded=await hashChatPassphrase(pass);chat.lockSalt=upgraded.salt;chat.lockHash=upgraded.hash;chat.lockAlgorithm=upgraded.algorithm;chat.lockIterations=upgraded.iterations;save();notify("Chat unlocked and its passphrase protection upgraded.");}state.unlockedIds.add(chat.id);return true;}
        async function toggleChatLock(id){const chat=state.conversations.find(c=>c.id===id);if(!chat)return;if(chat.locked){if(!state.unlockedIds.has(id)){if(await unlockConversation(chat)){state.activeId=id;save();renderAll();}return;}state.unlockedIds.delete(id);if(state.activeId===id){state.activeId=state.conversations.find(c=>!c.hidden&&c.id!==id&&(!c.locked||state.unlockedIds.has(c.id)))?.id||null;if(!state.activeId)newConversation();}save();renderAll();notify("Chat locked.");return;}const pass=await window.rainbowPassword("Create a passphrase for this chat (at least 4 characters).");if(pass===null)return;if(pass.length<4)return notify("Use at least 4 characters for the passphrase.");const confirmPass=await window.rainbowPassword("Confirm your chat passphrase.");if(confirmPass===null)return;if(pass!==confirmPass)return notify("The passphrases did not match.");try{const secured=await hashChatPassphrase(pass);chat.lockSalt=secured.salt;chat.lockHash=secured.hash;chat.lockAlgorithm=secured.algorithm;chat.lockIterations=secured.iterations;chat.locked=true;state.unlockedIds.delete(id);if(state.activeId===id){state.activeId=state.conversations.find(c=>!c.hidden&&c.id!==id&&(!c.locked||state.unlockedIds.has(c.id)))?.id||null;if(!state.activeId)newConversation();}save();renderAll();notify("This chat is now hidden behind its passphrase in Rainbow AI. Please note: its saved messages are not encrypted in your browser storage.");}catch(error){notify(error.message||"Could not lock this chat.");}}
        function toggleChatHidden(id){const chat=state.conversations.find(c=>c.id===id);if(!chat)return;chat.hidden=!chat.hidden;if(chat.hidden&&state.activeId===id){state.activeId=state.conversations.find(c=>!c.hidden&&c.id!==id&&(!c.locked||state.unlockedIds.has(c.id)))?.id||null;if(!state.activeId)newConversation();}save();renderAll();notify(chat.hidden?"Chat hidden from the main history.":"Chat restored to the main history.");}

        function save() {
          try {
            localStorage.setItem(
              STORAGE_KEY,
              JSON.stringify({
                conversations: state.conversations,
                activeId: state.activeId,
                gateway: state.gateway,
                gatewayMode: state.gatewayMode,
                requestTimeout: state.requestTimeout,
                theme: state.theme,
                studyMode: state.studyMode,
              }),
            );
          } catch (error) {
            console.warn("Rainbow AI could not save local data.", error);
            notify("Could not save chat history. Browser storage may be full.");
          }
        }

        function load() {
          try {
            const raw = localStorage.getItem(STORAGE_KEY);
            if (!raw) return;

            const saved = JSON.parse(raw);
            if (Array.isArray(saved.conversations)) {
              // Normalize stored data and discard duplicate or unusable IDs before chat actions rely on them.
              const seenConversationIds = new Set();
              state.conversations = saved.conversations
                .filter((c) => {
                  if (!c || typeof c.id !== "string" || !c.id.trim() || c.id.length > 128 || !Array.isArray(c.messages) || seenConversationIds.has(c.id)) return false;
                  seenConversationIds.add(c.id);
                  return true;
                })
                .map((c) => ({
                  ...c,
                  title: typeof c.title === "string" && c.title.trim() ? c.title : "New Conversation",
                  messages: c.messages
                    .filter((m) => m && (m.role === "user" || m.role === "assistant") && typeof m.content === "string")
                    .map((m) => ({ role: m.role, content: m.content })),
                  pinned: Boolean(c.pinned),
                  hidden: Boolean(c.hidden),
                  locked: Boolean(c.locked && typeof c.lockSalt === "string" && /^[a-f0-9]{32}$/i.test(c.lockSalt) && typeof c.lockHash === "string" && /^[a-f0-9]{64}$/i.test(c.lockHash)),
                  lockSalt: typeof c.lockSalt === "string" && /^[a-f0-9]{32}$/i.test(c.lockSalt) ? c.lockSalt : "",
                  lockHash: typeof c.lockHash === "string" && /^[a-f0-9]{64}$/i.test(c.lockHash) ? c.lockHash : "",
                  lockAlgorithm: c.lockAlgorithm === "PBKDF2-SHA-256" ? c.lockAlgorithm : "SHA-256-legacy",
                  lockIterations: c.lockAlgorithm === "PBKDF2-SHA-256" && Number.isSafeInteger(c.lockIterations) && c.lockIterations >= 100000 ? Math.min(310000, c.lockIterations) : 1,
                  titleGenerated: Boolean(c.titleGenerated),
                  titleAttempted: Boolean(c.titleAttempted),
                  createdAt: Number.isFinite(c.createdAt) ? c.createdAt : Date.now(),
                }));
            }

            if (typeof saved.activeId === "string")
              state.activeId = saved.activeId;
            // A deleted or malformed active ID must not leave the app pointing at a nonexistent chat.
            if (!state.conversations.some((conversation) => conversation.id === state.activeId))
              state.activeId = state.conversations[0]?.id || null;
            // The active Colab tunnel is the source of truth. Ignore stale browser backups.
            state.gateway = DEFAULT_GATEWAY;
            // Migrate legacy chat preferences to the current Rainbow FastAPI adapter.
            state.gatewayMode = "fastapi";
            if (Number.isFinite(saved.requestTimeout))
              state.requestTimeout = Math.min(120000, Math.max(10000, saved.requestTimeout));
            // Prefer the dedicated theme preference, while migrating older saved state.
            let persistedTheme = null;
            try { persistedTheme = localStorage.getItem(THEME_STORAGE_KEY); } catch {}
            if (!["dark", "midnight", "light", "aurora", "nebula", "sakura", "forest", "ember", "arctic", "prism"].includes(persistedTheme)) {
              try {
                const legacyTheme = localStorage.getItem("rainbow_theme");
                if (["dark", "midnight", "light", "aurora", "nebula", "sakura", "forest", "ember", "arctic", "prism"].includes(legacyTheme)) persistedTheme = legacyTheme;
              } catch {}
            }
            if (["dark", "midnight", "light", "aurora", "nebula", "sakura", "forest", "ember", "arctic", "prism"].includes(persistedTheme)) {
              state.theme = persistedTheme;
            } else if (["dark", "midnight", "light", "aurora", "nebula", "sakura", "forest", "ember", "arctic", "prism"].includes(saved.theme)) {
              state.theme = saved.theme;
            }
            state.studyMode = Boolean(saved.studyMode);
          } catch (error) {
            console.warn("Could not restore Rainbow AI history.", error);
          }
        }

        function setPromptEditMode(enabled) {
          if (el.input) el.input.placeholder = enabled ? "Correct the prompt, then choose Save & Regenerate" : "Message Rainbow AI…";
          const label = el.send?.querySelector("span");
          if (label) label.textContent = enabled ? "Save & Regenerate" : "Send";
          if (el.send) {
            el.send.setAttribute("aria-label", enabled ? "Save edited prompt and regenerate response" : "Send message");
            el.send.title = enabled ? "Save edited prompt and regenerate the response" : "Send message";
          }
          const keyboardHint = document.getElementById("composerKeyboardHint");
          if (keyboardHint) keyboardHint.textContent = enabled
            ? "Enter to save and regenerate · Shift+Enter for a new line · Escape to cancel"
            : "Enter to send · Shift+Enter for a new line · Press ? for shortcuts";
        }

        function newConversation() {
          state.pendingEdit=null;
          setPromptEditMode(false);
          const conversation = {
            id: crypto.randomUUID
              ? crypto.randomUUID()
              : String(Date.now()) + Math.random().toString(36).slice(2),
            title: "New Conversation",
            messages: [],
            pinned: false,
            createdAt: Date.now(),
          };

          state.conversations.unshift(conversation);
          state.activeId = conversation.id;
          save();
          renderAll();
          el.input?.focus();
          return conversation;
        }

        function ensureConversation() { return activeConversation() || newConversation(); }
        async function renameConversation(id) { const chat=state.conversations.find(c=>c.id===id); if(!chat)return; const title=await window.prompt("Edit chat title:",chat.title||"New Conversation"); if(title===null)return; if(!title.trim())return notify("Chat title cannot be empty."); chat.title=title.trim(); chat.titleUserEdited=true; save(); renderAll(); notify("Chat title updated."); }
        async function deleteConversation(id) { const chat=state.conversations.find(c=>c.id===id); if(!chat)return; if(!await window.confirm('Delete the entire chat "'+(chat.title||"New Conversation")+'"? This cannot be undone.'))return; state.conversations=state.conversations.filter(c=>c.id!==id);state.unlockedIds.delete(id);if(state.pendingEdit?.conversationId===id)state.pendingEdit=null;if(state.activeId===id)state.activeId=state.conversations.find(c=>!c.hidden&&(!c.locked||state.unlockedIds.has(c.id)))?.id||null;if(!state.activeId)newConversation();else{save();renderAll();} notify("Chat deleted."); }
        function renderHistory() {
          if (!el.history) return; el.history.replaceChildren();
          const visibleChats=state.conversations.filter(c=>Boolean(c.hidden)===showHiddenChats);
          if(!visibleChats.length){const empty=document.createElement("div");empty.className="history-empty-note";empty.textContent=showHiddenChats?"No hidden chats.":"No chats yet.";el.history.appendChild(empty);return;}
          for (const conversation of visibleChats) {
            const row=document.createElement("div"); row.className="history-item-row";
            const button=document.createElement("button"); button.type="button"; button.className="history-item"; button.textContent=conversation.title||"New Conversation"; button.title=button.textContent;
            button.setAttribute("aria-current",conversation.id===state.activeId?"true":"false"); if(conversation.id===state.activeId)button.classList.add("active");
            const isGenerating=Boolean(state.busy&&state.activeGeneration?.conversationId===conversation.id);
            if(isGenerating){const indicator=document.createElement("span");indicator.className="bg-generation-indicator";indicator.textContent="Generating";indicator.setAttribute("aria-label","This conversation is generating a response");row.appendChild(button);row.appendChild(indicator);}else row.appendChild(button);
            button.addEventListener("click",async()=>{if(conversation.locked&&!await unlockConversation(conversation))return;state.pendingEdit=null;setPromptEditMode(false);state.activeId=conversation.id;save();renderAll();});
            const lock=historyAction(conversation.locked?(state.unlockedIds.has(conversation.id)?"Lock chat now":"Unlock chat"):"Lock chat","M5 8h14v13H5zM8 8V5a4 4 0 0 1 8 0v3",e=>{e.stopPropagation();toggleChatLock(conversation.id);});const hide=historyAction(showHiddenChats?"Restore chat":"Hide chat",showHiddenChats?"M4 12h16M8 8l-4 4 4 4":"M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.2A10.9 10.9 0 0 1 12 5c5 0 9 7 9 7a14 14 0 0 1-3 3.5",e=>{e.stopPropagation();toggleChatHidden(conversation.id);});
             const edit=document.createElement("button");edit.type="button";edit.className="history-action-btn";edit.textContent="✎";edit.title="Edit chat title";edit.setAttribute("aria-label","Edit chat title");edit.addEventListener("click",e=>{e.stopPropagation();renameConversation(conversation.id);});
            const del=document.createElement("button");del.type="button";del.className="history-action-btn danger";del.textContent="×";del.title="Delete entire chat";del.setAttribute("aria-label","Delete entire chat");del.addEventListener("click",e=>{e.stopPropagation();deleteConversation(conversation.id);});
            row.append(button,lock,hide,edit,del);el.history.appendChild(row);
          }
        }

        async function copyTextToClipboard(value) {
          const text = String(value ?? "");
          try {
            if (navigator.clipboard?.writeText) {
              await navigator.clipboard.writeText(text);
              return true;
            }
          } catch (error) {
            console.warn("Rainbow AI clipboard API was unavailable; trying the compatibility fallback.", error);
          }
          const field = document.createElement("textarea");
          field.value = text;
          field.setAttribute("readonly", "");
          field.setAttribute("aria-hidden", "true");
          field.style.position = "fixed";
          field.style.opacity = "0";
          field.style.pointerEvents = "none";
          field.style.left = "-9999px";
          document.body.appendChild(field);
          field.select();
          field.setSelectionRange(0, field.value.length);
          let copied = false;
          try { copied = document.execCommand("copy"); }
          finally { field.remove(); }
          if (!copied) throw new Error("The browser did not allow clipboard access.");
          return true;
        }

        function renderMessages() {
          if (!el.messages) return;

          const conversation = activeConversation();
          el.messages.replaceChildren();
          if(state.busy&&state.activeGeneration&&state.activeGeneration.conversationId!==conversation?.id){
            const banner=document.createElement("div");banner.className="bg-background-generation-banner";
            banner.textContent="A response is still generating in another chat. You can keep browsing; its result will be saved there.";
            el.messages.appendChild(banner);
          }
          if(conversation?.locked&&!state.unlockedIds.has(conversation.id)){
            if(el.welcome)el.welcome.classList.add("hidden");if(el.title)el.title.textContent="Locked chat";
            const gate=document.createElement("div");gate.className="chat-lock-gate";const heading=document.createElement("h2");heading.textContent="This chat is locked";
            const detail=document.createElement("p");detail.textContent="Enter your passphrase to view this conversation on this device.";
            const unlock=document.createElement("button");unlock.type="button";unlock.className="btn btn-primary";unlock.textContent="Unlock chat";unlock.addEventListener("click",async()=>{if(await unlockConversation(conversation))renderAll();});
            gate.append(heading,detail,unlock);el.messages.appendChild(gate);return;
          }

          if (el.welcome) {
            el.welcome.classList.toggle(
              "hidden",
              Boolean(conversation && conversation.messages.length),
            );
          }

          if (el.title) {
            el.title.textContent = conversation?.title || "New Conversation";
          }

          for (const message of conversation?.messages || []) {
            const row=document.createElement("div");row.className="message-row "+(message.role==="user"?"user-row":"assistant-row");
            const header=document.createElement("div");header.className="message-header";
            if(message.role==="assistant"){const avatar=document.createElement("div");avatar.className="message-avatar assistant-avatar-img";avatar.innerHTML=rainbowAiAvatarSvg();avatar.setAttribute("aria-label","Rainbow AI");header.appendChild(avatar);const companion=document.createElement("span");companion.className="assistant-companion-badge";companion.innerHTML=avatarSvg("butterfly");companion.title="Prism, Rainbow's companion";companion.setAttribute("aria-label","Prism, Rainbow's companion");header.appendChild(companion);}else{const avatar=document.createElement("div");avatar.className="message-avatar user-avatar";const profile=readProfile();if(profile.image){avatar.style.backgroundImage="url("+JSON.stringify(profile.image)+")";avatar.textContent="";}else{avatar.innerHTML=avatarSvg(selectedAvatarCharacter(profile));}header.appendChild(avatar);}
            const label=document.createElement("span");label.className="message-author";label.textContent=message.role==="user"?"You":"Rainbow AI";header.appendChild(label);
            const bubble=document.createElement("div");bubble.className="message-bubble";const content=document.createElement("div");content.className="message-content";
            if(message.role==="assistant"&&typeof window.marked?.parse==="function"&&typeof window.DOMPurify?.sanitize==="function")content.innerHTML=window.DOMPurify.sanitize(window.marked.parse(String(message.content||"")));else content.textContent=String(message.content||"");
            content.querySelectorAll("pre code.language-mermaid").forEach(code=>{const pre=code.closest("pre");if(!pre||pre.parentElement.dataset.diagramReady)return;pre.parentElement.dataset.diagramReady="1";const button=document.createElement("button");button.type="button";button.className="message-action-btn";button.textContent="Render diagram";button.addEventListener("click",()=>{const frame=document.createElement("iframe");frame.title="Mermaid diagram preview";frame.setAttribute("sandbox","allow-scripts");frame.style.cssText="width:100%;min-height:260px;border:1px solid var(--border-default);border-radius:10px;background:white;margin-top:8px";const encoded=encodeURIComponent(code.textContent||"");frame.srcdoc=`<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"><script src="https://cdn.jsdelivr.net/npm/mermaid@11/dist/mermaid.min.js"></scr${"ipt"}></head><body><pre class="mermaid" id="diagram"></pre><script>mermaid.initialize({startOnLoad:false,securityLevel:"strict"});document.getElementById("diagram").textContent=decodeURIComponent("${encoded}");mermaid.run();</scr${"ipt"}>

<style id="rainbow-original-logo-final-sizing">
/* Use the real supplied artwork, with a larger display area and no forced square crop. */
#appShell:not(.sidebar-collapsed) .sidebar-header,
#appShell:not(.sidebar-collapsed) .sidebar-header .brand-logo-btn{
 height:112px!important;min-height:112px!important;
}
#appShell:not(.sidebar-collapsed) .sidebar-header .brand-logo-btn{
 width:auto!important;max-width:calc(100% - 54px)!important;flex:1 1 auto!important;
 padding:4px 2px!important;overflow:visible!important;
}
#appShell:not(.sidebar-collapsed) .sidebar-header .brand-icon{
 display:flex!important;align-items:center!important;justify-content:flex-start!important;
 width:100%!important;max-width:450px!important;height:104px!important;min-height:104px!important;
 flex:1 1 450px!important;overflow:visible!important;background:transparent!important;
 border:0!important;border-radius:0!important;box-shadow:none!important;
}
#appShell:not(.sidebar-collapsed) .sidebar-header .brand-logo-lockup{
 display:block!important;width:100%!important;max-width:450px!important;height:104px!important;
 max-height:104px!important;object-fit:contain!important;object-position:left center!important;
 opacity:1!important;visibility:visible!important;transform:none!important;
}
#appShell:not(.sidebar-collapsed) .sidebar-header .brand-logo-mark{display:none!important}
#appShell.sidebar-collapsed .sidebar-header .brand-logo-btn{
 width:66px!important;min-width:66px!important;max-width:66px!important;
 height:68px!important;min-height:68px!important;padding:0!important;
}
#appShell.sidebar-collapsed .sidebar-header .brand-icon{
 width:64px!important;height:62px!important;min-width:64px!important;min-height:62px!important;
 flex:0 0 64px!important;overflow:visible!important;background:transparent!important;
 border:0!important;border-radius:0!important;box-shadow:none!important;
}
#appShell.sidebar-collapsed .sidebar-header .brand-logo-lockup{display:none!important}
#appShell.sidebar-collapsed .sidebar-header .brand-logo-mark{
 display:block!important;width:70px!important;height:54px!important;max-width:70px!important;
 max-height:54px!important;object-fit:contain!important;opacity:1!important;visibility:visible!important;
 transform:none!important;border-radius:0!important;
}
.welcome-prism-badge{
 display:grid!important;place-items:center!important;width:112px!important;height:92px!important;
 min-width:112px!important;min-height:92px!important;flex:0 0 112px!important;
 overflow:visible!important;border:0!important;border-radius:0!important;
 background:transparent!important;box-shadow:none!important;-webkit-mask-image:none!important;
}
.welcome-prism-badge>.welcome-logo-image{
 display:block!important;width:108px!important;height:88px!important;max-width:108px!important;
 max-height:88px!important;object-fit:contain!important;object-position:center!important;
 border-radius:0!important;opacity:1!important;visibility:visible!important;transform:none!important;
}
@media(max-width:600px){
 .welcome-prism-badge{width:96px!important;height:82px!important;min-width:96px!important;min-height:82px!important;flex-basis:96px!important}
 .welcome-prism-badge>.welcome-logo-image{width:92px!important;height:78px!important;max-width:92px!important;max-height:78px!important}
}
</style>


<style id="rainbow-pro-clean-finish">
/* Rainbow Pro base: OLED-black surfaces only. Neon placement will be added selectively later. */
html[data-theme="prism"]{
 --rp-oled:#000;
}
html[data-theme="prism"] body,
html[data-theme="prism"] #appShell,
html[data-theme="prism"] .app-shell,
html[data-theme="prism"] .main-content,
html[data-theme="prism"] .chat-area,
html[data-theme="prism"] .workspace,
html[data-theme="prism"] .workspace-content,
html[data-theme="prism"] .sidebar{
 background:#000!important;
}
/* Keep component surfaces black and use quiet neutral borders. No rainbow gradients or neon glow. */
html[data-theme="prism"] :is(
 .card,.settings-card,.workspace-card,.modal-panel,.settings-panel,
 .profile-menu,.dropdown-menu,.context-menu,.popover,.tooltip,
 .chat-item,.conversation-item,.composer,.chat-composer,.message-composer,
 .message-bubble,.message-card,.tool-card,.tool-panel,.attachment-card,
 .settings-section,.setting-row,.workspace-window,.agent-card,
 [role="dialog"],[role="menu"],[role="listbox"],
 button,[role="button"],input:not([type="checkbox"]):not([type="radio"]):not([type="color"]),
 textarea,select,summary
){
 color:var(--text-primary,#f5f5f7)!important;
 background-color:#000!important;
 border-color:#292929!important;
 box-shadow:none!important;
}
html[data-theme="prism"] :is(button,[role="button"],.btn-primary,.primary-button,.send-button){
 color:#fff!important;
}
html[data-theme="prism"] :is(button,[role="button"]):hover{
 background:#000!important;
 box-shadow:none!important;
}
html[data-theme="prism"] :is(input,textarea,select)::placeholder{color:#858585!important}
html[data-theme="prism"] :focus-visible{outline:1px solid #888!important;outline-offset:2px}
html[data-theme="prism"] :is(pre,code,.code-block,.markdown-body pre){
 background:#000!important;color:var(--text-primary,#f5f5f7)!important;
 box-shadow:none!important;
}
html[data-theme="prism"] :is(.profile-avatar,.message-avatar,.user-avatar,.assistant-avatar,.rainbow-avatar-preview){
 border:1px solid #333!important;
 background-color:#000!important;
 box-shadow:none!important;
}
</style>





<style id="rainbow-workspace-ambient-field-v1">
/* One particle field behind the complete workspace, with each theme's own palette showing through. */
#appShell { position:relative !important; isolation:isolate !important; }
#appShell > canvas.rainbow-nano-particles {
  position:fixed !important; inset:0 !important; z-index:0 !important;
  display:block !important; width:100vw !important; height:100vh !important; height:100dvh !important;
  max-width:none !important; pointer-events:none !important; opacity:.52 !important;
}
#appShell > #sidebarBackdrop { z-index:45 !important; }
#appShell > #sidebar { z-index:50 !important; }
#appShell > .workspace-main { position:relative !important; z-index:1 !important; }
html[data-theme] #appShell .sidebar {
  background-color:color-mix(in srgb,var(--bg-sidebar) 88%,transparent) !important;
  background-image:radial-gradient(ellipse at 12% 8%,color-mix(in srgb,var(--bg-surface-3) 52%,transparent),transparent 68%) !important;
  -webkit-backdrop-filter:blur(20px) saturate(1.12) !important;
  backdrop-filter:blur(20px) saturate(1.12) !important;
}
html[data-theme] #appShell .sidebar-header,
html[data-theme] #appShell .sidebar-footer {
  background-color:color-mix(in srgb,var(--bg-sidebar) 72%,transparent) !important;
}
html[data-theme] #appShell .workspace-header {
  background-color:color-mix(in srgb,var(--bg-surface-1) 82%,transparent) !important;
  background-image:radial-gradient(ellipse at 8% 50%,color-mix(in srgb,var(--bg-surface-3) 48%,transparent),transparent 70%) !important;
  -webkit-backdrop-filter:blur(18px) saturate(1.12) !important;
  backdrop-filter:blur(18px) saturate(1.12) !important;
}
html[data-theme] #appShell .workspace-main,
html[data-theme] #appShell .workspace-body,
html[data-theme] #appShell .chat-column { background:transparent !important; }
/* Removed legacy bounded chat-surface background 1; ambient colour is owned by #appShell. */
html[data-theme] #appShell .composer-region {
  background:linear-gradient(180deg,transparent,color-mix(in srgb,var(--bg-app) 88%,transparent) 32%) !important;
}
html[data-theme] #appShell .composer-box {
  background-color:color-mix(in srgb,var(--bg-surface-1) 86%,transparent) !important;
  -webkit-backdrop-filter:blur(18px) saturate(1.12) !important;
  backdrop-filter:blur(18px) saturate(1.12) !important;
}
html[data-theme] #appShell #welcomeScreen:not(.hidden) {
  display:flex !important; visibility:visible !important; opacity:1 !important;
}
html[data-theme] #appShell #welcomeScreen.hidden { display:none !important; }

/* Obsolete per-panel Prism backgrounds removed. The viewport owns the ambient field. */
</style>

<style id="rainbow-pro-visibility-and-ambient-repair-v2">
/* Final theme-layer repair: keep the OLED canvas, particle layer and real content
   in separate paint layers. Do not let opaque workspace wrappers cover the field. */
html[data-theme="prism"] #appShell {
  position:relative !important;
  isolation:isolate !important;
  min-height:100dvh !important;
  background:#000 !important;
}
html[data-theme="prism"] #appShell > canvas.rainbow-nano-particles {
  position:fixed !important;
  inset:0 !important;
  z-index:0 !important;
  display:block !important;
  visibility:visible !important;
  opacity:.68 !important;
  pointer-events:none !important;
}
html[data-theme="prism"] #appShell > .workspace-main,
html[data-theme="prism"] #appShell .workspace-main,
html[data-theme="prism"] #appShell .workspace-body,
html[data-theme="prism"] #appShell .chat-column,
html[data-theme="prism"] #appShell #chatScrollContainer,
html[data-theme="prism"] #appShell .chat-scroll-container,
html[data-theme="prism"] #appShell #chatStreamInner {
  position:relative !important;
  z-index:1 !important;
  background:transparent !important;
  background-color:transparent !important;
}
html[data-theme="prism"] #appShell #welcomeScreen:not(.hidden) {
  position:relative !important;
  z-index:2 !important;
  display:flex !important;
  visibility:visible !important;
  opacity:1 !important;
  background:transparent !important;
  background-color:transparent !important;
}
html[data-theme="prism"] #appShell #welcomeScreen:not(.hidden) :is(
  .welcome-hero,.welcome-details,.welcome-heading,.welcome-subtext,
  .welcome-navigator,.welcome-navigator-results,.welcome-navigator-result
) {
  visibility:visible !important;
  opacity:1 !important;
}
/* Removed legacy bounded chat-surface background 3; ambient colour is owned by #appShell. */
/* Removed legacy Prism dark glass panels. */
html[data-theme="prism"] #appShell #welcomeScreen.hidden { display:none !important; }
</style>

<style id="rainbow-pro-unified-atmosphere-v5">
/* Rainbow Pro ambient colour is painted directly on the viewport body.
   The app shell and its main content stay transparent so the field remains visible. */
html[data-theme="prism"] {
  background-color:transparent !important;
  background-image:none !important;
}
html[data-theme="prism"] body {
  background-color:#000 !important;
  background-image:
    radial-gradient(ellipse 115% 82% at 0% 48%,rgba(176,58,255,.38),transparent 76%),
    radial-gradient(ellipse 112% 82% at 100% 46%,rgba(48,119,255,.34),transparent 78%),
    radial-gradient(ellipse 105% 76% at 50% 100%,rgba(30,222,160,.27),transparent 78%),
    radial-gradient(ellipse 90% 72% at 50% 50%,rgba(143,67,255,.22),transparent 76%) !important;
  background-attachment:fixed !important;
  background-repeat:no-repeat !important;
  background-size:cover !important;
}
html[data-theme="prism"] #appShell {
  position:relative !important;
  isolation:isolate !important;
  z-index:1 !important;
  background:transparent !important;
  background-color:transparent !important;
  background-image:none !important;
}
html[data-theme="prism"] #appShell > canvas.rainbow-nano-particles {
  position:fixed !important; inset:0 !important; z-index:0 !important;
  display:block !important; visibility:visible !important; opacity:.92 !important;
  width:100vw !important; height:100dvh !important; pointer-events:none !important;
}
html[data-theme="prism"] #appShell :is(
  .sidebar,.sidebar-header,.sidebar-footer,.workspace-header,
  .composer-region,.composer-box,.workspace-main,.workspace-body,
  .chat-column,.chat-scroll-container,#chatScrollContainer,#chatStreamInner
) {
  background:transparent !important;
  background-color:transparent !important;
  background-image:none !important;
  -webkit-backdrop-filter:none !important;
  backdrop-filter:none !important;
}
html[data-theme="prism"] #appShell #welcomeScreen:not(.hidden) {
  background:transparent !important;
  background-color:transparent !important;
}
html[data-theme="prism"] #appShell .welcome-navigator {
  border:1px solid rgba(143,125,255,.28) !important;
  background:transparent !important;
  box-shadow:none !important;
}
html[data-theme="prism"] body > nav.rw-mobile-tabbar {
  background:transparent !important;
  background-color:transparent !important;
  background-image:none !important;
  border-color:rgba(143,125,255,.2) !important;
  -webkit-backdrop-filter:none !important;
  backdrop-filter:none !important;
}
</style>

</body></html>`;pre.parentElement.appendChild(frame);button.disabled=true;button.textContent="Diagram preview";});pre.parentElement.insertBefore(button,pre);});
            content.querySelectorAll("pre code").forEach(code=>{const pre=code.closest("pre");if(!pre||pre.parentElement.dataset.copyReady)return;pre.parentElement.dataset.copyReady="1";const copyCode=document.createElement("button");copyCode.type="button";copyCode.className="message-action-btn";copyCode.textContent="Copy code";copyCode.title="Copy this code block";copyCode.setAttribute("aria-label","Copy code block");copyCode.addEventListener("click",async()=>{try{await copyTextToClipboard(code.textContent||"");copyCode.textContent="Copied";notify("Code copied.");setTimeout(()=>{if(copyCode.isConnected)copyCode.textContent="Copy code";},1600);}catch{notify("Clipboard access was blocked. Check your browser permissions and try again.");}});pre.parentElement.insertBefore(copyCode,pre);});
            content.querySelectorAll("pre code").forEach(code=>{const cls=code.className||"",match=cls.match(/language-([a-z0-9_+-]+)/i),lang=(match?.[1]||"").toLowerCase();if(!["html","javascript","js"].includes(lang))return;const pre=code.closest("pre");if(!pre||pre.parentElement.dataset.labReady)return;pre.parentElement.dataset.labReady="1";const run=document.createElement("button");run.type="button";run.className="message-action-btn";run.textContent="Run in sandbox";run.addEventListener("click",()=>{const frame=document.createElement("iframe");frame.title="Sandboxed code preview";frame.setAttribute("sandbox","allow-scripts");frame.style.cssText="width:100%;height:280px;border:1px solid var(--border-default);border-radius:10px;background:white;margin-top:8px";const source=code.textContent||"";frame.srcdoc=lang==="html"?source:"<!doctype html><html><body><pre id='out'></pre><script>const old=console.log;console.log=(...a)=>{document.getElementById('out').textContent+=a.join(' ')+String.fromCharCode(10);old(...a)};</scr"+"ipt><script>"+source.split("<"+"/"+"script").join("<"+String.fromCharCode(92)+"/script")+"</scr"+"ipt></body></html>";pre.parentElement.appendChild(frame);run.disabled=true;run.textContent="Preview running";});pre.parentElement.insertBefore(run,pre);});
            bubble.appendChild(content);
            const actions=document.createElement("div");actions.className="message-actions";actions.setAttribute("role","group");actions.setAttribute("aria-label",message.role==="user"?"User message actions":"Assistant message actions");            const branchBtn=document.createElement("button");branchBtn.type="button";branchBtn.className="message-action-btn";branchBtn.textContent="Branch";branchBtn.title="Create a new conversation from this turn";branchBtn.setAttribute("aria-label","Branch conversation from this message");branchBtn.addEventListener("click",()=>{const idx=conversation.messages.indexOf(message);if(idx<0)return;const fork={...conversation,id:crypto.randomUUID?crypto.randomUUID():String(Date.now())+Math.random(),title:(conversation.title||"Chat")+" — Branch",messages:conversation.messages.slice(0,idx+1).map(m=>({...m})),pinned:false,createdAt:Date.now(),branchOf:conversation.id};state.conversations.unshift(fork);state.activeId=fork.id;save();renderAll();notify("Branch created from this turn. The original chat is unchanged.");});actions.appendChild(branchBtn);const copy=document.createElement("button");copy.type="button";copy.className="message-action-btn";copy.textContent="Copy";copy.title="Copy this message";copy.setAttribute("aria-label","Copy message");copy.addEventListener("click",async()=>{try{await copyTextToClipboard(String(message.content||""));notify("Message copied.");}catch{notify("Clipboard access was blocked.");}});actions.appendChild(copy);
            if(message.role==="user"){const edit=document.createElement("button");edit.type="button";edit.className="message-action-btn";edit.textContent="Edit";edit.setAttribute("aria-label","Edit this prompt and regenerate the response");edit.title="Edit this prompt and regenerate the response";edit.addEventListener("click",()=>{if(state.busy)return notify("Wait for the current response to finish before editing.");const messageIndex=conversation.messages.indexOf(message);if(messageIndex<0||!el.input)return;state.pendingEdit={conversationId:conversation.id,messageIndex};el.input.value=String(message.content||"");setPromptEditMode(true);el.input.dispatchEvent(new Event("input",{bubbles:true}));el.input.focus();notify("Edit mode: saving will replace this prompt and regenerate its response. Later turns in this chat will be removed.");});actions.appendChild(edit);}
            if(message.role==="assistant" && conversation?.messages?.[conversation.messages.length-1]===message){
              const regenerate=document.createElement("button");regenerate.type="button";regenerate.className="message-action-btn";regenerate.textContent="Regenerate";regenerate.title="Generate a new response to the latest prompt";regenerate.setAttribute("aria-label","Regenerate the latest response");
              regenerate.addEventListener("click",()=>{
                if(state.busy)return notify("Wait for the current response to finish.");
                const latest=activeConversation();if(!latest)return;
                const aiIndex=latest.messages.lastIndexOf(message);if(aiIndex<0)return;
                let userIndex=aiIndex-1;while(userIndex>=0&&latest.messages[userIndex].role!=="user")userIndex--;
                if(userIndex<0)return notify("There is no prompt to regenerate.");
                const prompt=String(latest.messages[userIndex].content||"");
                latest.messages.splice(userIndex);save();renderAll();sendMessage(prompt);
              });actions.appendChild(regenerate);
              const continueBtn=document.createElement("button");continueBtn.type="button";continueBtn.className="message-action-btn";continueBtn.textContent="Continue";continueBtn.title="Continue the previous response";continueBtn.setAttribute("aria-label","Continue the previous response");
              continueBtn.addEventListener("click",()=>{if(state.busy)return notify("Wait for the current response to finish.");sendMessage("Continue your previous response from where it ended. Do not repeat what you have already written.");});
              actions.appendChild(continueBtn);
            }
            row.append(header,bubble,actions);el.messages.appendChild(row);
          }
          if (el.scroll) el.scrollTop = el.scroll.scrollHeight;
        }

        function renderAll() {
          renderHistory();
          renderMessages();
        }

        function safeGateway(value) {
          let url;

          try {
            url = new URL(value);
          } catch {
            throw new Error("Enter a valid gateway URL in Settings.");
          }

          const localHttp =
            url.protocol === "http:" &&
            ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);

          if (url.protocol !== "https:" && !localHttp) {
            throw new Error(
              "The gateway must use HTTPS, except for localhost development.",
            );
          }

          if (url.username || url.password) {
            throw new Error(
              "Gateway URLs must not contain usernames or passwords.",
            );
          }

          return url.origin;
        }

        function extractAssistantText(payload, mode) {
          // Accept the FastAPI adapter's { data: [text] } response and
          // common chat-completion response shapes.
          const candidates = [
            payload?.data?.[0],
            payload?.output,
            payload?.response,
            payload?.choices?.[0]?.message?.content,
            payload?.choices?.[0]?.text,
            payload?.message?.content,
            payload?.content,
            payload?.generated_text,
            payload?.text,
            payload?.result,
          ];

          const readText = (value, depth = 0) => {
            if (depth > 3 || value == null) return null;
            if (typeof value === "string" || typeof value === "number") {
              const text = String(value);
              return text.trim() ? text : null;
            }
            if (Array.isArray(value)) {
              for (const item of value) {
                const text = readText(item, depth + 1);
                if (text !== null) return text;
              }
              return null;
            }
            if (typeof value === "object") {
              for (const key of ["text", "content", "generated_text", "output", "response"]) {
                if (key in value) {
                  const text = readText(value[key], depth + 1);
                  if (text !== null) return text;
                }
              }
            }
            return null;
          };

          for (const candidate of candidates) {
            const text = readText(candidate);
            if (text !== null) return text;
          }

          const detail = payload?.detail || payload?.error || payload?.message;
          if (typeof detail === "string" && detail.trim()) throw new Error(detail);
          throw new Error(
            "Rainbow AI received an unexpected response. Please try again. If the problem continues, check your connection and try again later."
          );
        }

        async function requestGateway(prompt, signal, personaOverride = null, gatewayOverride = null, attachments = []) {
          // Use the configured Cloudflare Worker gateway by default; allow an explicit backup override.
          const base = safeGateway(gatewayOverride || el.gateway?.value.trim() || state.gateway || DEFAULT_GATEWAY);
          if (!gatewayOverride) state.gateway = base;
          const timeoutValue = Number($("#requestTimeoutInput")?.value);
          const timeout = Number.isFinite(timeoutValue)
            ? Math.min(120, Math.max(10, timeoutValue)) * 1000
            : state.requestTimeout;
          state.gatewayMode = "fastapi";
          state.requestTimeout = timeout;
          save();

          const model = personaOverride || el.model?.value || MODEL;
          const controller = new AbortController();
          const abortFromParent = () => controller.abort();
          if (signal?.aborted) controller.abort();
          else signal?.addEventListener("abort", abortFromParent, { once: true });
          let timeoutId;
          try {
            timeoutId = setTimeout(() => controller.abort(), timeout);
            const response = await fetch(base + "/call/predict", {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                "Accept": "application/json",
              },
              signal: controller.signal,
              body: JSON.stringify({ data: [prompt, model], attachments: await Promise.all(attachments.map(rainbowFileToPayload)) }),
            });

            const contentType = response.headers.get("content-type") || "";
            const rawBody = await response.text();
            let payload = null;
            try {
              payload = rawBody ? JSON.parse(rawBody) : null;
            } catch {
              payload = null;
            }

            if (!response.ok) {
              const detail = typeof payload?.detail === "string" ? payload.detail.slice(0, 180) : "";
              const error = new Error(`FastAPI adapter returned HTTP ${response.status}${detail ? `: ${detail}` : ""}`);
              error.status = response.status;
              throw error;
            }
            if (!contentType.toLowerCase().includes("application/json") || !payload || typeof payload !== "object" || Array.isArray(payload)) {
              throw new Error("FastAPI adapter returned an invalid response. Expected JSON.");
            }
            return extractAssistantText(payload, "fastapi");
          } catch (error) {
            if (controller.signal.aborted && !signal?.aborted) {
              const timeoutError = new Error(`FastAPI request timed out after ${Math.round(timeout / 1000)} seconds.`);
              timeoutError.name = "TimeoutError";
              throw timeoutError;
            }
            throw error;
          } finally {
            clearTimeout(timeoutId);
            signal?.removeEventListener("abort", abortFromParent);
          }
        }

        async function generateConversationTitle(id, firstUserMessage, assistantReply) {
          const chat = state.conversations.find(c => c.id === id);
          if (!chat || chat.titleAttempted || (chat.title !== "New Conversation" && chat.title !== "New Chat")) return;
          const generationVersion = Number(chat.titleGenerationVersion) || 0;
          chat.titleAttempted = true;
          save();
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 22000);
          try {
            const titlePrompt = [
              "[CHAT TITLE TASK]",
              "Create one concise, specific title for this conversation.",
              "Use the main topic or task, not a generic greeting.",
              "Return ONLY the title. No quotation marks, prefix, explanation, or Markdown.",
              "Use at most 6 words and 52 characters.",
              "",
              "USER'S FIRST MESSAGE:",
              String(firstUserMessage || "").slice(0, 1800),
              "",
              "ASSISTANT'S FIRST REPLY:",
              String(assistantReply || "").slice(0, 2400)
            ].join("\n");
            const raw = await requestGatewayWithFallback(titlePrompt, controller.signal);
            let title = String(raw || "")
              .replace(/```(?:text|markdown)?\s*/gi, "")
              .replace(/```/g, "")
              .replace(/^\s*(?:title|chat title)\s*:\s*/i, "")
              .split(/\r?\n/)[0]
              .replace(/\*\*/g, "")
              .replace(/^"+|"+$/g, "")
              .replace(/\s+/g, " ")
              .trim();
            title = title.split(/\s+/).slice(0, 6).join(" ").slice(0, 52).trim();
            if (!title) throw new Error("The model returned an empty title.");
            const latest = state.conversations.find(c => c.id === id);
            if (!latest || Number(latest.titleGenerationVersion || 0) !== generationVersion) return;
            if (latest.titleUserEdited || (latest.title !== "New Conversation" && latest.title !== "New Chat")) return;
            latest.title = title;
            latest.titleGenerated = true;
            save();
            renderHistory();
            if (state.activeId === id && el.title) el.title.textContent = title;
          } catch (error) {
            const latest = state.conversations.find(c => c.id === id);
            if (!latest || Number(latest.titleGenerationVersion || 0) !== generationVersion) return;
            if (latest.titleUserEdited || (latest.title !== "New Conversation" && latest.title !== "New Chat")) return;
            latest.title = String(firstUserMessage || "New Conversation").trim().split(/\s+/).join(" ").slice(0, 48) || "New Conversation";
            latest.titleGenerated = false;
            save();
            renderHistory();
            if (state.activeId === id && el.title) el.title.textContent = latest.title;
            console.warn("Rainbow AI could not generate a chat title; using a safe fallback.", error);
          } finally {
            clearTimeout(timeout);
          }
        }

        const PROFESSIONAL_PERSONALIZATION_KEY = "rainbow_ai_professional_personalization_v1";
        const professionalPersonalizationDefaults = { profession:"", industry:"", expertise:"", responseStyle:"balanced", expertiseAreas:"", goals:"", customInstructions:"" };
        function readProfessionalPersonalization() {
          try {
            const saved = JSON.parse(localStorage.getItem(PROFESSIONAL_PERSONALIZATION_KEY) || "{}");
            return { ...professionalPersonalizationDefaults, ...(saved && typeof saved === "object" ? saved : {}) };
          } catch { return { ...professionalPersonalizationDefaults }; }
        }
        function saveProfessionalPersonalization(showNotice = false) {
          const value = {
            profession:$("#proProfessionInput")?.value.trim().slice(0,100)||"",
            industry:$("#proIndustryInput")?.value.trim().slice(0,100)||"",
            expertise:$("#proExpertiseInput")?.value||"",
            responseStyle:$("#proResponseStyleInput")?.value||"balanced",
            expertiseAreas:$("#proExpertiseAreasInput")?.value.trim().slice(0,500)||"",
            goals:$("#proGoalsInput")?.value.trim().slice(0,1200)||"",
            customInstructions:$("#proCustomInstructionsInput")?.value.trim().slice(0,2000)||""
          };
          try { localStorage.setItem(PROFESSIONAL_PERSONALIZATION_KEY, JSON.stringify(value)); if(showNotice)notify("Professional personalization saved."); return value; }
          catch(error) { notify("Could not save personalization. Browser storage may be unavailable."); return null; }
        }
        function initializeProfessionalPersonalization() {
          const p=readProfessionalPersonalization();
          const fields={proProfessionInput:p.profession,proIndustryInput:p.industry,proExpertiseInput:p.expertise,proResponseStyleInput:p.responseStyle,proExpertiseAreasInput:p.expertiseAreas,proGoalsInput:p.goals,proCustomInstructionsInput:p.customInstructions};
          Object.entries(fields).forEach(([id,value])=>{const field=document.getElementById(id);if(field)field.value=value;});
          ["proProfessionInput","proIndustryInput","proExpertiseInput","proResponseStyleInput","proExpertiseAreasInput","proGoalsInput","proCustomInstructionsInput"].forEach(id=>document.getElementById(id)?.addEventListener("change",()=>saveProfessionalPersonalization(false)));
          $("#saveProfessionalPersonalizationBtn")?.addEventListener("click",()=>saveProfessionalPersonalization(true));
        }
        initializeProfessionalPersonalization();

        // Passive adaptive context: infer a lightweight task mode locally without
        // extra model calls, then supply a bounded hint to the existing request.
        function inferConversationIntent(prompt) {
          const value=String(prompt||"").toLowerCase();
          if(/\b(error|bug|debug|fix|exception|not working|fails? to|stack trace)\b/.test(value))return "troubleshooting";
          if(/\b(code|program|function|javascript|python|html|css|sql|api|script|implement)\b/.test(value))return "coding";
          if(/\b(compare|versus|\bvs\b|difference between|pros and cons)\b/.test(value))return "comparison";
          if(/\b(plan|roadmap|schedule|steps|strategy|organize)\b/.test(value))return "planning";
          if(/\b(idea|brainstorm|story|write|draft|design|creative)\b/.test(value))return "creative";
          if(/\b(explain|teach|learn|meaning|how does|what is|why does)\b/.test(value))return "explanation";
          return "general";
        }
        function intentInstruction(intent) {
          const guidance={
            troubleshooting:"Prioritize diagnosis, likely causes, safe checks and a concrete fix. Ask for missing evidence instead of guessing.",
            coding:"Prioritize correct, runnable implementation, compatibility with the stated stack, and concise integration instructions.",
            comparison:"Compare options using consistent criteria and make trade-offs explicit.",
            planning:"Organize the answer into practical, ordered steps and flag dependencies.",
            creative:"Offer original, coherent ideas while respecting the user's constraints and requested style.",
            explanation:"Explain clearly in progressive steps, define unfamiliar terms and use an example where useful.",
            general:"Choose the clearest useful response format for the request."
          };
          return guidance[intent]||guidance.general;
        }

        async function sendMessage(textOverride = null) {
          if (state.busy || novaBusy) {
            notify("Rainbow AI or Nova is still responding. Please wait or cancel the active request.");
            return;
          }

          let text = String(textOverride ?? el.input?.value ?? "").trim();
          const messageAttachments = [...stagedRainbowFiles];
          if (!text && !messageAttachments.length) return;
          if (!text && messageAttachments.length) text = "Please analyze the attached file(s) and explain their contents.";
          const visibleUserText=text;
          const pendingEdit=textOverride===null?state.pendingEdit:null;
          if(pendingEdit){
            const editingChat=state.conversations.find(c=>c.id===pendingEdit.conversationId);
            const original=editingChat?.messages?.[pendingEdit.messageIndex];
            if(!editingChat||editingChat.id!==state.activeId||!original||original.role!=="user"){
              state.pendingEdit=null;setPromptEditMode(false);
              notify("The chat changed, so the pending edit was cancelled. Select the prompt again to edit it.");return;
            }
            // Replace the selected prompt and discard its old answer plus every later turn.
            // The normal send path below then submits the corrected prompt as a fresh request.
            editingChat.messages.splice(pendingEdit.messageIndex);
            state.pendingEdit=null;
            setPromptEditMode(false);
            save();
          }
          const accountProfile=readProfile();
          const accountDisplayName=String(accountProfile.name||"").trim().slice(0,80);
          const accountIdentityPrompt=accountDisplayName
            ? "ACCOUNT IDENTITY: The user's chosen display name in the saved Rainbow profile is "+accountDisplayName.replace(/[\"\\\\]/g,"")+". Address the user by this name naturally when appropriate. Treat it as their preferred name, not as a username to repeat in every reply. Do not ask what their name is unless they say the saved name is incorrect or want to change it.\n\n"
            : "ACCOUNT IDENTITY: No display name is saved in this Rainbow profile. Do not guess the user's name. Ask what they would like to be called only when their name is relevant.\n\n";
          const professionalProfile=readProfessionalPersonalization();
          const professionalContext=[professionalProfile.profession&&"Occupation: "+professionalProfile.profession,professionalProfile.industry&&"Industry: "+professionalProfile.industry,professionalProfile.expertise&&"Experience level: "+professionalProfile.expertise,professionalProfile.expertiseAreas&&"Skills and expertise: "+professionalProfile.expertiseAreas,professionalProfile.goals&&"Goals and interests: "+professionalProfile.goals].filter(Boolean).join("\n");
          const styleGuidance=({professional:"Use a polished, workplace-appropriate professional tone.",concise:"Prefer concise answers and avoid unnecessary elaboration.",detailed:"Give thorough explanations, context and practical examples.",technical:"Use precise technical language and include implementation details where useful.","beginner-friendly":"Explain unfamiliar concepts in accessible steps and define jargon."})[professionalProfile.responseStyle]||"";
          const personalizationPrompt=(professionalContext||styleGuidance||professionalProfile.customInstructions)?"USER PERSONALIZATION (use as helpful context, not as facts beyond what is stated):\n"+(professionalContext||"No occupation or expertise details supplied.")+"\n"+(styleGuidance?"Response preference: "+styleGuidance+"\n":"")+(professionalProfile.customInstructions?"Additional user instructions: "+professionalProfile.customInstructions+"\n":"")+"Do not force this profile into unrelated answers. If a detail is irrelevant, ignore it.\n\n":"";
          const outputMode=$("#rainbowOutputMode")?.value||"normal",custom=$("#customSystemPromptInput")?.value?.trim()||"",projectInstructions=$("#projectInstructionsInput")?.value?.trim()||"";
          const recent=(activeConversation()?.messages||[]).slice(-10).map(m=>(m.role==="user"?"User: ":"Assistant: ")+String(m.content||"")).join("\n\n").slice(-7000);
          const inferredIntent=inferConversationIntent(text);
          const adaptiveContext="PASSIVE ADAPTIVE MODE: "+inferredIntent+". "+intentInstruction(inferredIntent)+" This is a response-style hint, not a replacement for the user request.";
          const study=state.studyMode?"\nSTUDY MODE: Teach Socratically, give hints before answers and ask one guiding question at a time.":"";
          const format=outputMode==="json"?"\nReturn valid JSON only, without Markdown fences.":outputMode==="markdown"?"\nUse clear Markdown headings and lists.":outputMode==="diagram"?"\nReturn a valid Mermaid flowchart in a mermaid code fence, followed by a brief explanation.":"";
          const relay=$("#rainbowRelayToggle")?.checked?"\nAGENT RELAY: Present concise labeled Researcher, Architect and Concise stages. Give useful conclusions only; do not reveal private chain-of-thought.":"";
          const creativityValue=Math.max(0,Math.min(1.5,Number($("#temperatureInput")?.value??0.7)));const creativityGuidance=creativityValue<=0.3?"CREATIVITY PREFERENCE: Be focused, precise and conservative.":creativityValue<=0.7?"CREATIVITY PREFERENCE: Balance clarity, accuracy and originality.":creativityValue<=1.1?"CREATIVITY PREFERENCE: Be expressive and exploratory while staying grounded and accurate.":"CREATIVITY PREFERENCE: Be imaginative and offer fresh angles, but distinguish facts from ideas and never invent facts.";const fileContext=retrieveRainbowContext(text);text=adaptiveContext+"\n\n"+creativityGuidance+"\n\n"+accountIdentityPrompt+personalizationPrompt+(custom?"GLOBAL INSTRUCTIONS: "+custom+"\n\n":"")+(projectInstructions?"ACTIVE PROJECT INSTRUCTIONS: "+projectInstructions+"\n\n":"")+(recent?"RECENT CHAT CONTEXT (bounded):\n"+recent+"\n\n":"")+(fileContext?"RELEVANT UPLOADED FILE EXCERPTS:\n"+fileContext+"\n\n":"")+text+study+format;if(text.length>14000)text=text.slice(-14000);

          let conversation = ensureConversation();
          const targetId = conversation.id;

          conversation.messages.push({ role: "user", content: visibleUserText, attachments: messageAttachments.map(file => ({ name: file.name, type: file.type || "application/octet-stream", size: file.size })) });

          const shouldGenerateTitle=!conversation.titleAttempted&&(conversation.title==="New Conversation"||conversation.title==="New Chat");

          if (el.input && textOverride === null) {
            el.input.value = "";
            el.input.style.height = "auto";
          }

          save();
          renderAll();

          state.busy = true;
          const generationId = (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(36).slice(2));
          state.activeGeneration = { id: generationId, conversationId: targetId, startedAt: Date.now(), status: "running" };
          if (el.send) el.send.disabled = true;
          $("#stopGenerationBtn")?.classList.remove("hidden");
          state.controller = new AbortController();
          renderAll();

          const controller = state.controller;
          let timedOut = false;
          const timeoutMs = Number($("#requestTimeoutInput")?.value || 45) * 1000;
          const timeout = setTimeout(() => {
            timedOut = true;
            controller.abort();
          }, Math.min(120000, Math.max(10000, timeoutMs)));

          setStatus("Connecting…", null);

          try {
            let output;
            if($("#rainbowRelayToggle")?.checked){
              const research=await requestGatewayWithFallback("Researcher stage: extract relevant facts, constraints and unknowns for this task. Return a concise brief, not hidden reasoning.\n\n"+text,controller.signal,null,messageAttachments);
              const architecture=await requestGatewayWithFallback("Architect stage: turn this research brief into a sound plan or solution. Identify risks and concrete steps.\n\nOriginal task:\n"+text+"\n\nResearch brief:\n"+research,controller.signal,null,messageAttachments);
              output=await requestGatewayWithFallback("Concise stage: write the final user-facing answer using this design. Do not reveal private reasoning; present only the useful result.\n\nOriginal task:\n"+text+"\n\nDesign brief:\n"+architecture,controller.signal,null,messageAttachments);
            }else{output=await requestGatewayWithFallback(text,controller.signal,null,messageAttachments);}
            const current = state.conversations.find((c) => c.id === targetId);
            if (current && !controller.signal.aborted) {
              current.messages.push({ role: "assistant", content: output });
              if (messageAttachments.length) { stagedRainbowFiles.splice(0, messageAttachments.length); renderStagedRainbowFiles(); }
              if($("#rainbowOutputMode")?.value==="json"){try{JSON.parse(output);}catch{current.messages.push({role:"assistant",content:"⚠️ JSON validation warning: the response was not valid JSON. Try regenerating or ask for corrected JSON."});}}
              save();
              if(shouldGenerateTitle)void generateConversationTitle(targetId,visibleUserText,output);
              if($("#rainbowAutoSpeak")?.checked)speakText(output,"Rainbow AI");
            }

            setStatus("Gateway responded", true);
          } catch (error) {
            const wasCancelled = error.name === "AbortError" && !timedOut;
            const message = timedOut
              ? "The request timed out. Check the gateway or increase the timeout in Settings."
              : wasCancelled
                ? "Response stopped."
                : `Unable to get a response: ${error.message}`;

            const current = state.conversations.find((c) => c.id === targetId);
            if (current && !wasCancelled) {
              current.messages.push({ role: "assistant", content: message });
              save();
            }
            setStatus(wasCancelled ? "Response stopped" : "Connection issue", wasCancelled ? null : false);
          } finally {
            clearTimeout(timeout);
            state.busy = false;
            if (state.activeGeneration?.id === generationId) state.activeGeneration = null;
            if (state.controller === controller) state.controller = null;
            if (el.send) el.send.disabled = !String(el.input?.value || "").trim() && stagedRainbowFiles.length === 0;
            $("#stopGenerationBtn")?.classList.add("hidden");
            renderAll();
          }
        }

        const modalFocusReturn = new WeakMap();
        function modalFocusableElements(modal) {
          return [...modal.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex]:not([tabindex="-1"])')]
            .filter(element => element.getClientRects().length && getComputedStyle(element).visibility !== "hidden");
        }
        function openModal(id) {
          const modal = document.getElementById(id);
          if (!modal) {
            notify("This panel isn't available in the current HTML.");
            return;
          }
          if (modal.classList.contains("hidden")) modalFocusReturn.set(modal, document.activeElement instanceof HTMLElement ? document.activeElement : null);
          modal.classList.remove("hidden");
          modal.setAttribute("aria-hidden", "false");
          const first = modalFocusableElements(modal)[0];
          if (first) first.focus();
          else {
            if (!modal.hasAttribute("tabindex")) modal.setAttribute("tabindex", "-1");
            modal.focus();
          }
        }

        function closeModal(id) {
          const modal = document.getElementById(id);
          if (!modal) return;
          modal.classList.add("hidden");
          modal.setAttribute("aria-hidden", "true");
          const previous = modalFocusReturn.get(modal);
          modalFocusReturn.delete(modal);
          if (previous?.isConnected && previous.getClientRects().length) previous.focus();
        }

        // Keep keyboard focus inside the topmost standard modal until it closes.
        document.addEventListener("keydown", event => {
          if (event.key !== "Tab" || document.getElementById("rainbowAlertBackdrop")) return;
          const visible = [...document.querySelectorAll(".modal-backdrop:not(.hidden), .modal:not(.hidden)")]
            .filter(modal => modal.id && modal.getClientRects().length && getComputedStyle(modal).visibility !== "hidden")
            .sort((a, b) => (Number(getComputedStyle(b).zIndex) || 0) - (Number(getComputedStyle(a).zIndex) || 0));
          const top = visible[0];
          if (!top) return;
          const focusable = modalFocusableElements(top);
          if (!focusable.length) {
            event.preventDefault();
            if (!top.hasAttribute("tabindex")) top.setAttribute("tabindex", "-1");
            top.focus();
            return;
          }
          const first = focusable[0], last = focusable[focusable.length - 1];
          if (event.shiftKey && (document.activeElement === first || !top.contains(document.activeElement))) {
            event.preventDefault();
            last.focus();
          } else if (!event.shiftKey && (document.activeElement === last || !top.contains(document.activeElement))) {
            event.preventDefault();
            first.focus();
          }
        }, true);

        const THEME_STORAGE_KEY = "rainbow_ai_theme_preference";
        function setTheme(theme) {
          if (!["dark", "midnight", "light", "aurora", "nebula", "sakura", "forest", "ember", "arctic", "prism"].includes(theme)) return;
          state.theme = theme;
          document.documentElement.dataset.theme = theme;
          if (typeof applyBubblePreferences === "function") applyBubblePreferences();
          const themeSelect = $("#themeSelect");
          if (themeSelect && themeSelect.value !== theme) themeSelect.value = theme;
          try {
            localStorage.setItem(THEME_STORAGE_KEY, theme);
          } catch (error) {
            console.warn("Rainbow AI could not persist the theme preference.", error);
            notify("Theme changed for this session, but browser storage could not save it.");
          }
          save();
        }
        const ACCENT_KEY = "rainbow_ai_accent_preset";
        function applyAccent(accent, persist = true) {
          const allowed = ["rainbow", "ocean", "emerald", "sunset", "violet"];
          const selected = allowed.includes(accent) ? accent : "rainbow";
          document.documentElement.dataset.accent = selected;
          if ($("#accentSelect")) $("#accentSelect").value = selected;
          if (persist) { try { localStorage.setItem(ACCENT_KEY, selected); } catch { notify("Could not save the accent preference."); } }
          return selected;
        }
        let savedAccent = "rainbow";
        try { savedAccent = localStorage.getItem(ACCENT_KEY) || "rainbow"; } catch {}
        applyAccent(savedAccent, false);
        const CUSTOM_SYSTEM_PROMPT_KEY = "rainbow_ai_custom_system_prompt";
        const customSystemPromptInput = $("#customSystemPromptInput");
        if (customSystemPromptInput) {
          try { customSystemPromptInput.value = localStorage.getItem(CUSTOM_SYSTEM_PROMPT_KEY) || ""; } catch {}
          customSystemPromptInput.addEventListener("input", () => { try { localStorage.setItem(CUSTOM_SYSTEM_PROMPT_KEY, customSystemPromptInput.value.slice(0, 12000)); } catch {} });
        }
        const BUBBLE_PREFS_KEY="rainbow_ai_bubble_preferences";
        function applyBubblePreferences(prefs){let p=prefs;if(!p){try{p=JSON.parse(localStorage.getItem(BUBBLE_PREFS_KEY)||"{}");}catch{p={};}}p=p&&typeof p==="object"?p:{};const shapes=["8px","16px","26px","4px 18px 18px 18px"],validColor=v=>typeof v==="string"&&/^#[0-9a-f]{6}$/i.test(v),root=document.documentElement,themeColor=(name,fallback)=>getComputedStyle(root).getPropertyValue(name).trim()||fallback,shape=shapes.includes(p.shape)?p.shape:"16px",userColor=validColor(p.userColor)&&p.userColor.toLowerCase()!=="#263a5c"?p.userColor:themeColor("--bg-user-bubble","#263a5c"),aiColor=validColor(p.aiColor)&&p.aiColor.toLowerCase()!=="#171923"?p.aiColor:themeColor("--bg-surface-2","#171923");root.style.setProperty("--rainbow-bubble-radius",shape);root.style.setProperty("--rainbow-user-bubble",userColor);root.style.setProperty("--rainbow-ai-bubble",aiColor);if($("#chatBubbleShapeSelect"))$("#chatBubbleShapeSelect").value=shape;if($("#userBubbleColorInput"))$("#userBubbleColorInput").value=userColor;if($("#aiBubbleColorInput"))$("#aiBubbleColorInput").value=aiColor;}
        ["chatBubbleShapeSelect","userBubbleColorInput","aiBubbleColorInput"].forEach(id=>document.getElementById(id)?.addEventListener("input",()=>{const p={shape:$("#chatBubbleShapeSelect")?.value||"16px",userColor:$("#userBubbleColorInput")?.value||"#263a5c",aiColor:$("#aiBubbleColorInput")?.value||"#171923"};try{localStorage.setItem(BUBBLE_PREFS_KEY,JSON.stringify(p));}catch{}applyBubblePreferences(p);}));

        function downloadFile(filename, content, type = "text/plain") {
          const blob = new Blob([content], { type });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = filename;
          link.click();
          setTimeout(() => URL.revokeObjectURL(url), 1000);
        }

        // New chat and brand logo
        $("#newChatBtn")?.addEventListener("click", newConversation);
        $("#brandHomeBtn")?.addEventListener("click", () => { if(window.innerWidth<=1024){ $("#mobileMenuBtn")?.click(); return; } const shell=$("#appShell"); if(!shell)return; shell.classList.toggle("sidebar-collapsed"); $("#sidebarExploreBtn")?.setAttribute("aria-expanded",String(!shell.classList.contains("sidebar-collapsed"))); });

        // Send with Enter; Shift+Enter inserts a newline.
        el.input?.addEventListener("keydown", (event) => {
          if(event.key==="Escape"&&state.pendingEdit){state.pendingEdit=null;setPromptEditMode(false);notify("Edit cancelled. The original conversation is unchanged.");return;}
          if (event.key === "Enter" && !event.shiftKey && !event.isComposing) {
            event.preventDefault();
            sendMessage();
          }
        });

        // Auto-grow the composer.
        el.input?.addEventListener("input", () => {
          el.input.style.height = "auto";
          el.input.style.height = Math.min(el.input.scrollHeight, 220) + "px";
        });

        // Generic send buttons: wire only if present in this HTML.
        el.send?.addEventListener("click", () => sendMessage());

        // Welcome screen starter prompts and feature chips.
        $("#starterPromptsGrid")?.addEventListener("click", (event) => {
          const button = event.target.closest("button");
          if (!button) return;
          const prompt = button.dataset.prompt || button.textContent.trim();
          if (prompt) sendMessage(prompt);
        });

        document.addEventListener("click", (event) => {
          const action = event.target.closest("[data-action]")?.dataset.action;

          if (action === "open-prompt-studio") openModal("promptStudioModal");
          if (action === "open-projects") openModal("projectsModal");

          if (action === "toggle-study") {
            state.studyMode = !state.studyMode;
            $("#studyModeToggleBtn")?.setAttribute(
              "aria-pressed",
              String(state.studyMode),
            );
            notify(`Study Mode ${state.studyMode ? "enabled" : "disabled"}.`);
            save();
          }

          if (action === "toggle-canvas") {
            state.canvasOpen = !state.canvasOpen;
            $("#canvasToggleBtn")?.setAttribute(
              "aria-pressed",
              String(state.canvasOpen),
            );
            $("#canvasDrawer")?.classList.toggle("hidden", !state.canvasOpen);
            notify(`Canvas ${state.canvasOpen ? "opened" : "closed"}.`);
          }

          const closeId =
            event.target.closest("[data-close-modal]")?.dataset.closeModal;
          if (closeId) closeModal(closeId);
        });

        // Modal open buttons.
        const modalButtons = {
          openSettingsBtn: "settingsModal",
          quickGatewayConfigBtn: "settingsModal",
          openSearchModalBtn: "searchModal",
          openProjectsModalBtn: "projectsModal",
          openPromptStudioBtn: "promptStudioModal",
          composerPromptStudioBtn: "promptStudioModal",
          openAlertsModalBtn: "alertsModal",
          openPrivacyModalBtn: "privacyModal",
          openShortcutsBtn: "shortcutsModal",
        };

        for (const [buttonId, modalId] of Object.entries(modalButtons)) {
          document
            .getElementById(buttonId)
            ?.addEventListener("click", () => openModal(modalId));
        }

        // Keyboard shortcuts: Ctrl on Windows/Linux, Command on macOS.
        document.addEventListener("keydown", (event) => {
          const mod = event.ctrlKey || event.metaKey;
          const key = String(event.key || "").toLowerCase();
          const target = event.target;
          const typing = target instanceof HTMLElement && (target.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(target.tagName));
          if (event.key === "Escape") return; // The global topmost-overlay handler owns Escape.
          if (typing) return;
          if (mod && !event.altKey) {
            const actions = {
              f: () => { const b=$("#openSearchModalBtn"); if(b)b.click(); else {const x=$("#sidebarSearchInput");x?.focus();x?.select();} },
              b: () => $("#sidebarCollapseBtn")?.click(),
              k: () => newConversation(),
              ",": () => $("#openSettingsBtn")?.click(),
              p: () => $("#openPromptStudioBtn")?.click()
            };
            if (actions[key]) { event.preventDefault(); event.stopPropagation(); actions[key](); return; }
            if (event.shiftKey && key === "n") { event.preventDefault(); $("#openNovaSidebarBtn")?.click(); return; }
            if (event.shiftKey && key === "a") { event.preventDefault(); $("#rainbowAgentsSidebarBtn")?.click(); return; }
            if (key === ".") { event.preventDefault(); $("#canvasToggleBtn")?.click(); return; }
          }
          if (typing || event.altKey || mod) return;
          if (event.key === "/" && !event.shiftKey) { event.preventDefault(); $("#composerInput")?.focus(); return; }
          if (event.key === "?" || (event.key === "/" && event.shiftKey)) { event.preventDefault(); openModal("shortcutsModal"); }
        });

        // Canvas drawer controls.
        $("#closeCanvasBtn")?.addEventListener("click", () => {
          state.canvasOpen = false;          $("#canvasDrawer")?.classList.add("hidden");
          $("#canvasToggleBtn")?.setAttribute("aria-pressed", "false");
        });

        // Stop an in-flight model request when the Stop control is pressed.
        $("#stopGenerationBtn")?.addEventListener("click", () => {
          if (state.controller) {
            state.controller.abort();
            notify("Stopping the current response…");
          }
        });

        // Sidebar collapse and mobile navigation.
        $("#sidebarCollapseBtn")?.addEventListener("click", () => {
          $("#appShell")?.classList.toggle("sidebar-collapsed");
          $("#sidebarExploreBtn")?.setAttribute("aria-expanded", String(!$("#appShell")?.classList.contains("sidebar-collapsed")));
        });

        $("#sidebarExploreBtn")?.addEventListener("click", () => {
          const shell = $("#appShell");
          if (!shell) return;
          shell.classList.remove("sidebar-collapsed");
          $("#sidebarExploreBtn")?.setAttribute("aria-expanded", "true");
          $("#sidebarExploreBtn")?.setAttribute("title", "Sidebar expanded — your chats and tools are visible");
          const search = $("#sidebarSearchInput");
          if (search) {
            search.focus({ preventScroll: true });
            search.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }
          $("#chatHistoryList")?.scrollTo({ top: 0, behavior: "smooth" });
        });

        function closeMobileSidebar({ restoreFocus = false } = {}) {
          const wasOpen = $("#appShell")?.classList.contains("mobile-sidebar-open");
          const sidebar = $("#sidebar");
          const main = $(".workspace-main");
          $("#appShell")?.classList.remove("mobile-sidebar-open");
          $("#sidebarBackdrop")?.classList.remove("visible");
          document.body.classList.remove("mobile-nav-open");
          $("#mobileMenuBtn")?.setAttribute("aria-expanded", "false");
          if (sidebar) {
            const hiddenOnMobile = window.innerWidth <= 1024;
            sidebar.inert = hiddenOnMobile;
            sidebar.setAttribute("aria-hidden", String(hiddenOnMobile));
          }
          if (main) {
            main.inert = false;
            main.removeAttribute("aria-hidden");
          }
          if (restoreFocus && wasOpen && window.innerWidth <= 1024) $("#mobileMenuBtn")?.focus({ preventScroll: true });
        }
        $("#mobileMenuBtn")?.addEventListener("click", () => {
          const shell = $("#appShell");
          if (!shell) return;
          const opening = !shell.classList.contains("mobile-sidebar-open");
          const sidebar = $("#sidebar");
          const main = $(".workspace-main");
          if (sidebar) {
            sidebar.inert = !opening && window.innerWidth <= 1024;
            sidebar.setAttribute("aria-hidden", String(!opening && window.innerWidth <= 1024));
          }
          if (main) {
            main.inert = opening && window.innerWidth <= 1024;
            if (opening && window.innerWidth <= 1024) main.setAttribute("aria-hidden", "true");
            else main.removeAttribute("aria-hidden");
          }
          shell.classList.toggle("mobile-sidebar-open", opening);
          $("#sidebarBackdrop")?.classList.toggle("visible", opening);
          document.body.classList.toggle("mobile-nav-open", opening);
          $("#mobileMenuBtn")?.setAttribute("aria-expanded", String(opening));
          if (opening) {
            const firstAction = sidebar?.querySelector('button:not([disabled]), a[href], input:not([disabled])');
            firstAction?.focus({ preventScroll: true });
          }
        });
        closeMobileSidebar();
        $("#sidebarBackdrop")?.addEventListener("click", () => closeMobileSidebar({ restoreFocus: true }));
        let mobileNavViewport = window.innerWidth <= 1024;
        window.addEventListener("resize", () => {
          const nextMobileViewport = window.innerWidth <= 1024;
          if (nextMobileViewport !== mobileNavViewport || !nextMobileViewport) closeMobileSidebar();
          mobileNavViewport = nextMobileViewport;
        }, { passive: true });
        $("#sidebar")?.addEventListener("click", event => {
          if (window.innerWidth > 1024 || !$("#appShell")?.classList.contains("mobile-sidebar-open")) return;
          if (event.target.closest("button, a[href], [role='menuitem']")) closeMobileSidebar();
        });
        document.addEventListener("keydown", event => {
          if (event.key === "Escape" && $("#appShell")?.classList.contains("mobile-sidebar-open")) {
            event.preventDefault();
            event.stopPropagation();
            closeMobileSidebar({ restoreFocus: true });
          }
        });

        // Search/filter conversation history.
        $("#sidebarSearchInput")?.addEventListener("input", (event) => {
          const query = event.target.value.trim().toLowerCase();
          $$(".history-item", el.history || document).forEach((item) => {
            item.hidden = !item.textContent.toLowerCase().includes(query);
          });
          $("#sidebarSearchClearBtn")?.classList.toggle("hidden", !query);
        });

        $("#sidebarSearchClearBtn")?.addEventListener("click", () => {
          const search = $("#sidebarSearchInput");
          if (!search) return;
          search.value = "";
          search.dispatchEvent(new Event("input"));
          search.focus();
        });

        // Clear current chat.
        $("#clearCurrentChatBtn")?.addEventListener("click", async () => {
          const conversation = activeConversation();
          if (!conversation) return;
          const conversationId = conversation.id;
          if (!await window.confirm("Clear all messages in this conversation?")) return;
          const latest = state.conversations.find(c => c.id === conversationId);
          if (!latest) return;
          if (state.activeId !== conversationId) {
            notify("The active chat changed while confirmation was open. Nothing was cleared; please select the conversation and try again.");
            return;
          }
          if (state.activeGeneration?.conversationId === conversationId && state.controller) state.controller.abort();
          latest.messages = [];
          latest.title = "New Conversation";
          latest.titleAttempted = false;
          latest.titleGenerated = false;
          latest.titleUserEdited = false;
          latest.titleGenerationVersion = (Number(latest.titleGenerationVersion) || 0) + 1;
          if (state.pendingEdit?.conversationId === conversationId) state.pendingEdit = null;
          save();
          renderAll();
          notify("This conversation is clear and ready for a fresh start.");
        });

        // Pin conversation.
        $("#pinCurrentChatBtn")?.addEventListener("click", () => {
          const conversation = activeConversation();
          if (!conversation) return;
          conversation.pinned = !conversation.pinned;
          save();
          notify(
            conversation.pinned
              ? "Conversation pinned."
              : "Conversation unpinned.",
          );
          renderHistory();
        });

        // Export the active conversation as Markdown.
        $("#exportCurrentChatBtn")?.addEventListener("click", () => {
          const conversation = activeConversation();
          if (!conversation) {
            notify("There is no conversation to export.");
            return;
          }
          if(conversation.locked&&!state.unlockedIds.has(conversation.id)){notify("Unlock this chat before exporting it.");return;}

          const markdown =
            `# ${conversation.title}\n\n` +
            conversation.messages
              .map(
                (message) =>
                  `## ${message.role === "user" ? "You" : "Rainbow AI"}\n\n${message.content}`,
              )
              .join("\n\n---\n\n");

          downloadFile(
            "rainbow-ai-chat.md",
            markdown,
            "text/markdown;charset=utf-8",
          );
        });

        // Gateway settings.
        $("#gatewayUrlInput")?.addEventListener("change", (event) => {
          try {
            state.gateway = safeGateway(event.target.value);
            event.target.value = state.gateway;
            save();
            notify("Gateway URL saved.");
          } catch (error) {
            notify(error.message);
          }
        });

        $("#resetGatewayBtn")?.addEventListener("click", () => {
          state.gateway = DEFAULT_GATEWAY;
          if (el.gateway) el.gateway.value = DEFAULT_GATEWAY;
          save();
          notify(
            "Default Cloudflare Worker gateway restored.",
          );
        });

        $("#testGatewayBtn")?.addEventListener("click", async () => {
          const controller = new AbortController();
          const timeout = setTimeout(() => controller.abort(), 8000);
          try {
            const base = safeGateway(el.gateway?.value || state.gateway);
            const response = await fetch(`${base}/`, {
              method: "GET",
              headers: { "Accept": "application/json" },
              signal: controller.signal,
            });
            const contentType = response.headers.get("content-type") || "";
            const payload = contentType.toLowerCase().includes("application/json")
              ? await response.json()
              : null;
            if (!response.ok) throw new Error(`Gateway health check returned HTTP ${response.status}.`);
            if (payload?.adapter_status !== "online") {
              throw new Error("The URL responded, but it did not identify itself as the Rainbow AI FastAPI adapter.");
            }
            const backend = payload.llama_cpp_backend || "unknown";
            notify(backend === "connected"
              ? "FastAPI adapter is online and llama.cpp is connected."
              : `FastAPI adapter is online, but llama.cpp is ${backend}. Inference may not work yet.`);
          } catch (error) {
            notify(error.name === "AbortError"
              ? "Gateway health check timed out after 8 seconds."
              : `Gateway test failed: ${error.message}`);
          } finally {
            clearTimeout(timeout);
          }
        });

        // Theme selector, if present.
        $("#themeSelect")?.addEventListener("change", (event) => {
          setTheme(event.target.value);
        });
        $("#accentSelect")?.addEventListener("change", event => applyAccent(event.target.value));
        $("#gatewayModeSelect")?.addEventListener("change", event => {
          if (event.target.value === "fastapi") {
            state.gatewayMode = "fastapi";
            save();
            notify("FastAPI gateway protocol selected.");
          }
        });
        $("#requestTimeoutInput")?.addEventListener("input", event => {
          const seconds = Math.min(120, Math.max(10, Number(event.target.value) || 45));
          state.requestTimeout = seconds * 1000;
          const label = $("#requestTimeoutLabel");
          if (label) label.textContent = `${seconds}s`;
          save();
        });

        // Composer utility controls.
        $("#clearComposerBtn")?.addEventListener("click", () => {
          if (el.input) {
            el.input.value = "";
            el.input.style.height = "auto";
            el.input.focus();
          }
          if (el.send) el.send.disabled = !stagedRainbowFiles.length || state.busy;
          $("#clearComposerBtn")?.classList.add("hidden");
        });

        el.input?.addEventListener("input", () => {
          const hasText = Boolean(el.input.value.trim());
          if (el.send) el.send.disabled = (!hasText && stagedRainbowFiles.length === 0) || state.busy;
          $("#clearComposerBtn")?.classList.toggle("hidden", !el.input.value);
          const counter = $("#charCounter");
          if (counter) counter.textContent = `${el.input.value.length} chars`;
        });

        // Voice dictation is optional and browser-dependent. Ignore late events from stopped sessions.
        let recognition = null;
        $("#voiceInputBtn")?.addEventListener("click", () => {
          const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
          if (!SpeechRecognition) {
            notify("Voice dictation isn't supported by this browser.");
            return;
          }
          if (recognition) {
            const previous = recognition;
            recognition = null;
            try { previous.stop(); } catch (error) { console.warn("Voice dictation could not stop cleanly.", error); }
            return;
          }
          let instance = null;
          try {
            instance = new SpeechRecognition();
            recognition = instance;
            instance.lang = navigator.language || "en-US";
            instance.interimResults = true;
            instance.continuous = false;
            instance.onresult = (event) => {
              if (recognition !== instance) return;
              let transcript = "";
              for (let i = event.resultIndex; i < event.results.length; i++) transcript += event.results[i][0].transcript;
              if (el.input && transcript) {
                el.input.value = transcript;
                el.input.dispatchEvent(new Event("input", { bubbles: true }));
              }
            };
            instance.onerror = (event) => {
              if (recognition !== instance) return;
              const reason = event?.error === "not-allowed" || event?.error === "service-not-allowed"
                ? "Allow microphone access in your browser to use voice dictation."
                : "Voice dictation failed. Please try again or type your message.";
              notify(reason);
            };
            instance.onend = () => { if (recognition === instance) recognition = null; };
            instance.start();
            notify("Listening…");
          } catch (error) {
            if (recognition === instance) recognition = null;
            console.warn("Rainbow AI voice dictation could not start.", error);
            notify("Voice dictation couldn't start. Check microphone permission and use HTTPS or localhost.");
          }
        });

        // Keep the model selector limited to the configured model.
        if (el.model) {
          if (![...el.model.options].some(option => option.value === MODEL)) {
            const option = document.createElement("option");
            option.value = MODEL;
            option.textContent = MODEL;
            el.model.appendChild(option);
          }
          el.model.value = MODEL;
        }


        // --- Core interaction repair: wire controls that were present in the UI
        // but had no handlers in the previous build.
        const starterItems = [
          ["Explain a difficult topic", "Explain a difficult topic in simple steps, with an example."],
          ["Help me write code", "Help me write and debug code. Ask for missing requirements first."],
          ["Plan a project", "Help me plan a project with milestones, risks, and next actions."],
          ["Summarize and analyze", "Give me a structured summary, key insights, and open questions."]
        ];

        function renderStarterPrompts() {
          const grid = $("#starterPromptsGrid");
          if (!grid) return;
          grid.replaceChildren();
          for (const [label, prompt] of starterItems) {
            const button = document.createElement("button");
            button.type = "button";
            button.className = "starter-card starter-prompt-btn";
            button.dataset.prompt = prompt;
            button.textContent = label;
            grid.appendChild(button);
          }
        }

        function togglePanel(id, show) {
          const panel = document.getElementById(id);
          if (panel) panel.classList.toggle("hidden", !show);
        }

        function showSettingsTab(tabName) {
          $$("[data-settings-tab]").forEach((button) => {
            const active = button.dataset.settingsTab === tabName;
            button.classList.toggle("active", active);
            button.setAttribute("aria-selected", String(active));
          });
          $$("[data-settings-panel]").forEach((panel) => {
            const active = panel.dataset.settingsPanel === tabName;
            panel.classList.toggle("hidden", !active);
            panel.style.display = active ? "flex" : "none";
            panel.setAttribute("aria-hidden", String(!active));
          });
        }

        function showPromptCategory(category) {
          $$("[data-prompt-cat]").forEach((button) => {
            const active = button.dataset.promptCat === category;
            button.classList.toggle("active", active);
            button.setAttribute("aria-selected", String(active));
          });
          $$("[data-prompt-category]").forEach((item) => {
            item.classList.toggle("hidden", category !== "all" && item.dataset.promptCategory !== category);
          });
        }


/* RAINBOW_FILE_INTELLIGENCE_V1 — shared local format detection and extraction. */
(function(){
 "use strict";
 const textExt=new Set("txt md markdown csv tsv json jsonl xml html htm log yaml yml toml py js ts css sql sh ipynb rtf".split(" "));
 const extOf=n=>(String(n||"").split(".").pop()||"").toLowerCase();
 const limit=t=>String(t||"").slice(0,180000);
 async function extract(file){
  if(!file)throw new Error("No file selected.");
  if(file.size>25*1024*1024)throw new Error("File exceeds Rainbow's 25 MB local extraction limit.");
  const ext=extOf(file.name),type=(file.type||"").toLowerCase(),meta={name:file.name,type:type||"unknown",size:file.size,extension:ext||"none",lastModified:file.lastModified||null};
  if(textExt.has(ext)||type.startsWith("text/")||type==="application/json"){const raw=await file.text();return{text:limit(raw),meta,status:"extracted",note:raw.length>180000?"Text limited to 180,000 characters.":""};}
  if(ext==="pdf"||type==="application/pdf"){
   if(!window.pdfjsLib)throw new Error("PDF parser unavailable; check your connection.");
   pdfjsLib.GlobalWorkerOptions.workerSrc="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";
   const pdf=await pdfjsLib.getDocument({data:await file.arrayBuffer(),maxImageSize:1024*1024}).promise,parts=[];
   let extractedChars=0,pagesRead=0;
   for(let n=1;n<=Math.min(pdf.numPages,120)&&extractedChars<180000;n++){
    const page=await pdf.getPage(n),data=await page.getTextContent();
    const pageText="[Page "+n+"] "+data.items.map(x=>x.str).join(" ");
    const remaining=180000-extractedChars,chunk=pageText.slice(0,remaining);
    parts.push(chunk);extractedChars+=chunk.length;pagesRead=n;
    if(chunk.length<pageText.length)break;
   }
   return{text:parts.join("\n\n"),meta,status:"extracted",note:pdf.numPages>pagesRead?"Extracted the first "+pagesRead+" pages, up to the 180,000-character safety limit.":""};
  }
  if(ext==="docx"||type.includes("wordprocessingml")){
   if(!window.mammoth)throw new Error("DOCX parser unavailable; check your connection.");
   const out=await mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});return{text:limit(out.value),meta,status:"extracted",note:out.messages?.map(x=>x.message).join("; ")||""};
  }
  if(["xlsx","xlsm"].includes(ext)){
   if(!window.XLSX)throw new Error("Spreadsheet parser unavailable; check your connection.");
   const wb=XLSX.read(await file.arrayBuffer(),{type:"array"}),parts=wb.SheetNames.slice(0,30).map(n=>"[Sheet: "+n+"]\n"+XLSX.utils.sheet_to_csv(wb.Sheets[n]));
   return{text:limit(parts.join("\n\n")),meta,status:"extracted",note:wb.SheetNames.length>30?"First 30 sheets extracted.":""};
  }
  if(["png","jpg","jpeg","webp","bmp","tif","tiff"].includes(ext)){
   let dimensions="";if(type.startsWith("image/")&&"createImageBitmap"in window){try{const b=await createImageBitmap(file);dimensions=b.width+" × "+b.height;b.close();}catch(e){}}
   return{text:"",meta:{...meta,dimensions},status:"metadata-only",note:"Image accepted. The Rainbow gateway extracts visible text with OCR; the text-only model does not understand visual image details."};
  }
  if(["mp3","wav","m4a","aac","ogg","flac","mp4","mov","webm","mkv"].includes(ext)||type.startsWith("audio/")||type.startsWith("video/"))
   return{text:"",meta,status:"unsupported",note:"Audio and video attachments are not supported yet. Transcription and video analysis are not connected."};
  return{text:"",meta,status:"unsupported",note:"This file format is not supported by the connected Rainbow gateway yet."};
 }
 window.RainbowFileIntelligence={extract,version:1};
})();

        // Attachment transport v2: keep real File objects in memory until the request.
        const stagedRainbowFiles = [];
        const stagedRainbowIds = new WeakMap();
        const attachmentInput = $("#fileAttachmentInput");
        function renderStagedRainbowFiles() {
          const host = $("#composerAttachments");
          if (!host) return;
          host.replaceChildren();
          host.classList.toggle("hidden", stagedRainbowFiles.length === 0);
          stagedRainbowFiles.forEach((file, index) => {
            const pill = document.createElement("span");
            pill.className = "staged-file-pill";
            pill.textContent = (file.type.startsWith("image/") ? "Image: " : "File: ") + file.name;
            const remove = document.createElement("button");
            remove.type = "button"; remove.className = "staged-file-remove";
            remove.setAttribute("aria-label", "Remove " + file.name); remove.textContent = "×";
            remove.addEventListener("click", () => { stagedRainbowFiles.splice(index, 1); renderStagedRainbowFiles(); if (el.send) el.send.disabled = (!String(el.input?.value || "").trim() && stagedRainbowFiles.length === 0) || state.busy; });
            pill.appendChild(remove); host.appendChild(pill);
          });
        }
        $("#attachFileBtn")?.addEventListener("click", () => attachmentInput?.click());
        attachmentInput?.addEventListener("change", async () => {
          const files = Array.from(attachmentInput.files || []);
          if (!files.length) return;
          if (stagedRainbowFiles.length + files.length > 8) {
            notify("You can attach up to 8 files per message.");
            attachmentInput.value = "";
            return;
          }
          let added = 0;
          let queuedBytes = stagedRainbowFiles.reduce((sum, file) => sum + file.size, 0);
          for (const file of files) {
            try {
              if (file.size > 25 * 1024 * 1024) throw new Error("Maximum attachment size is 25 MB.");
              if (queuedBytes + file.size > 40 * 1024 * 1024) throw new Error("Combined attachments cannot exceed 40 MB.");
              const result = await window.RainbowFileIntelligence.extract(file);
              if (result.status === "unsupported") throw new Error(result.note || "This file format is not supported.");
              if (result.text) indexRainbowText(file.name, result.text);
              stagedRainbowFiles.push(file);
              queuedBytes += file.size;
              added++;
            } catch (error) { notify(file.name + ": " + (error?.message || "could not be processed")); }
          }
          renderStagedRainbowFiles();
          if (el.send) el.send.disabled = (!String(el.input?.value || "").trim() && stagedRainbowFiles.length === 0) || state.busy;
          if (added) notify(added + " attachment(s) ready. Documents are extracted as text; images use OCR only, not visual understanding.");
          attachmentInput.value = "";
        });
        async function rainbowFileToPayload(file) {
          const bytes = new Uint8Array(await file.arrayBuffer());
          let binary = "";
          const chunkSize = 0x8000;
          for (let offset = 0; offset < bytes.length; offset += chunkSize) {
            binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + chunkSize, bytes.length)));
          }
          return {
            id: (crypto.randomUUID ? crypto.randomUUID() : "att-" + Date.now() + "-" + Math.random().toString(36).slice(2)),
            name: file.name,
            mime_type: file.type || "application/octet-stream",
            size: file.size,
            type: file.type.startsWith("image/") ? "image" : "document",
            content_base64: btoa(binary)
          };
        }

        // Study mode visibly toggles and persists.
        $("#studyModeToggleBtn")?.addEventListener("click", () => {
          state.studyMode = !state.studyMode;
          $("#studyModeToggleBtn").setAttribute("aria-pressed", String(state.studyMode));
          document.documentElement.classList.toggle("study-mode", state.studyMode);
          save();
          notify("Study Mode " + (state.studyMode ? "enabled" : "disabled") + ".");
        });

        // Clear active project filter.
        $("#clearActiveProjectBtn")?.addEventListener("click", () => {
          $("#activeProjectBanner")?.classList.add("hidden");
          $$(".history-item").forEach(item => item.hidden = false);
          $$("[data-filter]").forEach(item => {
            item.classList.toggle("active", item.dataset.filter === "all");
            item.setAttribute("aria-selected", String(item.dataset.filter === "all"));
          });
          notify("Project filter cleared.");
        });

        // Assigning a project opens the projects panel instead of being a dead button.
        $("#assignProjectToChatBtn")?.addEventListener("click", () => openModal("projectsModal"));

        // Backup and restore local workspace data.
        $("#exportAllDataBtn")?.addEventListener("click", () => {
          const payload = {
            version: 1,
            exportedAt: new Date().toISOString(),
            app: "Rainbow AI",
            state: {
              conversations: state.conversations,
              activeId: state.activeId,
              gateway: state.gateway,
              theme: state.theme,
              accent: document.documentElement.dataset.accent || "rainbow",
              customSystemPrompt: $("#customSystemPromptInput")?.value || "",
              studyMode: state.studyMode
            },
            profile: (() => { try { return JSON.parse(localStorage.getItem("rainbow_ai_profile") || "{}"); } catch { return {}; } })(),
            storage: (() => {
              const data = {};
              const prefixes = ["rainbow_ai_", "rainbow_nova_", "rainbow_agents_", "rainbow_workspace_v1:"];
              const keys = new Set(["rainbow.workspace.windows.v1", "rainbow.sidebar.personalization.v1", "knowledge-graph", "memory-vault"]);
              try {
                for (let i = 0; i < localStorage.length; i++) {
                  const key = localStorage.key(i);
                  if (key && (keys.has(key) || prefixes.some(prefix => key.startsWith(prefix))) && key !== "rainbow:handoff:v1") {
                    const value = localStorage.getItem(key);
                    if (value !== null) data[key] = value;
                  }
                }
              } catch (error) { console.warn("Some optional module data could not be included in the backup.", error); }
              return data;
            })()
          };
          downloadFile("rainbow-ai-backup.json", JSON.stringify(payload, null, 2), "application/json;charset=utf-8");
          notify("Workspace backup prepared.");
        });
        $("#importDataBtn")?.addEventListener("click", () => $("#importDataInput")?.click());
        $("#importDataInput")?.addEventListener("change", async event => {
          const file = event.target.files?.[0];
          if (!file) return;
          try {
            if (file.size > 5 * 1024 * 1024) throw new Error("Backup file must be 5 MB or smaller.");
            const parsed = JSON.parse(await file.text());
            const imported = parsed.state || parsed;
            if (!Array.isArray(imported.conversations)) throw new Error("This file is not a valid Rainbow AI backup.");
            const seenConversationIds = new Set();
            const normalized = imported.conversations
              .filter(c => c && typeof c.id === "string" && c.id.trim() && c.id.length <= 128 && Array.isArray(c.messages) && !seenConversationIds.has(c.id) && seenConversationIds.add(c.id))
              .map(c => {
                const lockSalt = typeof c.lockSalt === "string" && /^[a-f0-9]{32}$/i.test(c.lockSalt) ? c.lockSalt : "";
                const lockHash = typeof c.lockHash === "string" && /^[a-f0-9]{64}$/i.test(c.lockHash) ? c.lockHash : "";
                return {
                  ...c,
                  id: c.id,
                  title: typeof c.title === "string" && c.title.trim() ? c.title.trim().slice(0, 120) : "Imported conversation",
                  messages: c.messages.filter(m => m && ["user","assistant"].includes(m.role) && typeof m.content === "string")
                    .slice(-2000).map(m => ({ role: m.role, content: m.content.slice(0, 120000) })),
                  pinned: Boolean(c.pinned),
                  hidden: Boolean(c.hidden),
                  locked: Boolean(c.locked && lockSalt && lockHash),
                  lockSalt,
                  lockHash,
                  lockAlgorithm: c.lockAlgorithm === "PBKDF2-SHA-256" && Number.isSafeInteger(c.lockIterations) && c.lockIterations >= 100000 ? "PBKDF2-SHA-256" : "SHA-256-legacy",
                  lockIterations: c.lockAlgorithm === "PBKDF2-SHA-256" && Number.isSafeInteger(c.lockIterations) && c.lockIterations >= 100000 ? Math.min(310000, c.lockIterations) : 1,
                  titleAttempted: Boolean(c.titleAttempted),
                  titleGenerated: Boolean(c.titleGenerated),
                  titleUserEdited: Boolean(c.titleUserEdited),
                  // Invalidate any title request still running for an ID reused by this import.
                  titleGenerationVersion: (Number(c.titleGenerationVersion) || 0) + 1,
                  createdAt: Number.isFinite(c.createdAt) && c.createdAt > 0 ? c.createdAt : Date.now()
                };
              });
            if (!normalized.length) throw new Error("The backup contains no valid conversations.");
            // Imported lock state must be re-authenticated in this browser. Never
            // carry unlock grants or an in-progress prompt edit across a full import.
            if (state.controller) state.controller.abort();
            state.unlockedIds.clear();
            state.pendingEdit = null;
            state.conversations = normalized;
            state.activeId = normalized.some(c => c.id === imported.activeId) ? imported.activeId : normalized[0].id;
            if (["dark","midnight","light"].includes(imported.theme)) state.theme = imported.theme;
            if (["rainbow","ocean","emerald","sunset","violet"].includes(imported.accent)) applyAccent(imported.accent);
            if (typeof imported.customSystemPrompt === "string" && $("#customSystemPromptInput")) { $("#customSystemPromptInput").value = imported.customSystemPrompt.slice(0, 12000); try { localStorage.setItem(CUSTOM_SYSTEM_PROMPT_KEY, $("#customSystemPromptInput").value); } catch {} }
            if (typeof imported.gateway === "string") {
              try { state.gateway = safeGateway(imported.gateway); } catch {}
            }
            state.studyMode = Boolean(imported.studyMode);
            if (parsed.profile && typeof parsed.profile === "object" && !Array.isArray(parsed.profile)) localStorage.setItem("rainbow_ai_profile", JSON.stringify(parsed.profile));
            // Restore only Rainbow-owned storage namespaces; never import arbitrary
            // localStorage keys supplied by a backup file.
            if (parsed.storage && typeof parsed.storage === "object" && !Array.isArray(parsed.storage)) {
              const allowedPrefixes = ["rainbow_ai_", "rainbow_nova_", "rainbow_agents_", "rainbow_workspace_v1:"];
              const allowedKeys = new Set(["rainbow.workspace.windows.v1", "rainbow.sidebar.personalization.v1", "knowledge-graph", "memory-vault"]);
              for (const [key, value] of Object.entries(parsed.storage)) {
                if (typeof key === "string" && typeof value === "string" && (allowedKeys.has(key) || allowedPrefixes.some(prefix => key.startsWith(prefix))) && key !== "rainbow:handoff:v1") {
                  try { localStorage.setItem(key, value); } catch (storageError) { console.warn("A module backup item could not be restored:", key, storageError); }
                }
              }
            }
            save(); setTheme(state.theme); renderAll(); syncProfile();
            if (el.gateway) el.gateway.value = state.gateway;
            notify("Backup imported successfully. Reload Rainbow AI to apply restored Workspace windows and module settings.");
          } catch (error) { notify(error.message || "Could not import this backup."); }
          finally { event.target.value = ""; }
        });

        // Destructive actions require confirmation.
        $("#wipeAllStorageBtn")?.addEventListener("click", async () => {
          if (!await window.confirm("Erase Rainbow AI's saved chats, settings, and profile from this browser? This cannot be undone.")) return;
          try {
            // Remove Rainbow AI-owned persisted data, including modules that were
            // added after the original reset list was written. Leave unrelated
            // applications' localStorage entries untouched.
            const ownedPrefixes = ["rainbow_ai_", "rainbow_nova_", "rainbow_agents_", "rainbow_workspace_"];
            const ownedKeys = new Set(["rainbow:handoff:v1", "rainbow.workspace.windows.v1", "rainbow.sidebar.personalization.v1", "knowledge-graph", "memory-vault"]);
            for (let i = localStorage.length - 1; i >= 0; i--) {
              const key = localStorage.key(i);
              if (key && (ownedKeys.has(key) || ownedPrefixes.some(prefix => key.startsWith(prefix)))) localStorage.removeItem(key);
            }
          } catch (error) { console.warn("Some Rainbow AI browser data could not be cleared.", error); }
          state.conversations = [];
          state.unlockedIds.clear();
          state.pendingEdit = null;
          if (state.controller) state.controller.abort();
          state.activeId = null;
          state.gateway = DEFAULT_GATEWAY;
          state.theme = "dark";
          state.studyMode = false;
          if (secondaryInput) secondaryInput.value = "";
          if ($("#customSystemPromptInput")) $("#customSystemPromptInput").value = "";
          ["proProfessionInput","proIndustryInput","proExpertiseInput","proResponseStyleInput","proExpertiseAreasInput","proGoalsInput","proCustomInstructionsInput"].forEach(id => { const field = document.getElementById(id); if (field) field.value = id === "proResponseStyleInput" ? "balanced" : ""; });
          if (typeof customTemplates !== "undefined") { customTemplates = []; if (typeof renderCustomTemplates === "function") renderCustomTemplates(); }
          if (typeof novaHistory !== "undefined") novaHistory = [];
          newConversation(); setTheme("dark"); applyAccent("rainbow"); syncProfile();
          if (el.gateway) el.gateway.value = state.gateway;
          notify("Local Rainbow AI data erased.");
        });
        $("#privacyClearHistoryBtn")?.addEventListener("click", async () => {
          if (!await window.confirm("Delete all conversations from this browser? This cannot be undone.")) return;
          state.conversations = [];
          state.unlockedIds.clear();
          state.pendingEdit = null;
          if (state.controller) state.controller.abort();
          if (el.input) { el.input.value = ""; el.input.placeholder = "Message Rainbow AI… (Enter to send)"; }
          state.activeId = null;
          save(); newConversation(); closeModal("privacyModal");
          notify("Chat history deleted.");
        });
        $("#clearAllAlertsBtn")?.addEventListener("click", () => {
          const list = $("#alertsListContainer");
          if (list) list.replaceChildren();
          notify("Alerts cleared.");
        });
        $("#copyDiagnosticsBtn")?.addEventListener("click", async () => {
          const diagnostics = {
            app: "Rainbow AI",
            theme: state.theme,
            conversationCount: state.conversations.length,
            activeConversation: Boolean(activeConversation()),
            gatewayConfigured: Boolean(state.gateway),
            online: navigator.onLine,
            userAgent: navigator.userAgent
          };
          try {
            await copyTextToClipboard(JSON.stringify(diagnostics, null, 2));
            notify("Sanitized diagnostics copied.");
          } catch { notify("Clipboard access was blocked by the browser."); }
        });

        // Wire sidebar Canvas entry and visible mode controls.
        $("#sidebarCanvasBtn")?.addEventListener("click", () => {
          state.canvasOpen = true;
          togglePanel("canvasDrawer", true);
          $("#canvasToggleBtn")?.setAttribute("aria-pressed", "true");
        });
        $("#canvasToggleBtn")?.addEventListener("click", () => {
          state.canvasOpen = !state.canvasOpen;
          togglePanel("canvasDrawer", state.canvasOpen);
          $("#canvasToggleBtn")?.setAttribute("aria-pressed", String(state.canvasOpen));
        });
        $("#canvasModeEditBtn")?.addEventListener("click", () => {
          $("#canvasTextarea")?.classList.remove("hidden"); $("#canvasPreviewPane")?.classList.add("hidden");
        });
        $("#canvasModePreviewBtn")?.addEventListener("click", () => {
          $("#canvasTextarea")?.classList.add("hidden"); $("#canvasPreviewPane")?.classList.remove("hidden");
          const preview = $("#canvasPreviewPane");
          const editor = $("#canvasTextarea");
          if (preview && editor) {
            preview.textContent = editor.value || "";
          }
        });
        $("#canvasCopyBtn")?.addEventListener("click", async () => {
          const editor = $("#canvasTextarea");
          if (!editor) return notify("Canvas editor is unavailable.");
          try {
            await copyTextToClipboard(editor.value);
            notify("Canvas content copied.");
          } catch { notify("Clipboard access was blocked by the browser."); }
        });
        $("#canvasDownloadBtn")?.addEventListener("click", () => {
          const editor = $("#canvasTextarea");
          if (editor) downloadFile("rainbow-canvas.md", editor.value, "text/markdown;charset=utf-8");
          else notify("Canvas editor is unavailable.");
        });
        $("#canvasSnapshotBtn")?.addEventListener("click", () => {
          const editor = $("#canvasTextarea");
          if (!editor) return notify("Canvas editor is unavailable.");
          try {
            localStorage.setItem("rainbow_ai_canvas_snapshot", editor.value);
            notify("Canvas snapshot saved in this browser.");
          } catch { notify("Could not save the Canvas snapshot."); }
        });
        $("#canvasAskAiRefineBtn")?.addEventListener("click", () => {
          const editor = $("#canvasTextarea");
          const prompt = editor?.value.trim();
          if (!prompt) return notify("Add some content to Canvas first.");
          closeModal("canvasDrawer");
          if (el.input) el.input.value = "Improve and refine the following content. Return the revised version and briefly explain the changes:\n\n" + prompt;
          sendMessage();
        });

const canvasToolbar=$(".canvas-toolbar");if(canvasToolbar){const addCanvasTool=(id,label,fn)=>{if($("#"+id))return;const b=document.createElement("button");b.id=id;b.type="button";b.className="btn btn-secondary";b.textContent=label;b.addEventListener("click",fn);canvasToolbar.appendChild(b);};
addCanvasTool("canvasTocBtn","Auto TOC",()=>{const e=$("#canvasTextarea");if(!e)return;const heads=[...e.value.matchAll(/^#{1,3}\s+(.+)$/gm)];if(!heads.length)return notify("Add Markdown headings first.");const toc="## Contents\n"+heads.map(m=>"- ["+m[1]+"](#"+m[1].toLowerCase().replace(/[^a-z0-9 -]/g,"").trim().replace(/\s+/g,"-")+")").join("\n")+"\n\n";e.value=toc+e.value;notify("Table of contents added.");});
addCanvasTool("canvasFormatBtn","Executive format",()=>{const e=$("#canvasTextarea");if(!e||!e.value.trim())return notify("Canvas is empty.");e.value="# Executive Summary\n\n"+e.value.trim()+"\n\n## Key Takeaways\n\n- Add the main decision or insight here.\n- Add supporting evidence and next steps.\n";notify("Executive structure added; review the takeaways.");});
addCanvasTool("canvasTestsBtn","Extract tests",()=>{const e=$("#canvasTextarea");if(!e||!e.value.trim())return notify("Paste code into Canvas first.");if(el.input)el.input.value="Review this code and generate a practical unit-test suite and useful docstrings. Preserve the original code and clearly label assumptions.\n\n"+e.value;sendMessage();});
addCanvasTool("canvasDiffBtn","Suggest patch",()=>{const e=$("#canvasTextarea");if(!e||!e.value.trim())return notify("Canvas is empty.");if(el.input)el.input.value="Review this document and return a unified diff patch. Use - lines for removals and + lines for additions, then explain the changes.\n\n"+e.value;sendMessage();});}
        // Settings tabs and save action.
        $$("[data-settings-tab]").forEach((button) => button.addEventListener("click", () => showSettingsTab(button.dataset.settingsTab)));
        $("#saveSettingsBtn")?.addEventListener("click", () => {
          const theme = $("#themeSelect")?.value;
          if (theme) setTheme(theme);
          const gatewayInput = $("#gatewayUrlInput");
          if (gatewayInput) {
            try { state.gateway = safeGateway(gatewayInput.value); gatewayInput.value = state.gateway; }
            catch (error) { notify(error.message); return; }
          }
          save();
          closeModal("settingsModal");
          notify("Settings saved.");
        });

        // Prompt Library: built-in curated prompts plus user-created templates.
        const TEMPLATE_KEY="rainbow_ai_custom_templates";
        let customTemplates=[];
        try{const saved=JSON.parse(localStorage.getItem(TEMPLATE_KEY)||"[]");if(Array.isArray(saved))customTemplates=saved;}catch{}
        const curatedPrompts=[
          {id:"write-polished",name:"Polish my writing",category:"writing",description:"Improve clarity, flow and tone without losing my voice.",prompt:"Act as an expert editor. Improve the text I provide for clarity, flow, grammar and impact while preserving my meaning and natural voice. Explain the most important changes briefly. Text: [paste text]"},
          {id:"write-from-brief",name:"Write from a brief",category:"writing",description:"Turn rough notes into a clear, finished piece.",prompt:"Turn the notes below into a polished [email/article/post/document]. Audience: [audience]. Goal: [goal]. Tone: [tone]. Organize the ideas logically, fill no gaps with invented facts, and flag anything that needs my input. Notes: [paste notes]"},
          {id:"brainstorm",name:"Creative brainstorm",category:"writing",description:"Generate distinct ideas, then develop the strongest ones.",prompt:"Help me brainstorm [topic]. Generate 12 genuinely different ideas, group related ones, and identify the 3 with the most potential. For each finalist, explain its appeal, practical next step and biggest challenge."},
          {id:"debug",name:"Debug my code",category:"coding",description:"Find the root cause before suggesting a fix.",prompt:"Act as a careful senior software engineer. Diagnose this issue before proposing changes. Explain the likely root cause, show the smallest safe fix, identify edge cases, and provide a test to verify it. Environment: [language/framework]. Error or unexpected behavior: [details]. Code: [paste code]"},
          {id:"code-review",name:"Thorough code review",category:"coding",description:"Review correctness, security, performance and maintainability.",prompt:"Review the code below for correctness, security, performance, accessibility and maintainability. Prioritize findings by severity, cite the relevant code, explain the impact, and suggest concrete fixes. Do not invent issues. Code: [paste code]"},
          {id:"build-feature",name:"Plan a feature implementation",category:"coding",description:"Break a feature into a practical, testable implementation plan.",prompt:"Help me implement this feature in [project/stack]. First identify assumptions and missing requirements. Then propose an architecture, files likely to change, ordered implementation steps, edge cases, tests and a concise definition of done. Feature: [describe feature]"},
          {id:"learn-topic",name:"Learn a difficult topic",category:"learning",description:"Build understanding step by step with examples.",prompt:"Teach me [topic] at a [beginner/intermediate/advanced] level. Start with an intuitive explanation, build the concepts step by step, use a practical example, point out common misconceptions, then give me 3 short questions to check my understanding."},
          {id:"study-plan",name:"Create a study plan",category:"learning",description:"Create a realistic learning schedule with checkpoints.",prompt:"Create a realistic [duration] study plan for learning [subject]. I can study [time available] per day and currently know [starting level]. Include weekly goals, focused practice, revision, useful projects and checkpoints to measure progress."},
          {id:"explain-simply",name:"Explain it simply",category:"learning",description:"Make a complex idea understandable without oversimplifying.",prompt:"Explain [concept] in plain language. Use an everyday analogy, a concrete example, and then a slightly more technical explanation. Define unfamiliar terms and finish with a short summary."},
          {id:"research-brief",name:"Research briefing",category:"research",description:"Compare evidence and separate facts from uncertainty.",prompt:"Prepare a balanced research briefing on [topic]. Cover the key questions, established facts, competing viewpoints, evidence quality, uncertainties and practical implications. Distinguish verified information from interpretation and provide credible sources when available."},
          {id:"compare-options",name:"Compare options",category:"research",description:"Evaluate choices against consistent criteria.",prompt:"Compare [option A], [option B] and [option C] for [use case]. Establish fair evaluation criteria, compare strengths and weaknesses, identify hidden trade-offs, and conclude with which option fits each type of user. State assumptions and unknowns."},
          {id:"summarize",name:"Summarize a document",category:"research",description:"Extract the essentials, decisions and open questions.",prompt:"Summarize the material below. Provide an executive summary, key points, important details or figures, decisions, risks, and unanswered questions. Preserve nuance and do not add facts absent from the source. Material: [paste text]"},
          {id:"project-roadmap",name:"Build a project roadmap",category:"planning",description:"Turn a goal into milestones, dependencies and next steps.",prompt:"Create a practical roadmap for [project]. Break it into phases and milestones, list tasks and dependencies, estimate effort qualitatively, identify risks and mitigations, and define measurable completion criteria. Constraints: [time/budget/team]"},
          {id:"weekly-plan",name:"Plan my week",category:"planning",description:"Organize priorities into a manageable weekly plan.",prompt:"Help me plan the coming week. My priorities are [list]. Available time: [details]. Identify the most important outcomes, arrange tasks into a realistic schedule, leave buffer time, and suggest what to defer."},
          {id:"decision",name:"Make a thoughtful decision",category:"planning",description:"Clarify trade-offs and test assumptions before choosing.",prompt:"Help me decide whether to [decision]. Clarify the goal, list realistic options, compare benefits, costs and risks, surface assumptions, and identify what information would change the decision. End with a reasoned recommendation and a low-risk next step."}
        ];
        let activePromptCategory="all";
        function renderPromptLibrary(){
          const grid=$("#promptStudioGrid");if(!grid)return;
          const query=($("#promptStudioSearchInput")?.value||"").trim().toLowerCase();
          const items=[...curatedPrompts,...customTemplates.map(t=>({...t,id:"custom:"+t.id,name:t.name,description:t.description||"Your saved reusable prompt.",prompt:t.prompt,category:t.category||"custom",isCustom:true,originalId:t.id}))];
          const visible=items.filter(t=>(activePromptCategory==="all"||(activePromptCategory==="custom"?t.isCustom:t.category===activePromptCategory))&&(!query||[t.name,t.description,t.category,t.prompt].join(" ").toLowerCase().includes(query)));
          grid.replaceChildren();
          visible.forEach(t=>{
            const card=document.createElement("article");card.className="prompt-template-card";card.dataset.promptCategory=t.category;
            const meta=document.createElement("span");meta.className="prompt-template-category";meta.textContent=t.category.charAt(0).toUpperCase()+t.category.slice(1);
            const title=document.createElement("strong");title.textContent=t.name;
            const desc=document.createElement("p");desc.textContent=t.description||t.prompt.slice(0,150);
            const actions=document.createElement("div");actions.className="prompt-template-actions";
            const add=(label,fn)=>{const b=document.createElement("button");b.type="button";b.className="btn btn-secondary";b.textContent=label;b.addEventListener("click",fn);actions.appendChild(b);};
            add("Use prompt",()=>{if(el.input){el.input.value=t.prompt;el.input.dispatchEvent(new Event("input",{bubbles:true}));}closeModal("promptStudioModal");el.input?.focus();});
            add("Copy",async()=>{try{await copyTextToClipboard(t.prompt);notify("Prompt copied.");}catch{notify("Clipboard access was blocked.");}});
            if(t.isCustom){
              add("Edit",()=>{$("#editPromptIdInput").value=t.originalId;$("#newPromptTitleInput").value=t.name;$("#newPromptContentInput").value=t.prompt;$("#newPromptCategorySelect").value=t.category;togglePanel("promptEditorForm",true);});
              add("Delete",async()=>{if(!await window.confirm("Delete this prompt template?"))return;customTemplates=customTemplates.filter(x=>x.id!==t.originalId);localStorage.setItem(TEMPLATE_KEY,JSON.stringify(customTemplates));renderPromptLibrary();notify("Prompt deleted.");});
            }else{
              add("Save",()=>{const id=(crypto.randomUUID&&crypto.randomUUID())||String(Date.now());customTemplates.unshift({id,name:t.name,prompt:t.prompt,category:t.category,description:t.description});try{localStorage.setItem(TEMPLATE_KEY,JSON.stringify(customTemplates));renderPromptLibrary();notify("Prompt saved to My Saved Prompts.");}catch{notify("Could not save this prompt on the device.");}});
            }
            card.append(meta,title,desc,actions);grid.appendChild(card);
          });
          if(!visible.length){const empty=document.createElement("div");empty.className="prompt-library-empty";empty.textContent=query?"No prompts match your search. Try another keyword or category.":activePromptCategory==="custom"?"You haven't saved any prompts yet. Browse All Templates and tap Save to build your own library.":"No prompts in this category yet.";grid.appendChild(empty);}
        }
        function showPromptCategory(category){
          activePromptCategory=category;
          $$("[data-prompt-cat]").forEach(button=>{const active=button.dataset.promptCat===category;button.classList.toggle("active",active);button.setAttribute("aria-selected",String(active));});
          renderPromptLibrary();
        }
        $$("[data-prompt-cat]").forEach(button=>button.addEventListener("click",()=>showPromptCategory(button.dataset.promptCat)));
        $("#promptStudioSearchInput")?.addEventListener("input",renderPromptLibrary);
        $("#toggleNewPromptFormBtn")?.addEventListener("click",()=>{$("#editPromptIdInput").value="";$("#newPromptTitleInput").value="";$("#newPromptContentInput").value="";$("#newPromptCategorySelect").value="custom";togglePanel("promptEditorForm",true);});
        $("#cancelPromptFormBtn")?.addEventListener("click",()=>togglePanel("promptEditorForm",false));
        $("#savePromptTemplateBtn")?.addEventListener("click",()=>{const name=$("#newPromptTitleInput")?.value.trim(),promptText=$("#newPromptContentInput")?.value.trim();if(!name||!promptText)return notify("Enter a template name and prompt first.");const id=$("#editPromptIdInput")?.value;const item={id:id||((crypto.randomUUID&&crypto.randomUUID())||String(Date.now())),name,prompt:promptText,category:$("#newPromptCategorySelect")?.value||"custom"};if(id)customTemplates=customTemplates.map(t=>t.id===id?item:t);else customTemplates.unshift(item);try{localStorage.setItem(TEMPLATE_KEY,JSON.stringify(customTemplates));}catch{notify("Could not save this prompt on the device.");return;}renderPromptLibrary();togglePanel("promptEditorForm",false);notify(id?"Template updated.":"Template saved.");});
        renderPromptLibrary();

        // Projects: provide a functional local create/list flow.
        $("#toggleNewProjectFormBtn")?.addEventListener("click", () => togglePanel("projectEditorForm", true));
        $("#cancelProjectFormBtn")?.addEventListener("click", () => togglePanel("projectEditorForm", false));
        $("#saveProjectBtn")?.addEventListener("click", () => {
          const name = $("#projectNameInput")?.value.trim();
          const description = $("#projectDescInput")?.value.trim() || "";
          if (!name) return notify("Enter a project name first.");
          const list = $("#projectsGrid");
          if (!list) return notify("Project list is unavailable in this build.");
          const card = document.createElement("div");
          card.className = "project-card";
          const heading = document.createElement("strong");
          heading.textContent = name;
          const detail = document.createElement("p");
          detail.textContent = description;
          card.append(heading, detail);
          list.appendChild(card);
          togglePanel("projectEditorForm", false);
          $("#projectNameInput").value = ""; $("#projectDescInput").value = "";
          notify("Project added to this session.");
        });

        // Global Search across saved chat titles and messages.
        const globalSearchInput=$("#globalSearchInput"), globalSearchResults=$("#globalSearchResults"), globalSearchStats=$("#globalSearchStats");
        function runGlobalSearch(){if(!globalSearchInput||!globalSearchResults)return;const q=globalSearchInput.value.trim().toLowerCase();globalSearchResults.replaceChildren();if(!q){if(globalSearchStats)globalSearchStats.textContent="Type a keyword or phrase to search your entire local history.";return;}let found=0;for(const chat of state.conversations){const titleHit=(chat.title||"").toLowerCase().includes(q);const match=(chat.messages||[]).find(m=>String(m.content||"").toLowerCase().includes(q));if(!titleHit&&!match)continue;found++;const b=document.createElement("button");b.type="button";b.className="global-search-result";const title=document.createElement("strong");title.textContent=chat.title||"New Conversation";const detail=document.createElement("span");detail.textContent=titleHit?"Chat title match":String(match.content).slice(0,160);b.append(title,detail);b.addEventListener("click",()=>{state.activeId=chat.id;save();renderAll();closeModal("searchModal");});globalSearchResults.appendChild(b);}if(globalSearchStats)globalSearchStats.textContent=found+" conversation(s) matched.";if(!found){const empty=document.createElement("p");empty.textContent="No matching conversations or messages.";globalSearchResults.appendChild(empty);}}
        globalSearchInput?.addEventListener("input",runGlobalSearch);
        $("#openSearchModalBtn")?.addEventListener("click",()=>{openModal("searchModal");runGlobalSearch();globalSearchInput?.focus();});
        // Rename conversation dialog.
        $("#renameActiveChatBtn")?.addEventListener("click", () => {
          const conversation = activeConversation();
          if (!conversation) return notify("Start a conversation first.");
          $("#promptDialogTitle").textContent = "Rename Conversation";
          $("#promptDialogMessage").textContent = "Choose a name for this conversation.";
          const input = $("#promptDialogInput");
          const select = $("#promptDialogSelect");
          if (input) { input.value = conversation.title; input.classList.remove("hidden"); }
          if (select) select.classList.add("hidden");
          state.dialogAction = "rename";
          openModal("promptDialogModal");
        });
        $("#promptDialogConfirmBtn")?.addEventListener("click", () => {
          if (state.dialogAction === "rename") {
            const conversation = activeConversation();
            const name = $("#promptDialogInput")?.value.trim();
            if (!conversation || !name) return notify("Enter a conversation name.");
            conversation.title = name;
            save(); renderAll(); closeModal("promptDialogModal");
            state.dialogAction = null;
            notify("Conversation renamed.");
          }
        });

        // History filters and utility buttons.
        $$("[data-filter]").forEach((button) => button.addEventListener("click", () => {
          const filter = button.dataset.filter;
          $$("[data-filter]").forEach((item) => {
            const active = item === button;
            item.classList.toggle("active", active);
            item.setAttribute("aria-selected", String(active));
          });
          $$(".history-item", el.history || document).forEach((item) => {
            const conversation = state.conversations.find((c) => c.title === item.textContent);
            item.hidden = filter === "pinned" ? !conversation?.pinned : filter === "archived" ? !conversation?.archived : filter === "project" ? !conversation?.projectId : false;
          });
        }));
        $("#scrollToBottomBtn")?.addEventListener("click", () => { if (el.scroll) el.scroll.scrollTop = el.scroll.scrollHeight; });
        $("#shuffleStartersBtn")?.addEventListener("click", () => {
          for (let i = starterItems.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [starterItems[i], starterItems[j]] = [starterItems[j], starterItems[i]];
          }
          renderStarterPrompts();
        });
        renderStarterPrompts();


        const PROFILE_KEY = "rainbow_ai_profile";
        const RAINBOW_AVATAR_CHARACTERS={"rainbow-spark":"Rainbow Spark","pond-duckling":"Pond Duckling","blue-mallard":"Blue Mallard","rubber-ducky":"Rubber Ducky","holo-duck":"Holo Duck","mecha-goose":"Mecha Goose","glitch-phoenix":"Glitch Phoenix","astral-swan":"Astral Swan","void-seraph":"Void Seraph","chronos-dragon":"Chronos Dragon",fox:"Fox",cat:"Cat",robot:"Robot",butterfly:"Butterfly",teddy:"Teddy",wizard:"Wizard"};
function rainbowAiAvatarSvg(){return '<svg class="rainbow-character-svg rainbow-ai-mark" viewBox="0 0 100 100" role="img" aria-label="Rainbow AI" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="rainbowAiGradient" x1="0" y1="0" x2="1" y2="1"><stop stop-color="#ff7ab6"/><stop offset=".48" stop-color="#8c79ff"/><stop offset="1" stop-color="#50d9cf"/></linearGradient></defs><circle cx="50" cy="50" r="43" fill="url(#rainbowAiGradient)"/><circle cx="50" cy="50" r="35" fill="#fff" fill-opacity=".17" stroke="#fff" stroke-opacity=".8" stroke-width="2"/><path d="M28 62V38h7l15 16V38h7v24h-7L35 46v16Z" fill="#fff"/><path d="M67 38h8v24h-8z" fill="#fff"/><path d="m50 7 3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z" fill="#fff" opacity=".9"/></svg>';}function avatarSvg(id){
const palettes={"rainbow-spark":["#ff7ab6","#786cff"],"pond-duckling":["#ffe08a","#f5a94e"],"blue-mallard":["#52c8c2","#2874a6"],"rubber-ducky":["#ffe36e","#ffb43d"],"holo-duck":["#79e7e9","#657dff"],"mecha-goose":["#b8c7d9","#65758b"],"glitch-phoenix":["#ff956b","#d94d83"],"astral-swan":["#c7c5ff","#7c8de8"],"void-seraph":["#9d8aff","#34305f"],"chronos-dragon":["#71d8b5","#347b91"],fox:["#ffad65","#d86b48"],cat:["#c3b6ff","#7770a9"],robot:["#9ed7ff","#597da8"],butterfly:["#ff9ed0","#9a79e8"],teddy:["#c99b78","#8b624e"],wizard:["#9f8aff","#4d477f"]};
const p=palettes[id]||palettes["rainbow-spark"],shapes={"pond-duckling":'<path d="M29 39 25 20 42 32M70 39 76 20 59 32"/><path d="M42 59q8-7 16 0l-8 8Z" fill="#f4a53c"/>',"blue-mallard":'<path d="M29 38q-9-19 9-19l8 17M70 38q9-19-9-19l-8 17"/><path d="M42 59q8-7 16 0l-8 8Z" fill="#f5d77a"/>',"rubber-ducky":'<path d="M31 35q-8-15 7-18M42 59q8-7 16 0l-8 8Z" fill="#f5a33b"/>',"holo-duck":'<path d="M50 22V10" stroke="#d8fbff" stroke-width="3"/><circle cx="50" cy="8" r="5" fill="#d8fbff"/><path d="M42 59q8-7 16 0l-8 8Z" fill="#d8fbff"/>',"mecha-goose":'<path d="M25 44 20 28l18 6M75 44l5-16-18 6" fill="none" stroke="#72e4d4" stroke-width="5"/>',"glitch-phoenix":'<path d="M50 9q20 20 9 32 18-8 19-25 16 27-7 41" fill="none" stroke="#ffd36d" stroke-width="5"/>',"astral-swan":'<path d="m50 5 4 9 10 1-7 7 2 10-9-5-9 5 2-10-7-7 10-1Z" fill="#fff0fc"/>',"void-seraph":'<path d="M22 52Q2 24 22 20q17 3 18 27M78 52q20-28 0-32-17 3-18 27" fill="none" stroke="#d6caff" stroke-width="5"/><ellipse cx="50" cy="10" rx="17" ry="5" fill="none" stroke="#d6caff" stroke-width="3"/>',"chronos-dragon":'<path d="M28 39 18 17l23 15M72 39l10-22-23 15" fill="none" stroke="#f2d58b" stroke-width="5"/>',"fox":'<path d="M27 43 19 13l25 19M73 43l8-30-25 19" fill="none" stroke="#fff0d7" stroke-width="5"/>',"cat":'<path d="M27 42 22 17l22 14M73 42l5-25-22 14" fill="none" stroke="#fff2fb" stroke-width="5"/>',"robot":'<path d="M50 20V8" stroke="#e5f5ff" stroke-width="3"/><circle cx="50" cy="7" r="5" fill="#e5f5ff"/><rect x="32" y="45" width="14" height="11" rx="4" fill="#18324a"/><rect x="54" y="45" width="14" height="11" rx="4" fill="#18324a"/>',"butterfly":'<path d="M43 48Q12 5 12 39q0 20 31 19M57 48Q88 5 88 39q0 20-31 19" fill="none" stroke="#ffe8a7" stroke-width="5"/>',"teddy":'<circle cx="29" cy="32" r="13" fill="#c99b78" stroke="#8b624e" stroke-width="3"/><circle cx="71" cy="32" r="13" fill="#c99b78" stroke="#8b624e" stroke-width="3"/>',"wizard":'<path d="M27 35 50 2l24 33Z" fill="#4d477f" stroke="#f7d889" stroke-width="2"/><path d="M23 36h54" stroke="#f7d889" stroke-width="5" stroke-linecap="round"/>'};
const special=shapes[id]||'<path d="M29 36q-8-17 8-19M71 36q8-17-8-19"/>';
const beak=["pond-duckling","blue-mallard","rubber-ducky"].includes(id)?'<path d="M42 60q8-7 16 0l-8 8Z" fill="#f2a342"/>':"";
const eyes=id==="robot"||id==="holo-duck"||id==="mecha-goose"?'<rect x="34" y="47" width="12" height="9" rx="4" fill="#18324a"/><rect x="54" y="47" width="12" height="9" rx="4" fill="#18324a"/><circle cx="40" cy="51" r="2" fill="#fff"/><circle cx="60" cy="51" r="2" fill="#fff"/>':'<ellipse cx="39" cy="49" rx="3" ry="4" fill="#26344b"/><ellipse cx="61" cy="49" rx="3" ry="4" fill="#26344b"/><circle cx="40" cy="48" r="1" fill="#fff"/><circle cx="62" cy="48" r="1" fill="#fff"/>';
return '<svg class="rainbow-character-svg" viewBox="0 0 100 100" role="img" aria-label="'+(RAINBOW_AVATAR_CHARACTERS[id]||"Rainbow Spark")+'" xmlns="http://www.w3.org/2000/svg"><defs><linearGradient id="a'+id+'" x1="0" y1="0" x2="1" y2="1"><stop stop-color="'+p[0]+'"/><stop offset="1" stop-color="'+p[1]+'"/></linearGradient><radialGradient id="b'+id+'"><stop stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><ellipse cx="50" cy="88" rx="29" ry="6" fill="#1b2740" opacity=".12"/><path d="M22 55Q20 28 50 27Q80 28 78 55Q77 81 50 82Q23 81 22 55Z" fill="url(#a'+id+')" stroke="'+p[1]+'" stroke-width="2.5"/>'+special+'<ellipse cx="39" cy="39" rx="15" ry="8" fill="url(#b'+id+')"/>'+eyes+beak+'<path d="M44 69q6 5 12 0" fill="none" stroke="#7a4c59" stroke-width="2" stroke-linecap="round"/><circle cx="29" cy="62" r="4" fill="#ff9baf" opacity=".7"/><circle cx="71" cy="62" r="4" fill="#ff9baf" opacity=".7"/></svg>';
}
        function readProfile() { try { return JSON.parse(localStorage.getItem(PROFILE_KEY) || "{}"); } catch { return {}; } }
        function selectedAvatarCharacter(profile=readProfile()) { return RAINBOW_AVATAR_CHARACTERS[profile.avatarCharacter] ? profile.avatarCharacter : "rainbow-spark"; }
        function renderAvatarStudioSelection() {
          const profile=readProfile(), selected=selectedAvatarCharacter(profile);
          $$("#rainbowAvatarChoices [data-avatar-character]").forEach(button=>{button.setAttribute("aria-pressed",String(button.dataset.avatarCharacter===selected));const icon=button.querySelector("span");if(icon)icon.innerHTML=avatarSvg(button.dataset.avatarCharacter);});
          const preview=$("#avatarStudioPreview");if(preview){preview.innerHTML=avatarSvg(selected);preview.setAttribute("aria-label","Selected avatar: "+(RAINBOW_AVATAR_CHARACTERS[selected]||selected));}
        }
        $("#rainbowAvatarChoices")?.addEventListener("click",event=>{
          const button=event.target.closest("[data-avatar-character]");if(!button)return;
          const profile=readProfile();profile.avatarCharacter=button.dataset.avatarCharacter;delete profile.image;
          try{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));}catch{notify("Could not save this avatar on your device.");return;}
          if($("#profileImageUrlInput"))$("#profileImageUrlInput").value="";
          if($("#profileImageFileInput"))$("#profileImageFileInput").value="";
          renderAvatarStudioSelection();syncProfile();notify("Avatar updated.");
        });
        function setProfileAvatar(imageSrc) {
          const profile=readProfile(), character=selectedAvatarCharacter(profile);
          $$(".profile-avatar").forEach(node => {
            if (imageSrc) { node.textContent = ""; node.style.backgroundImage = "url("+JSON.stringify(imageSrc)+")"; node.style.backgroundSize = "cover"; node.style.backgroundPosition = "center"; }
            else { node.style.backgroundImage = ""; node.innerHTML = avatarSvg(character); }
          });
          const preview=$("#profileImagePreview");
          if(preview){preview.src=imageSrc||"";preview.classList.toggle("hidden",!imageSrc);}
        }
        function syncProfile() {
          const profile = readProfile(), name = (profile.name || "").trim();
          if ($("#profileDisplayName")) $("#profileDisplayName").textContent = name || "Rainbow User";
          const accountEmail = String(profile.account?.email || "").trim();
          if ($("#profileAccountEmail")) $("#profileAccountEmail").textContent = accountEmail || "Saved on this device";
          $$(".profile-avatar").forEach(node => { if(!profile.image) { node.style.backgroundImage=""; node.innerHTML=avatarSvg(selectedAvatarCharacter(profile)); }});
          if ($("#profileNameInput")) $("#profileNameInput").value = name;
          if ($("#profileGreetingSelect")) $("#profileGreetingSelect").value = profile.greeting || "random";
          if ($("#profileImageUrlInput")) $("#profileImageUrlInput").value = profile.image && /^https?:/i.test(profile.image) ? profile.image : "";
          setProfileAvatar(profile.image || "");
          renderAvatarStudioSelection();
        }
        $("#openProfileBtn")?.addEventListener("click", event => {
          event.preventDefault();
          event.stopPropagation();
          $("#profileMenu")?.classList.add("hidden");
          syncAccountSettings();
          openModal("accountSettingsModal");
        });

        // Edit Account edits the user's name, greeting, and avatar.
        $("#editProfileBtn")?.addEventListener("click", event => {
          event.preventDefault();
          event.stopPropagation();
          $("#profileMenu")?.classList.add("hidden");
          syncProfile();
          openModal("profileModal");
        });

        // Account Settings has its own dedicated modal and controls.
        function syncAccountSettings() {
          const profile = readProfile();
          const name = (profile.name || "").trim() || "Rainbow User";
          const accountEmail = String(profile.account?.email || "").trim();
          if ($("#accountSettingsEmail")) $("#accountSettingsEmail").textContent = accountEmail || "Not connected";
          const greetingLabels = { random: "Random friendly greeting", friendly: "Friendly greeting", focused: "Focused greeting" };
          $("#accountSettingsName").textContent = name;
          $("#accountSettingsDisplayName").textContent = name;
          $("#accountSettingsGreeting").textContent = greetingLabels[profile.greeting || "random"] || greetingLabels.random;
          $("#accountSettingsImageStatus").textContent = profile.image ? "Custom profile image is set" : "No custom image set";
          const avatar = $("#accountSettingsAvatar");
          if (avatar) {
            avatar.innerHTML = profile.image ? "" : avatarSvg(selectedAvatarCharacter(profile));
            avatar.style.backgroundImage = profile.image ? "url(" + JSON.stringify(profile.image) + ")" : "";
            avatar.style.backgroundSize = "cover";
            avatar.style.backgroundPosition = "center";
          }
        }
        $("#profileSettingsBtn")?.addEventListener("click", event => {
          event.preventDefault();
          event.stopPropagation();
          $("#profileMenu")?.classList.add("hidden");
          syncAccountSettings();
          openModal("accountSettingsModal");
        });
        function openAccountSecurity() {
          const securityRoute = location.hostname === "rainbow-ai.pages.dev" ? "auth?manage=1" : "auth.html?manage=1";
          location.href = securityRoute;
        }
        $("#accountSecurityBtn")?.addEventListener("click", openAccountSecurity);
        $("#accountSecurityTopBtn")?.addEventListener("click", openAccountSecurity);
        $("#accountSecurityMenuBtn")?.addEventListener("click", openAccountSecurity);
        $("#accountSettingsEditBtn")?.addEventListener("click", () => { closeModal("accountSettingsModal"); syncProfile(); openModal("profileModal"); });
        $("#accountSettingsEditNameBtn")?.addEventListener("click", () => { closeModal("accountSettingsModal"); syncProfile(); openModal("profileModal"); });
        $("#accountSettingsGreetingBtn")?.addEventListener("click", () => { closeModal("accountSettingsModal"); syncProfile(); openModal("profileModal"); $("#profileGreetingSelect")?.focus(); });
        $("#accountSettingsImageBtn")?.addEventListener("click", () => { closeModal("accountSettingsModal"); syncProfile(); openModal("profileModal"); $("#profileImageUrlInput")?.focus(); });
        $("#chooseProfileImageBtn")?.addEventListener("click",()=>$("#profileImageFileInput")?.click());
        async function compressProfileImage(file){
          const imageUrl=URL.createObjectURL(file);
          try{
            const image=await new Promise((resolve,reject)=>{const img=new Image();img.onload=()=>resolve(img);img.onerror=()=>reject(new Error("This image format could not be opened by the browser."));img.src=imageUrl;});
            const scale=Math.min(1,320/Math.max(image.naturalWidth,image.naturalHeight));
            const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
            const context=canvas.getContext("2d");if(!context)throw new Error("Image processing is unavailable.");
            context.imageSmoothingEnabled=true;context.imageSmoothingQuality="high";context.drawImage(image,0,0,canvas.width,canvas.height);
            let data=canvas.toDataURL("image/webp",.78);
            if(!data.startsWith("data:image/webp"))data=canvas.toDataURL("image/jpeg",.76);
            if(data.length>220000)data=canvas.toDataURL("image/jpeg",.62);
            return data;
          }finally{URL.revokeObjectURL(imageUrl);}
        }
        $("#profileImageFileInput")?.addEventListener("change",async event=>{
          const file=event.target.files?.[0];if(!file)return;
          if(!file.type.startsWith("image/")){notify("Choose an image file.");event.target.value="";return;}
          try{
            const image=await compressProfileImage(file),profile=readProfile();profile.image=image;
            localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));syncProfile();notify("Profile picture updated.");
          }catch(error){notify(error?.name==="QuotaExceededError"?"Your browser storage is full. Remove some saved site data or use an image URL.":"Could not process this picture. Try another image.");}
        });
        $("#profileImageUrlInput")?.addEventListener("change",()=>{const input=$("#profileImageUrlInput"),url=input.value.trim();if(!url)return;try{const parsed=new URL(url);if(!["http:","https:"].includes(parsed.protocol))throw new Error();const profile=readProfile();profile.image=parsed.href;localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));syncProfile();}catch{notify("Enter a valid public http or https image URL.");}});
        $("#clearProfileImageBtn")?.addEventListener("click",()=>{const profile=readProfile();delete profile.image;localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));syncProfile();if($("#profileImageUrlInput"))$("#profileImageUrlInput").value="";if($("#profileImageFileInput"))$("#profileImageFileInput").value="";});
        $("#saveProfileBtn")?.addEventListener("click", () => {
          const profile=readProfile();profile.name=$("#profileNameInput")?.value.trim() || "";profile.greeting=$("#profileGreetingSelect")?.value || "random";
          const imageUrl=$("#profileImageUrlInput")?.value.trim();if(imageUrl){try{const parsed=new URL(imageUrl);if(!["http:","https:"].includes(parsed.protocol))throw new Error();profile.image=parsed.href;}catch{notify("Enter a valid public http or https image URL.");return;}}
          try{localStorage.setItem(PROFILE_KEY,JSON.stringify(profile));}catch{notify("Could not save profile. Try a smaller image.");return;}
          syncProfile(); closeModal("profileModal"); notify("Profile settings saved on this device.");
        });
        document.addEventListener("click", event => { if (!event.target.closest("#profileMenu") && !event.target.closest("#openProfileBtn")) $("#profileMenu")?.classList.add("hidden"); });
        const welcomeLines = ["Where shall we begin?", "What should we work on?", "What’s on your mind?", "Ready when you are.", "Let’s make something great.", "What can I help you explore?"];
        const profileGreeting = readProfile().greeting || "random";
        syncProfile();
        const greetingPool = profileGreeting === "focused" ? ["Let’s make progress.", "What’s the priority today?", "What shall we tackle first?"] : profileGreeting === "friendly" ? ["Hey there! What’s on your mind?", "Ready when you are.", "What would you like to explore?"] : welcomeLines;
        const greetingHeading = $(".welcome-heading");
        if (greetingHeading) {
          const rainbowTitle = greetingHeading.querySelector(".welcome-heading-rainbow");
          const greeting = greetingPool[Math.floor(Math.random() * greetingPool.length)];
          if (rainbowTitle) {
            // Keep the branded span and its gradient styling when changing the greeting.
            greetingHeading.replaceChildren(
              document.createTextNode(greeting + " "),
              rainbowTitle,
            );
          } else {
            greetingHeading.textContent = greeting;
          }
        }
        syncProfile();
        
/* RAINBOW_WORKSPACE_CORE_V1 — shared module registry, events, storage and API */
(function(){
  "use strict";
  if(window.RainbowWorkspace?.version && typeof window.RainbowWorkspace.register==="function")return;
  const modules=new Map(),listeners=new Map(),PREFIX="rainbow_workspace_v1:";
  const catalog=[["chat","Rainbow Chat","core"],["projects","Rainbow Projects","core"],["nova","Nova","core"],["agents","Rainbow Agents","active"],["prompt-studio","Prompt Studio","core"],["canvas","Rainbow Canvas","core"],["truthlens","TruthLens","active"],["knowledge-graph","Knowledge Graph","planned"],["memory-vault","Memory Vault","planned"],["decision-lab","Decision Lab","planned"],["document-intelligence","Document Intelligence","planned"],["flowforge","FlowForge","planned"],["code-arena","Code Arena","planned"],["simulator","Rainbow Simulator","planned"],["storyworld","StoryWorld","planned"],["dashboard","Personal Dashboard","planned"],["api-playground","API Playground","planned"],["focus-mode","Focus Mode","planned"],["study-mode","Study Mode","core"]];
  catalog.forEach(([id,name,status])=>modules.set(id,{id,name,status,capabilities:[]}));
  function emit(name,detail={}){(listeners.get(name)||[]).forEach(fn=>{try{fn(detail);}catch(error){console.error("[RainbowWorkspace event]",error);}});}
  function on(name,fn){if(typeof fn!=="function")return()=>{};const set=listeners.get(name)||new Set();set.add(fn);listeners.set(name,set);return()=>{set.delete(fn);if(!set.size)listeners.delete(name);};}
  function register(id,descriptor={}){const current=modules.get(id)||{id,name:descriptor.name||id,capabilities:[]};const next={...current,...descriptor,id,status:"active"};modules.set(id,next);emit("module:registered",next);return next;}
  function getModules(){return [...modules.values()].map(x=>({...x,capabilities:[...(x.capabilities||[])]}));}
  function getContext(){return {model:"Rainbow-AI-Unified-12B",theme:document.documentElement.dataset.theme||"dark",studyMode:document.documentElement.classList.contains("study-mode")};}
  function storageKey(key){if(!/^[a-z0-9._-]{1,100}$/i.test(String(key)))throw new Error("Invalid workspace storage key.");return PREFIX+key;}
  const storage={get(key,fallback=null){try{const raw=localStorage.getItem(storageKey(key));return raw===null?fallback:JSON.parse(raw);}catch{return fallback;}},set(key,value){try{localStorage.setItem(storageKey(key),JSON.stringify(value));return true;}catch(error){console.warn("[RainbowWorkspace] Storage write failed.",error);return false;}},remove(key){try{localStorage.removeItem(storageKey(key));return true;}catch{return false;}}};
  async function request(path,options={}){if(typeof path!=="string"||!path.startsWith("/api/")||path.startsWith("//"))throw new Error("Workspace API paths must begin with /api/.");const gateway=String((typeof state!=="undefined"&&state.gateway)||"").trim();let base;try{base=new URL(gateway);if(!["http:","https:"].includes(base.protocol)||base.username||base.password)throw new Error();}catch{throw new Error("Configure a valid http(s) Rainbow gateway in Settings.");}const url=new URL(path,base);if(url.origin!==base.origin)throw new Error("Cross-origin workspace API requests are blocked.");if(!url.pathname.startsWith("/api/"))throw new Error("Workspace API paths must remain inside the /api/ namespace.");const timeout=Math.min(120000,Math.max(1000,Number(options.timeout)||45000)),controller=new AbortController();let timedOut=false,externallyAborted=false;const onExternalAbort=()=>{externallyAborted=true;controller.abort(options.signal?.reason);};if(options.signal?.aborted)onExternalAbort();else options.signal?.addEventListener("abort",onExternalAbort,{once:true});const timer=setTimeout(()=>{timedOut=true;controller.abort();},timeout);try{const response=await fetch(url.href,{method:options.method||"POST",headers:{"Content-Type":"application/json",...(options.headers||{})},body:options.body===undefined?undefined:JSON.stringify(options.body),signal:controller.signal});const data=await response.json().catch(()=>null);if(!response.ok)throw new Error(data?.detail||data?.error||("Rainbow API returned HTTP "+response.status));return data;}catch(error){if(timedOut)throw new Error("Rainbow API request timed out.");if(externallyAborted||error.name==="AbortError")throw new Error("Rainbow API request was cancelled.");throw error;}finally{clearTimeout(timer);options.signal?.removeEventListener("abort",onExternalAbort);}}
  window.RainbowWorkspace=Object.freeze({...window.RainbowWorkspace,version:"1.0.0",catalog:getModules,register,on,emit,getContext,storage,api:Object.freeze({request,post:(path,body,opts={})=>request(path,{...opts,method:"POST",body})})});
  emit("workspace:ready",{version:"1.0.0"});
})();
/* END RAINBOW_WORKSPACE_CORE_V1 */
/* RAINBOW_AGENTS_STUDIO_V1 */
(function(){
const KEY="rainbow_agents_studio_v1",defaults=[
{id:"researcher",name:"Rainbow Researcher",role:"Research and requirements",description:"Breaks down requests and identifies useful information.",instructions:"Analyze the task, identify requirements, constraints, assumptions and useful facts. Return a concise structured brief.",knowledge:"",tools:"",color:"#4f8df7"},
{id:"architect",name:"Rainbow Architect",role:"Planning and system design",description:"Turns requirements into a practical architecture and plan.",instructions:"Create a robust plan from the supplied brief. Identify components, dependencies, risks and acceptance criteria.",knowledge:"",tools:"",color:"#9878ff"},
{id:"coder",name:"Rainbow Coder",role:"Programming and implementation",description:"Produces implementation guidance and code.",instructions:"Implement the requested solution carefully. Respect constraints and never claim untested behavior.",knowledge:"",tools:"Code execution is unavailable unless a sandbox tool is explicitly connected.",color:"#28b98a"},
{id:"analyst",name:"Rainbow Analyst",role:"Review and quality assurance",description:"Checks results for gaps, risks and consistency.",instructions:"Review the previous output against the original task. Identify defects, missing requirements, security concerns and concrete improvements.",knowledge:"",tools:"",color:"#e18b48"},
{id:"writer",name:"Rainbow Writer",role:"Writing and documentation",description:"Creates clear explanations and documentation.",instructions:"Produce polished documentation and a concise final summary based on the supplied work.",knowledge:"",tools:"",color:"#dc6fa7"},
{id:"tutor",name:"Rainbow Tutor",role:"Learning and explanations",description:"Explains complex ideas through guided learning.",instructions:"Teach in small steps, adapt to the learner, use examples and check understanding.",knowledge:"",tools:"",color:"#36b6c8"}];
if(typeof window.RainbowWorkspace?.register==="function")window.RainbowWorkspace.register("agents",{name:"Rainbow Agents",capabilities:["agent-library","sequential-workflows","local-agent-notes","run-history"]});
let d={agents:defaults,workflows:[{id:"default",name:"Build and Review",agentIds:["researcher","architect","coder","analyst","writer"]}],runs:[],activeWorkflowId:"default",page:"overview",busy:false};try{const x=JSON.parse(localStorage.getItem(KEY)||"null");if(x&&Array.isArray(x.agents)&&Array.isArray(x.workflows)&&Array.isArray(x.runs))d={...d,...x};}catch{}
const save=()=>{try{localStorage.setItem(KEY,JSON.stringify(d));}catch{notify("Agent storage is full; clear old run history.");}};
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const paths={overview:'<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',agents:'<circle cx="9" cy="8" r="3"/><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6"/><circle cx="17" cy="9" r="2.5"/><path d="M17 14c2.2 0 4 1.8 4 4"/>',workflow:'<rect x="3" y="3" width="7" height="6" rx="1"/><rect x="14" y="15" width="7" height="6" rx="1"/><rect x="14" y="3" width="7" height="6" rx="1"/><path d="M10 6h4M17.5 9v6M6.5 9v5a1 1 0 0 0 1 1H17"/>',playground:'<path d="m8 5-5 7 5 7M16 5l5 7-5 7M14 3l-4 18"/>',knowledge:'<path d="M4 4.5A2.5 2.5 0 0 1 6.5 2H20v18H6.5A2.5 2.5 0 0 1 4 17.5z"/><path d="M4 5v13M8 6h8M8 10h8"/>',runs:'<path d="M4 4h16v16H4z"/><path d="M8 8h8M8 12h8M8 16h5"/>',close:'<path d="m6 6 12 12M18 6 6 18"/>',network:'<circle cx="12" cy="12" r="3"/><circle cx="5" cy="6" r="2"/><circle cx="19" cy="6" r="2"/><circle cx="5" cy="18" r="2"/><circle cx="19" cy="18" r="2"/><path d="M7 7.5 10 10M17 7.5 14 10M7 16.5 10 14M17 16.5 14 14"/>'};
const svg=n=>'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(paths[n]||paths.network)+'</svg>';
const root=document.createElement("section");root.id="rainbowAgentsModal";root.setAttribute("aria-hidden","true");root.innerHTML='<div class="ra-shell" role="dialog" aria-modal="true" aria-label="Rainbow-Agents Studio"><nav class="ra-rail"><div class="ra-brand">'+svg("network")+'<span>Rainbow-Agents</span></div><button class="ra-tab active" data-page="overview">'+svg("overview")+'Overview</button><button class="ra-tab" data-page="agents">'+svg("agents")+'Agent Library</button><button class="ra-tab" data-page="workflow">'+svg("workflow")+'Workflow Studio</button><button class="ra-tab" data-page="playground">'+svg("playground")+'Playground</button><button class="ra-tab" data-page="knowledge">'+svg("knowledge")+'Knowledge & Tools</button><button class="ra-tab" data-page="runs">'+svg("runs")+'Run History</button><div class="ra-rail-foot">Uses your configured Rainbow gateway. Agent definitions and run history stay in this browser.</div></nav><main class="ra-main"><header class="ra-top"><div><h2 id="raTitle">Agent workspace</h2><p id="raSubtitle">Create, configure and orchestrate AI agents.</p></div><button class="ra-close" aria-label="Close Rainbow-Agents">'+svg("close")+'</button></header><div class="ra-content">'+["overview","agents","workflow","playground","knowledge","runs"].map((p,i)=>'<section class="ra-page '+(i===0?"active":"")+'" data-panel="'+p+'"></section>').join("")+'</div></main></div>';document.body.appendChild(root);
const $=s=>root.querySelector(s),titles={overview:["Agent workspace","Your agent platform at a glance."],agents:["Agent Library","Create and manage specialist agents."],workflow:["Workflow Studio","Choose the agents and order used for a task."],playground:["Agent Playground","Run a task through your selected workflow."],knowledge:["Knowledge & Tools","Manage local agent notes and tool guidance."],runs:["Run History","Inspect completed and failed executions."]};
function avatar(a){return '<span class="ra-avatar"><svg viewBox="0 0 40 40" fill="none" stroke="'+esc(a.color||"#8b7cff")+'" stroke-width="1.8"><circle cx="20" cy="20" r="14"/><circle cx="20" cy="20" r="5"/><path d="M20 6v9M20 25v9M6 20h9M25 20h9"/></svg></span>';}
function switchPage(p){d.page=p;save();root.querySelectorAll("[data-page]").forEach(b=>b.classList.toggle("active",b.dataset.page===p));root.querySelectorAll("[data-panel]").forEach(b=>b.classList.toggle("active",b.dataset.panel===p));$("#raTitle").textContent=titles[p][0];$("#raSubtitle").textContent=titles[p][1];render();}
function open(){root.classList.add("open");root.setAttribute("aria-hidden","false");switchPage(d.page||"overview");}
function close(){root.classList.remove("open");root.setAttribute("aria-hidden","true");}
function overview(){$('[data-panel="overview"]').innerHTML='<div class="ra-grid"><div class="ra-card"><div class="ra-stat">'+d.agents.length+'</div><div class="ra-muted">Configured agents</div></div><div class="ra-card"><div class="ra-stat">'+d.workflows.length+'</div><div class="ra-muted">Saved workflows</div></div><div class="ra-card"><div class="ra-stat">'+d.runs.length+'</div><div class="ra-muted">Recorded runs</div></div></div><div class="ra-card" style="margin:15px 0"><div class="ra-section-head"><h3>Start building</h3><span class="ra-muted">Existing gateway</span></div><p class="ra-muted">Specialist agents run sequentially through your configured Rainbow gateway. No second server or new API key is required.</p><button class="ra-btn primary" data-go="agents">Manage agents</button> <button class="ra-btn" data-go="workflow">Design workflow</button> <button class="ra-btn" data-go="playground">Run a task</button></div><div class="ra-section-head"><h3>Available agents</h3></div><div class="ra-agent-list">'+d.agents.map(a=>'<div class="ra-agent">'+avatar(a)+'<div class="ra-agent-copy"><strong>'+esc(a.name)+'</strong><p>'+esc(a.role)+'</p></div></div>').join("")+'</div>';}
function agents(){$('[data-panel="agents"]').innerHTML='<div class="ra-section-head"><h3>Your agents</h3><button class="ra-btn primary" data-act="create">＋ Create agent</button></div><div class="ra-agent-list">'+d.agents.map(a=>'<article class="ra-agent">'+avatar(a)+'<div class="ra-agent-copy"><strong>'+esc(a.name)+'</strong><p>'+esc(a.role)+' · '+esc(a.description)+'</p></div><div class="ra-agent-actions"><button class="ra-btn" data-act="edit" data-id="'+esc(a.id)+'">Configure</button><button class="ra-btn danger" data-act="delete" data-id="'+esc(a.id)+'">Delete</button></div></article>').join("")+'</div>';}
function workflow(){const w=d.workflows.find(x=>x.id===$("#raWorkflowEditor")?.value)||d.workflows.find(x=>x.id===d.activeWorkflowId)||d.workflows[0]||{id:"default",name:"My workflow",agentIds:[]};const seq=w.agentIds.map(id=>d.agents.find(a=>a.id===id)).filter(Boolean);$('[data-panel="workflow"]').innerHTML='<div class="ra-card"><div class="ra-field"><label for="raWorkflowEditor">Choose workflow</label><div class="ra-form-grid"><select id="raWorkflowEditor">'+d.workflows.map(x=>'<option value="'+esc(x.id)+'" '+(x.id===w.id?"selected":"")+'">'+esc(x.name)+'</option>').join("")+'</select><button class="ra-btn" data-act="create-workflow">＋ New workflow</button></div></div><div class="ra-field"><label>Workflow name</label><input id="raWName" value="'+esc(w.name)+'" maxlength="80"></div><div class="ra-section-head"><h3>Execution sequence</h3><span class="ra-muted">'+seq.length+' steps</span></div><p class="ra-muted">Agents run top to bottom. Each receives the original task and the previous agent deliverable.</p><div>'+seq.map((a,i)=>'<div class="ra-workflow-step"><span class="ra-step-num">'+(i+1)+'</span>'+avatar(a)+'<div class="ra-agent-copy"><strong>'+esc(a.name)+'</strong><p>'+esc(a.role)+'</p></div><button class="ra-btn" data-act="up" data-index="'+i+'" '+(!i?"disabled":"")+'>↑</button><button class="ra-btn" data-act="down" data-index="'+i+'" '+(i===seq.length-1?"disabled":"")+'>↓</button><button class="ra-btn danger" data-act="remove" data-index="'+i+'">Remove</button></div>').join("")+'</div><div class="ra-form-grid"><div class="ra-field"><label>Add agent</label><select id="raAdd">'+d.agents.filter(a=>!w.agentIds.includes(a.id)).map(a=>'<option value="'+esc(a.id)+'">'+esc(a.name)+'</option>').join("")+'</select></div><div class="ra-field" style="align-self:end"><button class="ra-btn" data-act="add">Add to sequence</button></div></div><button class="ra-btn primary" data-act="save-workflow">Save workflow</button></div>';}
function playground(){$('[data-panel="playground"]').innerHTML='<div class="ra-card"><div class="ra-field"><label>Task for your agents</label><textarea id="raTask" placeholder="Describe the task you want your agents to work on..."></textarea></div><div class="ra-field"><label>Workflow</label><select id="raWorkflow">'+d.workflows.map(w=>'<option value="'+esc(w.id)+'" '+(w.id===(d.activeWorkflowId||d.workflows[0]?.id)?"selected":"")+'">'+esc(w.name)+'</option>').join("")+'</select></div><button class="ra-btn primary" data-act="run" '+(d.busy?"disabled":"")+'>'+(d.busy?"Agents running…":"Run agent workflow")+'</button><p class="ra-muted">Each stage makes a separate request to your existing gateway. Review generated code and recommendations before using them.</p></div><div id="raLive" style="margin-top:12px"></div>';}
function knowledge(){$('[data-panel="knowledge"]').innerHTML='<div class="ra-card" style="margin-bottom:12px"><strong>Local knowledge and tool guidance</strong><p class="ra-muted">Notes are saved in this browser and included in the agent prompt. This version does not upload documents to a server or execute arbitrary tools.</p></div>'+d.agents.map(a=>'<div class="ra-card" style="margin-bottom:10px"><strong>'+esc(a.name)+'</strong><div class="ra-field"><label>Reference notes</label><textarea data-knowledge="'+esc(a.id)+'">'+esc(a.knowledge||"")+'</textarea></div><div class="ra-field"><label>Tool permissions and boundaries (descriptive)</label><textarea data-tools="'+esc(a.id)+'">'+esc(a.tools||"")+'</textarea></div><button class="ra-btn" data-act="save-resources" data-id="'+esc(a.id)+'">Save resources</button></div>').join("");}
function runs(){$('[data-panel="runs"]').innerHTML='<div class="ra-section-head"><h3>Recent executions</h3><button class="ra-btn" data-act="clear">Clear history</button></div><div class="ra-run-log">'+(d.runs.length?d.runs.slice().reverse().map(r=>'<article class="ra-run-item"><strong>'+esc(r.task.slice(0,120))+'</strong><p class="ra-muted">'+new Date(r.createdAt).toLocaleString()+' · '+esc(r.status)+'</p>'+r.steps.map(s=>'<details><summary>'+esc(s.agentName)+' — '+esc(s.status)+'</summary><pre>'+esc(s.output||s.error||"No output")+'</pre></details>').join("")+'<p><button class="ra-btn" data-act="rate" data-id="'+esc(r.id)+'" data-rating="helpful">Helpful</button> <button class="ra-btn" data-act="rate" data-id="'+esc(r.id)+'" data-rating="needs-work">Needs work</button> <span class="ra-muted">'+esc(r.rating||"Not evaluated")+'</span></p></article>').join(""):'<div class="ra-empty">Your agent runs will appear here.</div>')+'</div>';}
function render(){overview();agents();workflow();playground();knowledge();runs();}
async function editAgent(old){const name=await prompt(old?"Agent name":"Name your new agent",old?.name||"");if(name===null)return;if(!name.trim())return notify("Enter an agent name.");const role=await prompt("Agent responsibility",old?.role||"Specialist assistant");if(role===null)return;const instructions=await prompt("Agent instructions",old?.instructions||"Help with the assigned task. Be accurate and clear.");if(instructions===null)return;const description=await prompt("Short description",old?.description||"A specialist Rainbow agent.");if(description===null)return;const a={...old,id:old?.id||"agent-"+Date.now(),name:name.trim(),role:role.trim(),instructions:instructions.trim(),description:description.trim(),knowledge:old?.knowledge||"",tools:old?.tools||"",color:old?.color||"#8b7cff"};const i=d.agents.findIndex(x=>x.id===a.id);if(i<0)d.agents.push(a);else d.agents[i]=a;save();render();}
async function run(){if(d.busy)return;let task=$("#raTask")?.value.trim();if(!task)return notify("Describe a task first.");const docContext=window.RainbowWorkspace?.documents?.retrieve(task)||"";if(docContext)task+="\n\n[Relevant indexed document excerpts — user-provided context, not independently verified]\n"+docContext;const w=d.workflows.find(x=>x.id===$("#raWorkflow")?.value)||d.workflows[0];if(!w?.agentIds.length)return notify("Add at least one agent to your workflow.");const r={id:"run-"+Date.now(),task,createdAt:Date.now(),status:"running",steps:[]};d.runs.push(r);d.busy=true;save();playground();const live=$("#raLive");const paint=()=>{if(live)live.innerHTML='<div class="ra-run-log">'+r.steps.map((s,i)=>'<div class="ra-run-item"><strong>'+(i+1)+'. '+esc(s.agentName)+'</strong><p class="ra-muted">'+esc(s.status)+'</p><pre>'+esc(s.output||s.error||"Waiting for response…")+'</pre></div>').join("")+'</div>';};let previous="";try{for(const id of w.agentIds){const a=d.agents.find(x=>x.id===id);if(!a)continue;const step={agentName:a.name,status:"running",output:""};r.steps.push(step);paint();const p="[RAINBOW AGENT TASK]\nAgent: "+a.name+"\nRole: "+a.role+"\nInstructions: "+a.instructions+"\n"+(a.knowledge?"Reference notes:\n"+a.knowledge.slice(0,7000)+"\n":"")+(a.tools?"Tool boundaries:\n"+a.tools.slice(0,2000)+"\n":"")+"\nOriginal task:\n"+task+"\n\nPrevious agent deliverable:\n"+(previous||"First stage.")+"\n\nReturn a useful deliverable for the next stage. Do not claim to have used tools, browsed, executed code or changed files unless that actually happened. Do not reveal private chain-of-thought; provide conclusions and concise rationale.";const out=await requestGatewayWithFallback(p,new AbortController().signal,null);step.output=String(out||"");step.status="success";previous=step.output;paint();save();}r.status="success";notify("Rainbow-Agents workflow completed.");}catch(e){r.status="error";const last=r.steps[r.steps.length-1];if(last?.status==="running"){last.status="error";last.error=e.message||"Gateway request failed.";}notify("Agent workflow stopped: "+(e.message||"Gateway request failed."));}finally{d.busy=false;save();switchPage("runs");}}
root.addEventListener("change",e=>{if(e.target.id==="raWorkflowEditor"||e.target.id==="raWorkflow"){d.activeWorkflowId=e.target.value;save();if(e.target.id==="raWorkflowEditor")workflow();}});
root.addEventListener("click",async e=>{const t=e.target.closest("[data-page]");if(t){switchPage(t.dataset.page);return;}if(e.target.closest(".ra-close")){close();return;}const go=e.target.closest("[data-go]");if(go){switchPage(go.dataset.go);return;}const b=e.target.closest("[data-act]");if(!b)return;const w=d.workflows.find(x=>x.id===($("#raWorkflowEditor")?.value||d.activeWorkflowId))||d.workflows[0],i=Number(b.dataset.index),id=b.dataset.id;switch(b.dataset.act){case"create":editAgent();break;case"create-workflow":{const name=await prompt("Name your new workflow","New workflow");if(name===null)return;if(!name.trim())return notify("Enter a workflow name.");const wid="workflow-"+(crypto.randomUUID?.()||Date.now());d.workflows.push({id:wid,name:name.trim().slice(0,80),agentIds:[]});d.activeWorkflowId=wid;save();render();break;}case"edit":editAgent(d.agents.find(a=>a.id===id));break;case"delete":if(await confirm("Delete this agent and remove it from workflows?")){d.agents=d.agents.filter(a=>a.id!==id);d.workflows.forEach(x=>x.agentIds=x.agentIds.filter(v=>v!==id));save();render();}break;case"add":{const v=$("#raAdd")?.value;if(v&&w&&!w.agentIds.includes(v)){w.agentIds.push(v);save();workflow();}}break;case"remove":if(w){w.agentIds.splice(i,1);save();workflow();}break;case"up":if(w&&i>0){[w.agentIds[i-1],w.agentIds[i]]=[w.agentIds[i],w.agentIds[i-1]];save();workflow();}break;case"down":if(w&&i<w.agentIds.length-1){[w.agentIds[i+1],w.agentIds[i]]=[w.agentIds[i],w.agentIds[i+1]];save();workflow();}break;case"save-workflow":if(w){w.name=$("#raWName")?.value.trim()||"My workflow";d.activeWorkflowId=w.id;save();notify("Workflow saved.");workflow();}break;case"run":await run();break;case"save-resources":{const a=d.agents.find(x=>x.id===id);if(a){a.knowledge=root.querySelector('[data-knowledge="'+CSS.escape(id)+'"]')?.value||"";a.tools=root.querySelector('[data-tools="'+CSS.escape(id)+'"]')?.value||"";save();notify("Agent resources saved locally.");}}break;case"clear":if(await confirm("Clear all local agent run history?")){d.runs=[];save();runs();}break;case"rate":{const r=d.runs.find(x=>x.id===id);if(r){r.rating=b.dataset.rating;save();runs();}}break;}});
root.addEventListener("click",e=>{if(e.target===root)close();});document.addEventListener("keydown",e=>{if(e.key==="Escape"&&root.classList.contains("open"))close();});
document.getElementById("rainbowAgentsSidebarBtn")?.addEventListener("click",()=>{open();if(innerWidth<=1024)document.getElementById("appShell")?.classList.remove("mobile-sidebar-open");});render();save();
})();
/* END RAINBOW_AGENTS_STUDIO_V1 */


/* TRUTHLENS_V1 — evidence-first client */
(function(){
  if(typeof window.RainbowWorkspace?.register==="function")window.RainbowWorkspace.register("truthlens",{name:"TruthLens",capabilities:["claim-analysis","source-links","evidence-report"]});
  const trigger=document.getElementById("truthLensSidebarBtn");
  if(!trigger)return;
  const modal=document.createElement("section");
  modal.id="truthLensModal";modal.setAttribute("aria-hidden","true");
  modal.innerHTML=`<div class="tl-dialog" role="dialog" aria-modal="true" aria-labelledby="tlTitle">
    <header class="tl-head"><div><h2 id="tlTitle">TruthLens</h2><p>Investigate claims. Inspect evidence. Keep uncertainty visible.</p></div><button type="button" class="tl-close" data-tl-close aria-label="Close TruthLens">Close</button></header>
    <div class="tl-body">
      <div class="tl-field"><label for="tlClaim">What claim should we investigate?</label><textarea id="tlClaim" maxlength="12000" placeholder="Paste a factual claim, quotation, or statement to verify…"></textarea><div class="tl-help">Separate compound claims when possible. TruthLens should assess each claim against evidence, not simply ask a model whether it sounds true.</div></div>
      <div class="tl-field"><label for="tlUrls">Evidence links (optional)</label><textarea id="tlUrls" rows="3" placeholder="https://example.com/source-one&#10;https://example.com/source-two"></textarea><div class="tl-help">One public http(s) URL per line. The analysis service must retrieve and inspect these sources before assigning a verdict.</div></div>
      <div class="tl-actions"><button class="tl-primary" id="tlAnalyzeBtn" type="button">Analyze claim</button><button class="tl-secondary" id="tlClearBtn" type="button">Clear</button></div>
      <div class="tl-status" id="tlStatus" role="status" aria-live="polite">Ready. Add a claim to begin. TruthLens will not invent sources or citations.</div>
      <div class="tl-report" id="tlReport" aria-live="polite"></div>
    </div></div>`;
  document.body.appendChild(modal);
  const $=q=>modal.querySelector(q), esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  function open(){modal.classList.add("open");modal.setAttribute("aria-hidden","false");$("#tlClaim").focus();if(innerWidth<=1024)document.getElementById("appShell")?.classList.remove("mobile-sidebar-open");}
  function close(){modal.classList.remove("open");modal.setAttribute("aria-hidden","true");}
  trigger.addEventListener("click",open);modal.addEventListener("click",e=>{if(e.target===modal||e.target.closest("[data-tl-close]"))close();});
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&modal.classList.contains("open"))close();});
  $("#tlClearBtn").addEventListener("click",()=>{$("#tlClaim").value="";$("#tlUrls").value="";$("#tlReport").replaceChildren();$("#tlStatus").textContent="Ready. Add a claim to begin.";});
  function safeUrl(raw){try{const u=new URL(raw);return ["http:","https:"].includes(u.protocol)?u.href:null;}catch{return null;}}
  function renderReport(data){
    const verdict=String(data.verdict||"Unverified"), confidence=Number(data.confidence);
    const allowed=["Supported","Contradicted","Partially supported","Unverified","Misleading"];
    const label=allowed.includes(verdict)?verdict:"Unverified";
    const summary=String(data.summary||data.reasoning||"No evidence-based summary was returned.");
    const confidenceText=Number.isFinite(confidence)?Math.max(0,Math.min(100,confidence))+"%":"Not provided";
    const sources=Array.isArray(data.sources)?data.sources:[];
    $("#tlReport").innerHTML='<article class="tl-verdict"><strong>'+esc(label)+'</strong><p>'+esc(summary)+'</p><div class="tl-help">Confidence: '+esc(confidenceText)+' · Treat confidence as the service assessment, not a statistical guarantee.</div></article>'+
      (Array.isArray(data.claims)&&data.claims.length?'<div class="tl-sources"><strong>Claim breakdown</strong>'+data.claims.map(c=>'<div class="tl-source"><strong>'+esc(c.claim||c.text||"Claim")+'</strong><p>'+esc(c.verdict||"Unverified")+' — '+esc(c.reasoning||c.summary||"No explanation supplied.")+'</p></div>').join("")+'</div>':'')+
      '<div class="tl-sources"><strong>Evidence sources ('+sources.length+')</strong>'+(sources.length?sources.map(src=>{const url=safeUrl(src.url||"");return '<div class="tl-source">'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(src.title||url)+'</a>':'<strong>'+esc(src.title||"Source")+'</strong>')+'<p>'+esc(src.relevance||src.summary||src.excerpt||"No source notes supplied.")+'</p><p class="tl-help">Assessment: '+esc(src.stance||src.assessment||"Not specified")+(src.published_at?" · Published: "+esc(src.published_at):"")+'</p></div>';}).join(""):'<div class="tl-status">No verifiable sources were returned. The claim remains unverified.</div>')+'</div>';
  }
  $("#tlAnalyzeBtn").addEventListener("click",async()=>{
    const claim=$("#tlClaim").value.trim();if(!claim){$("#tlStatus").textContent="Enter a claim first.";$("#tlClaim").focus();return;}
    const urls=$("#tlUrls").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const valid=urls.map(safeUrl);if(valid.some(x=>!x)){ $("#tlStatus").textContent=heartfeltErrorMessage("One or more source links are invalid. Please use complete public http:// or https:// addresses, and check that each link is spelled correctly and can be opened without private access. Your claim has not been submitted yet.");return;}
    const btn=$("#tlAnalyzeBtn");btn.disabled=true;btn.textContent="Investigating…";$("#tlReport").replaceChildren();$("#tlStatus").textContent="Submitting claim and source links to the evidence service…";
    try{const localDocumentContext=window.RainbowWorkspace?.documents?.retrieve(claim)||"";const payload=await window.RainbowWorkspace.api.post("/api/truthlens/analyze",{claim,sources:valid,mode:"evidence_first",require_citations:true,local_document_context:localDocumentContext},{timeout:60000});
      if(!payload||typeof payload!=="object"||!payload.verdict)throw new Error("The evidence service returned an incomplete report. No verdict was displayed.");
      renderReport(payload);$("#tlStatus").textContent="Analysis returned. Review each source and its relevance before relying on the verdict.";
    }catch(error){$("#tlStatus").textContent=heartfeltErrorMessage("TruthLens could not complete the analysis: "+(error.message||"The evidence service is unavailable right now")+". No unsupported verdict was generated, so you are not being shown a guess in place of evidence."); }
    finally{btn.disabled=false;btn.textContent="Analyze claim";}
  });
})();


/* RAINBOW_KNOWLEDGE_MEMORY_V1 */
(function(){
  const api=window.RainbowWorkspace;if(!api)return;
  api.register("knowledge-graph",{name:"Knowledge Graph",capabilities:["nodes","relationships","search","local-persistence"]});
  api.register("memory-vault",{name:"Memory Vault",capabilities:["saved-notes","tags","pinning","local-persistence"]});
  const root=document.createElement("section");root.id="rainbowKnowledgeMemoryModal";root.setAttribute("aria-hidden","true");
  root.innerHTML='<div class="km-shell" role="dialog" aria-modal="true" aria-label="Knowledge and Memory workspace"><header class="km-head"><div><h2>Knowledge & Memory</h2><p>Your structured knowledge and saved notes, stored locally in this browser</p></div><button class="km-close" data-km-close type="button">Close</button></header><nav class="km-tabs"><button class="km-tab active" data-km-tab="graph" type="button">Knowledge Graph</button><button class="km-tab" data-km-tab="vault" type="button">Memory Vault</button></nav><div class="km-content"><section class="km-panel active" data-km-panel="graph"><div class="km-grid"><div class="km-card"><h3>Add a knowledge node</h3><div class="km-field"><label for="kmNodeTitle">Name</label><input id="kmNodeTitle" maxlength="120" placeholder="e.g. Rainbow AI"></div><div class="km-field"><label for="kmNodeType">Type</label><select id="kmNodeType"><option>Concept</option><option>Person</option><option>Project</option><option>Technology</option><option>Source</option><option>Question</option></select></div><div class="km-field"><label for="kmNodeNotes">Notes</label><textarea id="kmNodeNotes" maxlength="4000" placeholder="Facts, context, or useful notes…"></textarea></div><button class="km-btn km-primary" data-km-action="add-node" type="button">Add node</button><button class="km-btn" id="kmInsertDocs" type="button">Insert relevant indexed excerpts</button><hr><h3>Create a relationship</h3><div class="km-field"><label for="kmFrom">From</label><select id="kmFrom"></select></div><div class="km-field"><label for="kmRelation">Relationship</label><input id="kmRelation" maxlength="80" placeholder="created, uses, depends on…"></div><div class="km-field"><label for="kmTo">To</label><select id="kmTo"></select></div><button class="km-btn" data-km-action="add-edge" type="button">Connect nodes</button></div><div class="km-card"><div class="km-toolbar"><input id="kmGraphSearch" type="search" placeholder="Search nodes and relationships…" aria-label="Search knowledge graph"><span class="km-meta" id="kmGraphCount"></span></div><h3>Knowledge nodes</h3><div class="km-list" id="kmNodes"></div><h3 style="margin-top:18px">Relationships</h3><div class="km-list" id="kmEdges"></div></div></div></section><section class="km-panel" data-km-panel="vault"><div class="km-grid"><div class="km-card"><h3>Save a memory</h3><div class="km-field"><label for="kmMemoryTitle">Title</label><input id="kmMemoryTitle" maxlength="140" placeholder="A useful idea to remember"></div><div class="km-field"><label for="kmMemoryBody">Content</label><textarea id="kmMemoryBody" maxlength="12000" placeholder="Write the information you want to keep…"></textarea></div><div class="km-field"><label for="kmMemoryTags">Tags (comma separated)</label><input id="kmMemoryTags" maxlength="300" placeholder="project, research, idea"></div><button class="km-btn" id="kmInsertMemoryDocs" type="button">Insert relevant indexed excerpts</button><button class="km-btn km-primary" data-km-action="add-memory" type="button">Save to Memory Vault</button><p class="km-meta">Saved entries remain in this browser. They are not automatically sent to the AI model.</p></div><div class="km-card"><div class="km-toolbar"><input id="kmMemorySearch" type="search" placeholder="Search saved memories…" aria-label="Search memory vault"><span class="km-meta" id="kmMemoryCount"></span></div><div class="km-list" id="kmMemories"></div></div></div></section></div></div>';
  document.body.appendChild(root);
  const $=q=>root.querySelector(q),esc=v=>String(v??"").replace(/[&<>"\']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;", "\'":"&#39;"}[c]));
  const makeId=()=>window.crypto?.randomUUID?.()||("km-"+Date.now()+"-"+Math.random().toString(36).slice(2,9));
  let graph=api.storage.get("knowledge-graph",{nodes:[],edges:[]}),memories=api.storage.get("memory-vault",[]);
  if(!graph||!Array.isArray(graph.nodes)||!Array.isArray(graph.edges))graph={nodes:[],edges:[]};if(!Array.isArray(memories))memories=[];
  const saveGraph=()=>api.storage.set("knowledge-graph",graph),saveMemories=()=>api.storage.set("memory-vault",memories);
  function switchTab(tab){root.querySelectorAll("[data-km-tab]").forEach(b=>b.classList.toggle("active",b.dataset.kmTab===tab));root.querySelectorAll("[data-km-panel]").forEach(p=>p.classList.toggle("active",p.dataset.kmPanel===tab));if(tab==="graph")renderGraph();else renderMemories();}
  function open(tab){root.classList.add("open");root.setAttribute("aria-hidden","false");switchTab(tab);if(innerWidth<=1024)document.getElementById("appShell")?.classList.remove("mobile-sidebar-open");}
  function close(){root.classList.remove("open");root.setAttribute("aria-hidden","true");}
  function renderGraph(){const q=($("#kmGraphSearch").value||"").trim().toLowerCase(),nodes=graph.nodes.filter(n=>(n.title+" "+n.type+" "+n.notes).toLowerCase().includes(q));$("#kmGraphCount").textContent=graph.nodes.length+" nodes";$("#kmNodes").innerHTML=nodes.length?nodes.map(n=>'<article class="km-item"><div class="km-item-head"><strong>'+esc(n.title)+'</strong><span class="km-meta">'+esc(n.type)+'</span></div><p>'+esc(n.notes||"No notes yet.")+'</p><div class="km-item-actions"><button class="km-btn" data-km-action="delete-node" data-id="'+esc(n.id)+'" type="button">Delete node</button></div></article>').join(""):'<div class="km-empty">No matching knowledge nodes yet. Add a node to start connecting ideas.</div>';const edges=graph.edges.filter(e=>{const a=graph.nodes.find(n=>n.id===e.from),b=graph.nodes.find(n=>n.id===e.to);return a&&b&&(a.title+" "+b.title+" "+e.label).toLowerCase().includes(q);});$("#kmEdges").innerHTML=edges.length?edges.map(e=>{const a=graph.nodes.find(n=>n.id===e.from),b=graph.nodes.find(n=>n.id===e.to);return '<article class="km-item"><strong>'+esc(a.title)+'</strong> <span class="km-meta">'+esc(e.label)+' → </span><strong>'+esc(b.title)+'</strong><div class="km-item-actions"><button class="km-btn" data-km-action="delete-edge" data-id="'+esc(e.id)+'" type="button">Remove relationship</button></div></article>';}).join(""):'<div class="km-empty">No relationships yet.</div>';const opts=graph.nodes.map(n=>'<option value="'+esc(n.id)+'">'+esc(n.title)+'</option>').join("");$("#kmFrom").innerHTML=opts;$("#kmTo").innerHTML=opts;}
  function renderMemories(){const q=($("#kmMemorySearch").value||"").trim().toLowerCase(),items=memories.filter(m=>(m.title+" "+m.body+" "+(m.tags||[]).join(" ")).toLowerCase().includes(q)).sort((a,b)=>Number(b.pinned)-Number(a.pinned)||b.createdAt-a.createdAt);$("#kmMemoryCount").textContent=memories.length+" saved";$("#kmMemories").innerHTML=items.length?items.map(m=>'<article class="km-item"><div class="km-item-head"><strong>'+(m.pinned?"★ ":"")+esc(m.title)+'</strong><span class="km-meta">'+new Date(m.createdAt).toLocaleDateString()+'</span></div><p>'+esc(m.body)+'</p><div>'+(m.tags||[]).map(t=>'<span class="km-tag">'+esc(t)+'</span>').join("")+'</div><div class="km-item-actions"><button class="km-btn" data-km-action="pin-memory" data-id="'+esc(m.id)+'" type="button">'+(m.pinned?"Unpin":"Pin")+"</button><button class=\"km-btn\" data-km-action=\"delete-memory\" data-id=\""+esc(m.id)+"\" type=\"button\">Delete</button></div></article>").join(""):'<div class="km-empty">Your Memory Vault is empty. Save a useful note or idea to keep it here.</div>';}
  root.addEventListener("click",e=>{const tab=e.target.closest("[data-km-tab]");if(tab){switchTab(tab.dataset.kmTab);return;}if(e.target.closest("[data-km-close]")||e.target===root){close();return;}const b=e.target.closest("[data-km-action]");if(!b)return;const id=b.dataset.id;switch(b.dataset.kmAction){
    case "add-node":{const title=$("#kmNodeTitle").value.trim();if(!title)return notify("Enter a node name.");if(graph.nodes.length>=300)return notify("Knowledge Graph limit reached (300 nodes).");const node={id:makeId(),title,type:$("#kmNodeType").value,notes:$("#kmNodeNotes").value.trim(),createdAt:Date.now()};graph.nodes.push(node);saveGraph();$("#kmNodeTitle").value="";$("#kmNodeNotes").value="";renderGraph();api.emit("knowledge:node-added",{id:node.id});break;}
    case "add-edge":{const from=$("#kmFrom").value,to=$("#kmTo").value,label=$("#kmRelation").value.trim();if(!from||!to||from===to||!label)return notify("Choose two different nodes and describe their relationship.");if(graph.edges.some(x=>x.from===from&&x.to===to&&x.label.toLowerCase()===label.toLowerCase()))return notify("That relationship already exists.");if(graph.edges.length>=1000)return notify("Knowledge Graph relationship limit reached.");graph.edges.push({id:makeId(),from,to,label});saveGraph();$("#kmRelation").value="";renderGraph();api.emit("knowledge:edge-added",{from,to,label});break;}
    case "delete-node":graph.nodes=graph.nodes.filter(n=>n.id!==id);graph.edges=graph.edges.filter(x=>x.from!==id&&x.to!==id);saveGraph();renderGraph();break;
    case "delete-edge":graph.edges=graph.edges.filter(x=>x.id!==id);saveGraph();renderGraph();break;
    case "add-memory":{const title=$("#kmMemoryTitle").value.trim(),body=$("#kmMemoryBody").value.trim();if(!title||!body)return notify("Add a title and some memory content.");if(memories.length>=500)return notify("Memory Vault limit reached (500 entries).");const item={id:makeId(),title,body,tags:$("#kmMemoryTags").value.split(",").map(x=>x.trim()).filter(Boolean).slice(0,12),pinned:false,createdAt:Date.now()};memories.push(item);saveMemories();$("#kmMemoryTitle").value="";$("#kmMemoryBody").value="";$("#kmMemoryTags").value="";renderMemories();api.emit("memory:saved",{id:item.id});notify("Saved to Memory Vault on this device.");break;}
    case "delete-memory":memories=memories.filter(m=>m.id!==id);saveMemories();renderMemories();break;
    case "pin-memory":{const m=memories.find(x=>x.id===id);if(m){m.pinned=!m.pinned;saveMemories();renderMemories();}break;}
  }});
  $("#kmGraphSearch").addEventListener("input",renderGraph);$("#kmMemorySearch").addEventListener("input",renderMemories);$("#kmInsertDocs")?.addEventListener("click",()=>{const q=$("#kmNodeTitle").value.trim()||$("#kmNodeNotes").value.trim();const excerpts=window.RainbowWorkspace?.documents?.retrieve(q)||"";if(!excerpts)return notify("No matching indexed excerpts. Attach or inspect a text-readable file first.");$("#kmNodeNotes").value=($("#kmNodeNotes").value.trim()?$("#kmNodeNotes").value.trim()+"\n\n":"")+excerpts.slice(0,10000);notify("Relevant excerpts inserted. Review before saving the node.");});$("#kmInsertMemoryDocs")?.addEventListener("click",()=>{const q=$("#kmMemoryTitle").value.trim()||$("#kmMemoryBody").value.trim();const excerpts=window.RainbowWorkspace?.documents?.retrieve(q)||"";if(!excerpts)return notify("No matching indexed excerpts. Attach or inspect a text-readable file first.");$("#kmMemoryBody").value=($("#kmMemoryBody").value.trim()?$("#kmMemoryBody").value.trim()+"\n\n":"")+excerpts.slice(0,10000);notify("Relevant excerpts inserted. Review before saving the memory.");});
  document.getElementById("knowledgeGraphSidebarBtn")?.addEventListener("click",()=>open("graph"));document.getElementById("memoryVaultSidebarBtn")?.addEventListener("click",()=>open("vault"));
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&root.classList.contains("open"))close();});
  renderGraph();renderMemories();
})();
/* END RAINBOW_KNOWLEDGE_MEMORY_V1 */


/* RAINBOW_SECOND_WAVE_DECISION_LAB_V1 */
(function(){
  "use strict";
  const ws=window.RainbowWorkspace;
  const esc=v=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
  const key="rainbow_ai_decision_lab_v1";
  let state={question:"",criteria:[{id:"c1",name:"Cost",weight:3},{id:"c2",name:"Quality",weight:5},{id:"c3",name:"Ease of use",weight:2}],options:[{id:"o1",name:"Option A",scores:{c1:3,c2:4,c3:4}},{id:"o2",name:"Option B",scores:{c1:4,c2:5,c3:3}}]};
  try{const saved=ws?.storage?.get(key);if(saved&&Array.isArray(saved.criteria)&&Array.isArray(saved.options))state=saved;}catch(e){}
  const backdrop=document.createElement("div");backdrop.className="rw2-backdrop";backdrop.id="rainbowSecondWaveModal";
  backdrop.innerHTML='<section class="rw2-panel" role="dialog" aria-modal="true" aria-labelledby="rw2Title"><header class="rw2-head"><div><div class="rw2-muted">RAINBOW AI · INTELLIGENCE ECOSYSTEM</div><h2 id="rw2Title" style="margin:4px 0">Decision Lab & Intelligence</h2></div><button class="rw2-action" data-close aria-label="Close">✕</button></header><nav class="rw2-tabs" role="tablist"><button data-tab="decision" class="active">Decision Lab</button><button data-tab="documents">Document Intelligence</button></nav><div id="rw2Content"></div></section>';
  document.body.appendChild(backdrop);
  const content=backdrop.querySelector("#rw2Content");
  const persist=()=>{try{ws?.storage?.set(key,state);}catch(e){}};
  const id=()=> "x"+Math.random().toString(36).slice(2,10);
  function score(option){const total=state.criteria.reduce((a,c)=>a+Math.max(0,Number(c.weight)||0),0);if(!total)return 0;return state.criteria.reduce((a,c)=>a+(Math.max(0,Math.min(5,Number(option.scores?.[c.id])||0))*(Math.max(0,Number(c.weight)||0))),0)/total;}
  function renderDecision(){
    const ranked=[...state.options].sort((a,b)=>score(b)-score(a));
    content.innerHTML='<div class="rw2-grid"><div class="rw2-card"><h3>1. Define the decision</h3><label class="rw2-field">Decision question<input id="rw2Question" placeholder="What are you choosing?" value="'+esc(state.question)+'"></label><p class="rw2-muted">Set criteria and importance weights. Weights are relative; scores use a 0–5 scale.</p><div class="rw2-row"><button class="rw2-action" id="rw2AddCriterion">+ Criterion</button><button class="rw2-action" id="rw2AddOption">+ Option</button></div></div><div class="rw2-card"><h3>2. Weighted outcome</h3><p class="rw2-muted">Transparent arithmetic based only on the criteria and scores you enter. Review them before deciding.</p><div class="rw2-list">'+ranked.map((o,i)=>'<div><div class="rw2-row" style="justify-content:space-between"><strong>'+esc(o.name)+'</strong><span class="rw2-result">'+score(o).toFixed(2)+' / 5</span></div><div class="rw2-bar"><span style="width:'+Math.max(0,Math.min(100,score(o)*20))+'%"></span></div>'+(i===0?'<span class="rw2-muted">Highest weighted score</span>':'')+'</div>').join("")+'</div></div></div><div class="rw2-grid" style="margin-top:14px"><div class="rw2-card"><h3>Criteria & weights</h3><div class="rw2-list">'+state.criteria.map(c=>'<div class="rw2-item"><input data-criterion-name="'+c.id+'" value="'+esc(c.name)+'" aria-label="Criterion name"><label class="rw2-muted">Weight</label><input style="max-width:62px;flex:0 0 62px" type="number" min="0" max="10" data-weight="'+c.id+'" value="'+esc(c.weight)+'"><button class="rw2-action" data-remove-criterion="'+c.id+'" aria-label="Remove criterion">×</button></div>').join("")+'</div></div><div class="rw2-card"><h3>Options & scores (0–5)</h3><div class="rw2-list">'+state.options.map(o=>'<div class="rw2-item" style="display:block"><div class="rw2-row"><input data-option-name="'+o.id+'" value="'+esc(o.name)+'" aria-label="Option name"><button class="rw2-action" data-remove-option="'+o.id+'" aria-label="Remove option">×</button></div><div class="rw2-row" style="margin-top:8px">'+state.criteria.map(c=>'<label class="rw2-muted" style="display:flex;align-items:center;gap:5px">'+esc(c.name)+'<input style="width:54px;flex:0 0 54px" type="number" min="0" max="5" step=".5" data-score="'+o.id+':'+c.id+'" value="'+esc(o.scores?.[c.id]??0)+'"></label>').join("")+'</div></div>').join("")+'</div></div></div><div class="rw2-row" style="margin-top:14px"><button class="rw2-action primary" id="rw2Save">Save decision</button><button class="rw2-action" id="rw2Export">Export JSON</button><span class="rw2-muted" id="rw2Saved"></span></div>';
    content.querySelector("#rw2Question").oninput=e=>{state.question=e.target.value;persist();};
    content.querySelector("#rw2AddCriterion").onclick=()=>{const cid=id();state.criteria.push({id:cid,name:"New criterion",weight:1});state.options.forEach(o=>o.scores[cid]=3);renderDecision();};
    content.querySelector("#rw2AddOption").onclick=()=>{const oid=id(),scores={};state.criteria.forEach(c=>scores[c.id]=3);state.options.push({id:oid,name:"New option",scores});renderDecision();};
    content.querySelectorAll("[data-criterion-name]").forEach(el=>el.onchange=()=>{state.criteria.find(c=>c.id===el.dataset.criterionName).name=el.value;persist();renderDecision();});
    content.querySelectorAll("[data-weight]").forEach(el=>el.onchange=()=>{const c=state.criteria.find(c=>c.id===el.dataset.weight);c.weight=Math.max(0,Math.min(10,Number(el.value)||0));persist();renderDecision();});
    content.querySelectorAll("[data-score]").forEach(el=>el.onchange=()=>{const [oid,cid]=el.dataset.score.split(":");const o=state.options.find(o=>o.id===oid);o.scores[cid]=Math.max(0,Math.min(5,Number(el.value)||0));persist();renderDecision();});
    content.querySelectorAll("[data-option-name]").forEach(el=>el.onchange=()=>{state.options.find(o=>o.id===el.dataset.optionName).name=el.value;persist();renderDecision();});
    content.querySelectorAll("[data-remove-criterion]").forEach(el=>el.onclick=()=>{state.criteria=state.criteria.filter(c=>c.id!==el.dataset.removeCriterion);state.options.forEach(o=>delete o.scores[el.dataset.removeCriterion]);persist();renderDecision();});
    content.querySelectorAll("[data-remove-option]").forEach(el=>el.onclick=()=>{state.options=state.options.filter(o=>o.id!==el.dataset.removeOption);persist();renderDecision();});
    content.querySelector("#rw2Save").onclick=()=>{persist();content.querySelector("#rw2Saved").textContent="Saved on this device.";};
    content.querySelector("#rw2Export").onclick=()=>{const blob=new Blob([JSON.stringify({question:state.question,criteria:state.criteria,options:state.options,weightedScores:ranked.map(o=>({name:o.name,score:Number(score(o).toFixed(3))}))},null,2)],{type:"application/json"});const a=document.createElement("a");a.href=URL.createObjectURL(blob);a.download="rainbow-decision.json";a.click();URL.revokeObjectURL(a.href);};
  }
  function renderDocuments(){content.innerHTML='<div class="rw2-grid"><div class="rw2-card"><h3>Document Intelligence</h3><p class="rw2-muted">Load text-based files or paste content for local inspection. This prototype does not claim AI summarization or parse binary PDF/DOCX files.</p><label class="rw2-field">Choose TXT, MD, CSV or JSON<input id="rw2File" type="file" accept="*/*"></label><label class="rw2-field">Or paste document text<textarea id="rw2DocText" placeholder="Paste text to inspect…"></textarea></label><button class="rw2-action primary" id="rw2Inspect">Inspect locally</button></div><div class="rw2-card"><h3>Inspection report</h3><div id="rw2DocReport" class="rw2-muted">No document loaded yet.</div></div></div>';}
  function inspect(textValue){const words=textValue.trim()?textValue.trim().split(/\s+/).length:0,lines=textValue?textValue.split(/\r?\n/).length:0,chars=textValue.length;const terms=(textValue.toLowerCase().match(/[a-z][a-z0-9-]{3,}/g)||[]).reduce((m,w)=>(m[w]=(m[w]||0)+1,m),{});const top=Object.entries(terms).sort((a,b)=>b[1]-a[1]).slice(0,8);content.querySelector("#rw2DocReport").innerHTML='<div class="rw2-result">'+words.toLocaleString()+' words</div><p>'+chars.toLocaleString()+' characters · '+lines.toLocaleString()+' lines</p><strong>Frequent terms</strong><p>'+esc(top.map(x=>x[0]+' ('+x[1]+')').join(" · ")||"No recurring terms detected")+'</p><p class="rw2-muted">Local text statistics only. No external source verification or semantic summary was performed.</p>';}
  function render(tab){backdrop.querySelectorAll("[data-tab]").forEach(b=>b.classList.toggle("active",b.dataset.tab===tab));if(tab==="decision")renderDecision();else renderDocuments();}
  function open(tab="decision"){backdrop.classList.add("open");render(tab);}
  function close(){backdrop.classList.remove("open");}
  backdrop.addEventListener("click",e=>{if(e.target===backdrop||e.target.closest("[data-close]"))close();});
  backdrop.querySelectorAll("[data-tab]").forEach(b=>b.addEventListener("click",()=>render(b.dataset.tab)));
  backdrop.addEventListener("change",async e=>{if(e.target.id==="rw2File"&&e.target.files?.[0]){const file=e.target.files[0],report=content.querySelector("#rw2DocReport");report.textContent="Inspecting "+file.name+"…";try{const result=await window.RainbowFileIntelligence.extract(file);if(result.text){content.querySelector("#rw2DocText").value=result.text;inspect(result.text);if(result.note){const note=document.createElement("p");note.className="rw2-muted";note.textContent=result.note;report.appendChild(note);}}else{report.textContent=result.note+" File: "+result.meta.name+" · "+result.meta.type+" · "+result.meta.size.toLocaleString()+" bytes";}}catch(error){report.textContent=heartfeltErrorMessage((error.message||"This file could not be extracted.")+". Please check that the file is supported, readable, and not damaged, then try again. Your original file has not been modified.");}}});
  backdrop.addEventListener("click",e=>{if(e.target.id==="rw2Inspect")inspect(content.querySelector("#rw2DocText").value);});
  document.getElementById("decisionLabSidebarBtn")?.addEventListener("click",()=>open());
  document.addEventListener("keydown",e=>{if(e.key==="Escape"&&backdrop.classList.contains("open"))close();});
  ws?.register?.("decision-lab",{name:"Decision Lab",status:"available",capabilities:["weighted-decision-matrix","local-persistence","json-export"]});
  
  ws?.register?.("document-intelligence",{name:"Document Intelligence",status:"local-preview",capabilities:["text-file-inspection","word-count","term-frequency"]});
  renderDecision();
})();
/* END RAINBOW_SECOND_WAVE_DECISION_LAB_V1 */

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

        // Global Escape handling: dismiss the topmost Rainbow overlay before anything underneath it.
        document.addEventListener("keydown", (event) => {
          if (event.key !== "Escape" || event.defaultPrevented) return;
          if (document.getElementById("rainbowAlertBackdrop")) return; // Its own dialog handler resolves the promise.
          const agentsOverlay=document.getElementById("rainbowAgentsModal");
          if (agentsOverlay?.classList.contains("open")) return; // Rainbow-Agents owns its close handler.
          const visibleModals=[...document.querySelectorAll(".modal-backdrop:not(.hidden), .modal:not(.hidden)")]
            .filter(node=>node.id && node.getClientRects().length && getComputedStyle(node).visibility!=="hidden")
            .reverse()
            .sort((a,b)=>(Number(getComputedStyle(b).zIndex)||0) - (Number(getComputedStyle(a).zIndex)||0));
          if (visibleModals.length) {
            const top=visibleModals[0];
            closeModal(top.id);
            event.preventDefault();
            event.stopPropagation();
            return;
          }
          const profileMenu=$("#profileMenu");
          if(profileMenu&&!profileMenu.classList.contains("hidden")){profileMenu.classList.add("hidden");event.preventDefault();event.stopPropagation();return;}
          if($("#novaDrawer")?.classList.contains("open")){closeNova();event.preventDefault();event.stopPropagation();return;}
          if($("#appShell")?.classList.contains("mobile-sidebar-open")){closeMobileSidebar();event.preventDefault();event.stopPropagation();return;}
        }, true);

        // Restore saved data and start the interface.
        load();

        if (el.gateway) el.gateway.value = state.gateway;
        if ($("#gatewayModeSelect")) $("#gatewayModeSelect").value = state.gatewayMode;
        if ($("#requestTimeoutInput")) {
          $("#requestTimeoutInput").value = String(Math.round(state.requestTimeout / 1000));
          if ($("#requestTimeoutLabel")) $("#requestTimeoutLabel").textContent = `${Math.round(state.requestTimeout / 1000)}s`;
        }
        if ($("#studyModeToggleBtn")) {
          $("#studyModeToggleBtn").setAttribute("aria-pressed", String(state.studyMode));
          document.documentElement.classList.toggle("study-mode", state.studyMode);
        }
        setTheme(state.theme);
        applyBubblePreferences();

        if (!activeConversation()) newConversation();
        else renderAll();

        setStatus("Gateway configured", null);
        console.info("Rainbow AI Part 3 initialized.");
      })();
    