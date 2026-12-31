/* TruthLens · standalone feature module */
(() => {
  const runtime = window.RainbowAppRuntime;
  if (!runtime) { console.error("TruthLens could not start: RainbowAppRuntime is unavailable."); return; }
  const { heartfeltErrorMessage } = runtime;
/* TRUTHLENS_V1 — evidence-first client */
(function(){
  if(typeof window.RainbowWorkspace?.register==="function")window.RainbowWorkspace.register("truthlens",{name:"TruthLens",status:"partial",capabilities:["public-https-source-retrieval","html-and-plain-text-evidence","gateway-grounded-claim-analysis","source-id-citation-validation","no-source-claims-remain-unverified"]});
  const trigger=document.getElementById("truthLensSidebarBtn");
  if(!trigger)return;
  const modal=document.createElement("section");
  modal.id="truthLensModal";modal.setAttribute("aria-hidden","true");
  modal.innerHTML=`<div class="tl-dialog" role="dialog" aria-modal="true" aria-labelledby="tlTitle">
    <header class="tl-head"><div><h2 id="tlTitle">TruthLens</h2><p>Investigate claims. Inspect evidence. Keep uncertainty visible.</p></div><button type="button" class="tl-close" data-tl-close aria-label="Close TruthLens">Close</button></header>
    <div class="tl-body">
      <div class="tl-field"><label for="tlClaim">What claim should we investigate?</label><textarea id="tlClaim" maxlength="12000" placeholder="Paste a factual claim, quotation, or statement to verify…"></textarea><div class="tl-help">Separate compound claims when possible. TruthLens should assess each claim against evidence, not simply ask a model whether it sounds true.</div></div>
      <div class="tl-field"><label for="tlUrls">Evidence links (optional)</label><textarea id="tlUrls" rows="3" placeholder="https://example.com/source-one&#10;https://example.com/source-two"></textarea><div class="tl-help">One public HTTPS URL per line. TruthLens retrieves public HTML or plain-text pages only. Private hosts, IP addresses, custom ports, and unsupported file types are blocked.</div></div>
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
  function safeUrl(raw){try{const u=new URL(raw);return u.protocol==="https:"&&!u.username&&!u.password&&!u.port&&!u.hash?u.href:null;}catch{return null;}}
  function renderReport(data){
    const verdict=String(data.verdict||"Unverified"), confidence=Number(data.confidence);
    const allowed=["Supported","Contradicted","Partially supported","Unverified","Misleading"];
    const label=allowed.includes(verdict)?verdict:"Unverified";
    const summary=String(data.summary||data.reasoning||"No evidence-based summary was returned.");
    const confidenceText=Number.isFinite(confidence)?Math.max(0,Math.min(100,confidence))+"%":"Not provided";
    const sources=Array.isArray(data.sources)?data.sources:[];
    const sourceNames=new Map(sources.map(source=>[source.id,source.title||source.url||source.id]));
    $("#tlReport").innerHTML='<article class="tl-verdict"><strong>'+esc(label)+'</strong><p>'+esc(summary)+'</p><div class="tl-help">Confidence: '+esc(confidenceText)+' · Treat confidence as the service assessment, not a statistical guarantee.</div></article>'+
      (Array.isArray(data.claims)&&data.claims.length?'<div class="tl-sources"><strong>Claim breakdown</strong>'+data.claims.map(c=>'<div class="tl-source"><strong>'+esc(c.claim||c.text||"Claim")+'</strong><p>'+esc(c.verdict||"Unverified")+' — '+esc(c.reasoning||c.summary||"No explanation supplied.")+'</p><p class="tl-help">'+(Array.isArray(c.source_ids)&&c.source_ids.some(id=>sourceNames.has(id))?'Evidence: '+c.source_ids.filter(id=>sourceNames.has(id)).map(id=>esc(sourceNames.get(id))).join(' · '):'No retrieved source was cited for this claim.')+'</p></div>').join("")+'</div>':'')+
      '<div class="tl-sources"><strong>Evidence sources ('+sources.length+')</strong>'+(sources.length?sources.map(src=>{const url=safeUrl(src.url||"");return '<div class="tl-source">'+(url?'<a href="'+esc(url)+'" target="_blank" rel="noopener noreferrer">'+esc(src.title||url)+'</a>':'<strong>'+esc(src.title||"Source")+'</strong>')+'<p>'+esc(src.retrieved?"This page was fetched by the Rainbow Worker and its readable text was supplied to the evidence model.":"No retrieval confirmation was supplied.")+'</p><p class="tl-help">Retrieved page · '+esc(src.content_type||"text")+'</p></div>';}).join(""):'<div class="tl-status">No verifiable sources were returned. The claim remains unverified.</div>')+'</div>'+(Array.isArray(data.retrieval_failures)&&data.retrieval_failures.length?'<div class="tl-sources"><strong>Sources not retrieved ('+data.retrieval_failures.length+')</strong>'+data.retrieval_failures.map(item=>'<div class="tl-source"><strong>'+esc(item.url||"Source link")+'</strong><p>'+esc(item.error||"Could not retrieve this source.")+'</p></div>').join("")+'</div>':"");
  }
  $("#tlAnalyzeBtn").addEventListener("click",async()=>{
    const claim=$("#tlClaim").value.trim();if(!claim){$("#tlStatus").textContent="Enter a claim first.";$("#tlClaim").focus();return;}
    const urls=$("#tlUrls").value.split(/\r?\n/).map(x=>x.trim()).filter(Boolean);
    const valid=urls.map(safeUrl);if(valid.some(x=>!x)){ $("#tlStatus").textContent=heartfeltErrorMessage("One or more source links are invalid. Please use complete public https:// addresses, and check that each link is spelled correctly and can be opened without private access. Your claim has not been submitted yet.");return;}
    const btn=$("#tlAnalyzeBtn");btn.disabled=true;btn.textContent="Investigating…";$("#tlReport").replaceChildren();$("#tlStatus").textContent="Submitting claim and source links to the evidence service…";
    try{const localDocumentContext=window.RainbowWorkspace?.documents?.retrieve(claim)||"";const payload=await window.RainbowWorkspace.api.post("/api/truthlens/analyze",{claim,sources:valid,mode:"evidence_first",require_citations:true,local_document_context:localDocumentContext},{timeout:120000});
      if(!payload||typeof payload!=="object"||!payload.verdict||payload.evidence_checked===true&&(!Array.isArray(payload.sources)||!payload.sources.length))throw new Error("The evidence service returned an incomplete report. No verdict was displayed.");
      renderReport(payload);$("#tlStatus").textContent="Analysis returned. "+(payload.evidence_checked?payload.sources.length+" source(s) were retrieved and inspected. ":"No source evidence was checked. ")+"Review each source and its relevance before relying on the verdict.";
    }catch(error){$("#tlStatus").textContent=heartfeltErrorMessage("TruthLens could not complete the analysis: "+(error.message||"The evidence service is unavailable right now")+". No unsupported verdict was generated, so you are not being shown a guess in place of evidence."); }
    finally{btn.disabled=false;btn.textContent="Analyze claim";}
  });
})();



})();
