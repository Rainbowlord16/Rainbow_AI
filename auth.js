(() => {
"use strict";
const API="https://rainbow-ai-accounts.herish-kondeti.workers.dev";
const TOKEN_KEY="rainbow:account:session:v1";
const $=id=>document.getElementById(id);
const params=new URLSearchParams(location.search);
const nextRaw=params.get("next")||(location.hostname==="rainbow-ai.pages.dev"?"/":"./index.html");
const next=nextRaw.startsWith("/")&&!nextRaw.startsWith("//")
 ? nextRaw
 : (location.hostname==="rainbow-ai.pages.dev"
    ? "/" + nextRaw.replace(/^\.\//,"").replace(/^index\.html$/,"")
    : "./" + nextRaw.replace(/^\.\//,""));
const isCloudflare=location.hostname==="rainbow-ai.pages.dev";
const route=file=>isCloudflare?file.replace(/\.html$/,""):file;
let mode="login",currentUser=null;
function token(){try{return localStorage.getItem(TOKEN_KEY)||""}catch{return""}}
function saveToken(value){localStorage.setItem(TOKEN_KEY,value)}
function clearToken(){localStorage.removeItem(TOKEN_KEY)}
function b64bytes(s){s=s.replace(/-/g,"+").replace(/_/g,"/");while(s.length%4)s+="=";return Uint8Array.from(atob(s),c=>c.charCodeAt(0))}
function b64url(buf){return btoa(String.fromCharCode(...new Uint8Array(buf))).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"")}
function credentialJSON(c){const r=c.response;const out={id:c.id,rawId:b64url(c.rawId),type:c.type};if(r.clientDataJSON)out.response={clientDataJSON:b64url(r.clientDataJSON)};if(r.attestationObject)out.response.attestationObject=b64url(r.attestationObject);if(r.authenticatorData)out.response.authenticatorData=b64url(r.authenticatorData);if(r.signature)out.response.signature=b64url(r.signature);if(r.userHandle)out.response.userHandle=b64url(r.userHandle);if(r.getTransports)out.response.transports=r.getTransports();return out}
async function api(path,body,auth=true){const headers={"content-type":"application/json"};if(auth&&token())headers.Authorization="Bearer "+token();const r=await fetch(API+path,{method:"POST",headers,body:JSON.stringify(body||{}),credentials:"omit",cache:"no-store"});let data={};try{data=await r.json()}catch{}if(!r.ok){const detail=[data.error||"The request could not be completed.",data.stage?`Stage: ${data.stage}`:"",data.code?`Code: ${data.code}`:""].filter(Boolean).join(" · ");throw new Error(detail)}return data}
function message(text,success=false){$("auth-message").textContent=text;$("auth-message").classList.toggle("success",success)}
function setBusy(on){$("password-submit").disabled=on;document.querySelector(".passkey").disabled=on}
function showMode(nextMode){mode=nextMode==="signup"?"signup":"login";const signup=mode==="signup";$("signin-tab").classList.toggle("active",!signup);$("signup-tab").classList.toggle("active",signup);$("signin-tab").setAttribute("aria-selected",String(!signup));$("signup-tab").setAttribute("aria-selected",String(signup));$("name-label").hidden=!signup;$("display-name").hidden=!signup;$("display-name").required=signup;$("password").autocomplete=signup?"new-password":"current-password";$("password-submit").textContent=signup?"Create account":"Sign in";$("auth-title").textContent=signup?"Create your Rainbow account":"Welcome to Rainbow";$("auth-subtitle").textContent=signup?"One account for your Rainbow AI workspace and tools.":"Sign in to continue to your workspace.";message("")}
async function finish(data,offerPasskey=false){
 saveToken(data.token);currentUser=data.user;
 try {
  const key="rainbow_ai_profile";
  const profile=JSON.parse(localStorage.getItem(key)||"{}");
  if(data.user?.displayName&&!String(profile.name||"").trim())profile.name=String(data.user.displayName).slice(0,80);
  profile.account={id:data.user?.id||"",email:data.user?.email||"",displayName:data.user?.displayName||"",signedIn:true};
  localStorage.setItem(key,JSON.stringify(profile));
 } catch(error) { console.warn("Rainbow account details could not be copied into the workspace profile.",error); }
 if(!offerPasskey){location.replace(next);return} $("password-form").hidden=true;$("passkey-form").hidden=true;$("signin-tab").hidden=true;$("signup-tab").hidden=true;$("auth-title").textContent="Your account is ready";$("auth-subtitle").textContent="Your Rainbow AI account is ready. Add a passkey for faster sign-in on this website, or continue to your workspace.";$("add-passkey").hidden=!window.PublicKeyCredential;$("continue-workspace").hidden=false;$("continue-workspace").addEventListener("click",()=>location.replace(next),{once:true});}
async function passwordSubmit(e){e.preventDefault();message("");const email=$("email").value.trim(),password=$("password").value;if(!email||!password){message("Enter your email address and password.");return}if(mode==="signup"&&password.length<12){message("Choose a password with at least 12 characters.");return}setBusy(true);try{const data=await api(mode==="signup"?"/auth/register":"/auth/login",{email,password,displayName:$("display-name").value.trim()},false);await finish(data,mode==="signup")}catch(err){message(err.message)}finally{setBusy(false)}}
async function passkeySubmit(e){e.preventDefault();message("");if(!window.PublicKeyCredential||!navigator.credentials){message("Passkeys are not supported by this browser or device.");return}const email=$("passkey-email").value.trim();if(!email){message("Enter the email address associated with your passkey.");return}setBusy(true);try{const opt=await api("/passkeys/auth/options",{email},false);const pk=opt.publicKey;pk.challenge=b64bytes(pk.challenge);pk.allowCredentials=pk.allowCredentials.map(x=>({...x,id:b64bytes(x.id)}));const credential=await navigator.credentials.get({publicKey:pk});const data=await api("/passkeys/auth/verify",{challengeId:opt.challengeId,credential:credentialJSON(credential)},false);await finish(data,false)}catch(err){message(err.name==="NotAllowedError"?"Passkey sign-in was cancelled or timed out.":err.message)}finally{setBusy(false)}}
async function addPasskey(){message("");if(!window.PublicKeyCredential||!navigator.credentials){message("Passkeys are not supported by this browser.");return}try{const opt=await api("/passkeys/register/options",{});const pk=opt.publicKey;pk.challenge=b64bytes(pk.challenge);pk.user.id=b64bytes(pk.user.id);pk.excludeCredentials=pk.excludeCredentials.map(x=>({...x,id:b64bytes(x.id)}));const credential=await navigator.credentials.create({publicKey:pk});await api("/passkeys/register/verify",{challengeId:opt.challengeId,credential:credentialJSON(credential)});message("Passkey added to your Rainbow account on this website.",true);$("add-passkey").hidden=true;$("continue-workspace").hidden=false}catch(err){message(err.name==="NotAllowedError"?"Passkey creation was cancelled.":err.message)}}
async function init(){ $("signin-tab").addEventListener("click",()=>showMode("login"));$("signup-tab").addEventListener("click",()=>showMode("signup"));$("password-form").addEventListener("submit",passwordSubmit);$("passkey-form").addEventListener("submit",passkeySubmit);$("add-passkey").addEventListener("click",addPasskey);$("account-add-passkey").addEventListener("click",addPasskey);$("sign-out").addEventListener("click",async()=>{try{await api("/auth/logout",{})}catch{}clearToken();location.replace(route("homepage.html"))});const t=token();if(t){try{const r=await fetch(API+"/auth/me",{headers:{Authorization:"Bearer "+t},cache:"no-store"});if(r.ok){const data=await r.json();currentUser=data.user;if(params.get("manage")==="1"){document.querySelector(".auth-tabs").hidden=true;$("password-form").hidden=true;$("passkey-form").hidden=true;$("auth-title").textContent="Your account";$("auth-subtitle").textContent="Manage your Rainbow AI sign-in methods.";$("account-panel").hidden=false;$("account-email").textContent=data.user.email;$("add-passkey").hidden=true;return}location.replace(next);return}else clearToken()}catch{message("Could not verify your session. Check your connection and try again.")}}}
document.addEventListener("DOMContentLoaded",init);
})();