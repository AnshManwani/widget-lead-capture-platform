/* Widget Platform Embed v1.0 | 2026-07-22 */
"use strict";(()=>{(function(){var v;let h=document.querySelectorAll("script[data-widget-id]"),c=h[h.length-1];if(!c)return;let m=c.getAttribute("data-widget-id");if(!m)return;let f=c.src,y=f.substring(0,f.lastIndexOf("/")),u=document.createElement("div");u.id=`widget-container-${m}`,u.setAttribute("data-widget-id",m),(v=c.parentNode)==null||v.insertBefore(u,c.nextSibling),fetch(`${y}/api/widgets/${m}/config`).then(t=>{if(!t.ok)throw new Error(`Config fetch failed: ${t.status}`);return t.json()}).then(t=>{$(u,t,y)}).catch(t=>{console.error("[Widget] Failed to load widget:",t)});function $(t,r,s){let{type:i,config:o}=r,a=o.colors||{primary:"#6366f1",background:"#1e1b4b",text:"#ffffff"},e=Date.now();if(!document.getElementById("widget-platform-styles")){let n=document.createElement("style");n.id="widget-platform-styles",n.textContent=E(),document.head.appendChild(n)}i==="popover"?L(t,r,o,a,s,e):i==="signup"?T(t,r,o,a,s,e):i==="cta"&&k(t,r,o,a,s,e)}function L(t,r,s,i,o,a){let e=document.createElement("div");e.className="wp-popover-trigger",e.style.cssText=`background:${i.primary};`,e.innerHTML='<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2"><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"></path></svg>';let n=document.createElement("div");n.className="wp-popover-panel wp-hidden",n.style.cssText=`background:${i.background};color:${i.text};`,n.innerHTML=g(r,s,i,a),e.addEventListener("click",()=>{n.classList.toggle("wp-hidden"),e.classList.toggle("wp-active")});let p=n.querySelector(".wp-close");p&&p.addEventListener("click",()=>{n.classList.add("wp-hidden"),e.classList.remove("wp-active")}),t.appendChild(e),t.appendChild(n),b(n,r.id,o,s)}function T(t,r,s,i,o,a){t.className="wp-signup-container",t.style.cssText=`background:${i.background};color:${i.text};`,t.innerHTML=g(r,s,i,a),b(t,r.id,o,s)}function k(t,r,s,i,o,a){t.className="wp-cta-container",t.style.cssText=`background:${i.background};color:${i.text};`,t.innerHTML=`
      <div class="wp-cta-inner">
        <div class="wp-cta-text">
          <h3 class="wp-heading">${s.headline||"Take Action Now"}</h3>
          ${s.description?`<p class="wp-desc">${s.description}</p>`:""}
        </div>
        <div class="wp-cta-form">
          ${g(r,s,i,a)}
        </div>
      </div>
    `,b(t,r.id,o,s)}function g(t,r,s,i){let o=r.fields||[{name:"email",type:"email",label:"Email",required:!0,placeholder:"Enter your email"}],a="";for(let e of o){let n=e.type||"text",p=e.name==="email",d=e.required||p?"required":"",x=p?' <span style="color: #ef4444;">*</span>':"";a+=`
        <div class="wp-field">
          <label class="wp-label" for="wp-${e.name}">${e.label||e.name}${x}</label>
          <input class="wp-input" type="${n}" id="wp-${e.name}" name="${e.name}"
            placeholder="${e.placeholder||""}" ${d}
            style="border-color:${s.primary}40;" />
        </div>`}return a+='<div style="position:absolute;left:-9999px;"><input type="text" name="_hp" tabindex="-1" autocomplete="off" /></div>',`
      <div class="wp-form-wrapper">
        <button class="wp-close" aria-label="Close">&times;</button>
        <h3 class="wp-heading">${r.headline||"Get Started"}</h3>
        ${r.description?`<p class="wp-desc">${r.description}</p>`:""}
        <form class="wp-form" data-widget-id="${t.id}">
          <input type="hidden" name="_timestamp" value="${i}" />
          ${a}
          <button type="submit" class="wp-submit" style="background:${s.primary};">
            ${r.buttonText||"Submit"}
          </button>
        </form>
        <div class="wp-message wp-hidden"></div>
      </div>`}function b(t,r,s,i){let o=t.querySelector(".wp-form");o&&o.addEventListener("submit",async a=>{a.preventDefault();let e=o.querySelector(".wp-submit"),n=t.querySelector(".wp-message");e.disabled=!0,e.textContent="Sending...";let p=new FormData(o),d={};p.forEach((l,w)=>{d[w]=l});let x=parseInt(d._timestamp||"0",10);delete d._timestamp;try{let l=await fetch(`${s}/api/submissions`,{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({widgetId:r,fields:d,_timestamp:x})}),w=await l.json();l.ok?(o.classList.add("wp-hidden"),n.classList.remove("wp-hidden"),n.classList.add("wp-success"),n.textContent=i.successMessage||w.message||"Thank you!"):(n.classList.remove("wp-hidden"),n.classList.add("wp-error"),n.textContent=w.error||"Something went wrong.",e.disabled=!1,e.textContent=i.buttonText||"Submit")}catch(l){n.classList.remove("wp-hidden"),n.classList.add("wp-error"),n.textContent="Network error. Please try again.",e.disabled=!1,e.textContent=i.buttonText||"Submit"}})}function E(){return`
      .wp-hidden { display: none !important; }
      .wp-popover-trigger {
        position: fixed; bottom: 24px; right: 24px; z-index: 99999;
        width: 56px; height: 56px; border-radius: 50%;
        display: flex; align-items: center; justify-content: center;
        cursor: pointer; box-shadow: 0 4px 24px rgba(0,0,0,0.3);
        transition: transform 0.2s, box-shadow 0.2s;
      }
      .wp-popover-trigger:hover { transform: scale(1.08); box-shadow: 0 6px 32px rgba(0,0,0,0.4); }
      .wp-popover-trigger.wp-active { transform: rotate(45deg); }
      .wp-popover-panel {
        position: fixed; bottom: 96px; right: 24px; z-index: 99998;
        width: 360px; max-width: calc(100vw - 48px);
        border-radius: 16px; padding: 24px;
        box-shadow: 0 8px 40px rgba(0,0,0,0.4);
        animation: wp-slide-up 0.3s ease-out;
      }
      @keyframes wp-slide-up {
        from { opacity: 0; transform: translateY(16px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .wp-signup-container {
        border-radius: 12px; padding: 24px; max-width: 400px;
        box-shadow: 0 4px 24px rgba(0,0,0,0.15);
      }
      .wp-cta-container {
        border-radius: 12px; padding: 24px;
        box-shadow: 0 4px 24px rgba(0,0,0,0.15);
      }
      .wp-cta-inner { display: flex; align-items: center; gap: 24px; flex-wrap: wrap; }
      .wp-cta-text { flex: 1; min-width: 200px; }
      .wp-cta-form { flex: 1; min-width: 240px; }
      .wp-form-wrapper { position: relative; }
      .wp-close {
        position: absolute; top: 0; right: 0; background: none; border: none;
        font-size: 24px; cursor: pointer; color: inherit; opacity: 0.6;
        transition: opacity 0.2s;
      }
      .wp-close:hover { opacity: 1; }
      .wp-heading { margin: 0 0 8px; font-size: 20px; font-weight: 700; }
      .wp-desc { margin: 0 0 16px; opacity: 0.8; font-size: 14px; line-height: 1.5; }
      .wp-field { margin-bottom: 12px; }
      .wp-label { display: block; font-size: 13px; font-weight: 600; margin-bottom: 4px; }
      .wp-input {
        width: 100%; padding: 10px 12px; border: 1px solid; border-radius: 8px;
        font-size: 14px; background: rgba(255,255,255,0.08); color: inherit;
        outline: none; transition: border-color 0.2s; box-sizing: border-box;
      }
      .wp-input:focus { border-color: currentColor; }
      .wp-submit {
        width: 100%; padding: 12px; border: none; border-radius: 8px;
        font-size: 15px; font-weight: 600; color: white; cursor: pointer;
        transition: opacity 0.2s, transform 0.1s; margin-top: 4px;
      }
      .wp-submit:hover { opacity: 0.9; }
      .wp-submit:active { transform: scale(0.98); }
      .wp-submit:disabled { opacity: 0.6; cursor: not-allowed; }
      .wp-message {
        padding: 12px; border-radius: 8px; text-align: center;
        font-size: 14px; margin-top: 12px;
      }
      .wp-success { background: rgba(34,197,94,0.15); color: #22c55e; }
      .wp-error { background: rgba(239,68,68,0.15); color: #ef4444; }
    `}})();})();
